import { app, BrowserWindow, dialog, ipcMain, session } from 'electron';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  IGNORED_DIRECTORIES,
  MAX_FILE_SIZE_BYTES,
} from '../src/engine/rules';
import {
  addEntryToGitignoreContent,
  buildLanguageAuditStats,
  calculateShannonEntropy,
  checkGitignoreExposures,
  computeSummaryFromFindings,
  sanitizeSecretToEnvExample,
  scanFileContent,
  shouldSkipPath,
} from '../src/engine/scanner';
import type {
  ScanLogEntry,
  ScanProgress,
  ScanSummary,
  SecretFinding,
  VirtualFile,
} from '../src/types/scanner';

const execFileAsync = promisify(execFile);

let mainWindow: BrowserWindow | null = null;

function formatTimestamp(): string {
  return new Date().toTimeString().slice(0, 8);
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1120,
    minHeight: 720,
    backgroundColor: '#050507',
    titleBarStyle: 'hiddenInset',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function enforceZeroTelemetryNetworkPolicy(): void {
  // Enforce 100% offline operation inside Electron: allow only local filesystem and Vite dev host
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['*://*/*'] }, (details, callback) => {
    const url = details.url;
    const isLocal =
      url.startsWith('file://') ||
      url.startsWith('http://localhost:') ||
      url.startsWith('http://127.0.0.1:') ||
      url.startsWith('ws://localhost:') ||
      url.startsWith('ws://127.0.0.1:');

    callback({ cancel: !isLocal });
  });
}

async function collectScannableFiles(
  rootDir: string,
  emitLog: (entry: ScanLogEntry) => void
): Promise<{
  files: Array<{ fullPath: string; relativePath: string }>;
  skippedDirs: Set<string>;
  skippedCount: number;
}> {
  const files: Array<{ fullPath: string; relativePath: string }> = [];
  const skippedDirs = new Set<string>();
  let skippedCount = 0;

  async function walk(currentDir: string): Promise<void> {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      const relativePath = path.relative(rootDir, fullPath).replace(/\\/g, '/');

      if (entry.isDirectory()) {
        if (IGNORED_DIRECTORIES.has(entry.name)) {
          skippedCount += 1;
          if (!skippedDirs.has(entry.name)) {
            skippedDirs.add(entry.name);
            emitLog({
              id: `skip-${entry.name}-${Date.now()}`,
              timestamp: formatTimestamp(),
              level: 'skip',
              message: `Otomatik atlanan dizin: ${entry.name}/ (bağımlılık/build çıktısı)`,
              filePath: relativePath,
            });
          }
          continue;
        }
        await walk(fullPath);
        continue;
      }

      if (entry.isFile()) {
        if (shouldSkipPath(relativePath).skip) {
          skippedCount += 1;
          continue;
        }
        try {
          const stat = await fs.stat(fullPath);
          if (stat.size > MAX_FILE_SIZE_BYTES) {
            skippedCount += 1;
            continue;
          }
          files.push({ fullPath, relativePath });
        } catch {
          skippedCount += 1;
        }
      }
    }
  }

  await walk(rootDir);
  return { files, skippedDirs, skippedCount };
}

function registerIpcHandlers(): void {
  ipcMain.handle('dialog:select-directory', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Taranacak Yerel Klasörü Seçin',
      properties: ['openDirectory'],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true };
    }
    const dirPath = result.filePaths[0];
    return {
      canceled: false,
      path: dirPath,
      name: path.basename(dirPath),
    };
  });

  ipcMain.handle('dialog:select-files', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Kontrol Edilecek Dosyaları Seçin',
      properties: ['openFile', 'multiSelections'],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true };
    }
    const name =
      result.filePaths.length === 1
        ? path.basename(result.filePaths[0])
        : `${result.filePaths.length} Seçili Dosya`;
    return {
      canceled: false,
      filePaths: result.filePaths,
      name,
    };
  });

  async function runFileListScan(
    event: { sender: { send: (channel: string, ...args: unknown[]) => void } },
    projectName: string,
    projectRoot: string,
    files: Array<{ fullPath: string; relativePath: string }>,
    skippedDirs: Set<string>,
    skippedCount: number
  ) {
    const startedAt = new Date().toISOString();
    const startMs = Date.now();
    const waitMs = (ms: number) => new Promise((r) => setTimeout(r, ms));

    const sendLog = (entry: ScanLogEntry) => {
      event.sender.send('scan:log', entry);
    };
    const sendProgress = (progress: ScanProgress) => {
      event.sender.send('scan:progress', progress);
    };
    const sendFinding = (finding: SecretFinding) => {
      event.sender.send('scan:finding', finding);
    };

    sendLog({
      id: `init-${Date.now()}`,
      timestamp: formatTimestamp(),
      level: 'info',
      message: `Yerel Node.js motoru hazır · ${files.length} dosya ayrıntılı taranacak · Ağ: KAPALI`,
    });

    const findings: SecretFinding[] = [];
    const envAndGitignoreVirtuals: VirtualFile[] = [];
    let criticalCount = 0;

    for (const fileRef of files) {
      const base = path.basename(fileRef.relativePath);
      if (base === '.gitignore' || base === '.env' || base.startsWith('.env.')) {
        try {
          const content = await fs.readFile(fileRef.fullPath, 'utf8');
          envAndGitignoreVirtuals.push({ relativePath: fileRef.relativePath, content });
        } catch {
          // Ignore unreadable file
        }
      }
    }

    const envExposures = checkGitignoreExposures(envAndGitignoreVirtuals, projectRoot);
    for (const exp of envExposures) {
      findings.push(exp);
      criticalCount += 1;
      sendFinding(exp);
      sendLog({
        id: `exp-${exp.id}`,
        timestamp: formatTimestamp(),
        level: 'critical',
        message: `KRİTİK: ${exp.relativePath} dosyası .gitignore içinde korunmuyor!`,
        filePath: exp.relativePath,
        entropy: exp.entropy,
      });
    }

    const targetDurationMs = Math.min(165_000, Math.max(18_000, files.length * 420));
    const stepDelayMs = Math.max(120, Math.floor(targetDurationMs / Math.max(1, files.length)));

    for (let i = 0; i < files.length; i++) {
      const fileRef = files[i];
      const normRel = fileRef.relativePath.replace(/\\/g, '/');
      const lastSlash = normRel.lastIndexOf('/');
      const folderLabel = lastSlash > 0 ? normRel.slice(0, lastSlash) : 'kök dizin';

      let content = '';
      try {
        content = await fs.readFile(fileRef.fullPath, 'utf8');
      } catch {
        continue;
      }

      if (content.includes('\u0000')) continue;

      const { findings: fileFindings, maxEntropy } = scanFileContent(
        fileRef.relativePath,
        fileRef.fullPath,
        content
      );

      const sampleEntropy =
        maxEntropy > 0
          ? maxEntropy
          : calculateShannonEntropy(content.slice(0, 180).replace(/\s+/g, ''));

      sendLog({
        id: `file-${i}-${Date.now()}`,
        timestamp: formatTimestamp(),
        level: fileFindings.length > 0
          ? fileFindings.some((f) => f.severity === 'critical')
            ? 'critical'
            : 'warn'
          : 'scan',
        message:
          fileFindings.length > 0
            ? `${fileRef.relativePath} → ${fileFindings.length} açık/sızıntı tespit edildi`
            : `/// ${folderLabel} klasörüne erişiliyor — hata aranıyor...`,
        filePath: fileRef.relativePath,
        entropy: sampleEntropy,
      });

      for (const finding of fileFindings) {
        findings.push(finding);
        if (finding.severity === 'critical') criticalCount += 1;
        sendFinding(finding);
      }

      const scannedFiles = i + 1;
      sendProgress({
        scannedFiles,
        totalFiles: files.length,
        skippedEntries: skippedCount,
        currentFolder: folderLabel,
        currentFile: fileRef.relativePath,
        phaseLabel: 'Ayrıntılı Güvenlik & Entropi Denetimi',
        statusLine: `/// ${folderLabel} klasörüne erişiliyor — hata ve sızıntı aranıyor...`,
        currentEntropy: sampleEntropy,
        findingsCount: findings.length,
        criticalCount,
        percent: Math.round((scannedFiles / Math.max(1, files.length)) * 100),
      });

      if (files.length <= 120 || scannedFiles % 4 === 0) {
        await waitMs(Math.min(450, stepDelayMs));
      }
    }

    const durationMs = Date.now() - startMs;
    const detectedLanguages = buildLanguageAuditStats(
      files.map((f) => f.relativePath),
      findings
    );
    const summary: ScanSummary = computeSummaryFromFindings(
      {
        projectName,
        projectPath: projectRoot,
        startedAt,
        completedAt: new Date().toISOString(),
        durationMs,
        totalFilesScanned: files.length,
        skippedDirectories: Array.from(skippedDirs),
        skippedCount,
        detectedLanguages,
      },
      findings
    );

    sendLog({
      id: `complete-${Date.now()}`,
      timestamp: formatTimestamp(),
      level: summary.verdict === 'SAFE_TO_SHIP' ? 'ok' : 'warn',
      message: `Tarama tamamlandı (${durationMs} ms) · Kalkan Skoru: %${summary.shieldScore}`,
    });

    return { summary, findings };
  }

  ipcMain.handle('scan:start', async (event, dirPath: string) => {
    const resolvedRoot = path.resolve(dirPath);
    const sendLog = (entry: ScanLogEntry) => {
      event.sender.send('scan:log', entry);
    };
    const { files, skippedDirs, skippedCount } = await collectScannableFiles(resolvedRoot, sendLog);
    return runFileListScan(
      event,
      path.basename(resolvedRoot),
      resolvedRoot,
      files,
      skippedDirs,
      skippedCount
    );
  });

  ipcMain.handle('scan:files', async (event, filePaths: string[]) => {
    const resolvedFiles = filePaths.map((fp) => path.resolve(fp));
    const commonRoot = resolvedFiles.length > 0 ? path.dirname(resolvedFiles[0]) : process.cwd();
    const files = resolvedFiles.map((fullPath) => ({
      fullPath,
      relativePath: path.basename(fullPath),
    }));
    const targetName =
      resolvedFiles.length === 1
        ? path.basename(resolvedFiles[0])
        : `${resolvedFiles.length} Seçili Dosya`;

    return runFileListScan(event, targetName, commonRoot, files, new Set<string>(), 0);
  });

  ipcMain.handle(
    'action:open-vscode',
    async (_event, payload: { filePath: string; line: number }) => {
      const target = `${path.resolve(payload.filePath)}:${Math.max(1, Number(payload.line) || 1)}`;
      const command = `code -g "${target}"`;
      try {
        await execFileAsync('code', ['-g', target]);
        return { ok: true, command };
      } catch (err) {
        return {
          ok: false,
          command,
          error: err instanceof Error ? err.message : 'VS Code CLI (code) bulunamadı',
        };
      }
    }
  );

  ipcMain.handle(
    'action:add-gitignore',
    async (_event, payload: { projectPath: string; entry: string }) => {
      try {
        const gitignorePath = path.join(path.resolve(payload.projectPath), '.gitignore');
        let current = '';
        try {
          current = await fs.readFile(gitignorePath, 'utf8');
        } catch {
          current = '';
        }
        const updatedContent = addEntryToGitignoreContent(current, payload.entry);
        await fs.writeFile(gitignorePath, updatedContent, 'utf8');
        return { ok: true, updatedContent };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : '.gitignore güncellenemedi',
        };
      }
    }
  );

  ipcMain.handle(
    'action:move-to-env-example',
    async (_event, payload: { projectPath: string; finding: SecretFinding }) => {
      try {
        const root = path.resolve(payload.projectPath);
        const targetFilePath = path.resolve(root, payload.finding.relativePath);
        if (!targetFilePath.startsWith(root)) {
          return { ok: false, error: 'Geçersiz dosya yolu' };
        }
        const envExamplePath = path.join(root, '.env.example');
        const fileContent = await fs.readFile(targetFilePath, 'utf8');
        let envExampleContent = '';
        try {
          envExampleContent = await fs.readFile(envExamplePath, 'utf8');
        } catch {
          envExampleContent = '';
        }

        const { updatedFileContent, updatedEnvExample } = sanitizeSecretToEnvExample(
          fileContent,
          envExampleContent,
          payload.finding
        );

        await fs.writeFile(targetFilePath, updatedFileContent, 'utf8');
        await fs.writeFile(envExamplePath, updatedEnvExample, 'utf8');

        return { ok: true, updatedFileContent, updatedEnvExample };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Otomatik temizleme başarısız',
        };
      }
    }
  );

  ipcMain.handle(
    'report:export',
    async (
      _event,
      payload: { format: 'md' | 'json'; content: string; defaultFileName: string }
    ) => {
      const res = await dialog.showSaveDialog({
        title: 'SecretGuard Güvenlik Raporunu Kaydet',
        defaultPath: payload.defaultFileName,
        filters: [
          payload.format === 'md'
            ? { name: 'Markdown Raporu', extensions: ['md'] }
            : { name: 'JSON Raporu', extensions: ['json'] },
        ],
      });
      if (res.canceled || !res.filePath) {
        return { ok: false, canceled: true };
      }
      await fs.writeFile(res.filePath, payload.content, 'utf8');
      return { ok: true, savedPath: res.filePath };
    }
  );
}

app.whenReady().then(() => {
  enforceZeroTelemetryNetworkPolicy();
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
