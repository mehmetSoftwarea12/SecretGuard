import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { CodeInspector } from './components/CodeInspector';
import { DotWaveCanvas } from './components/DotWaveCanvas';
import { FindingsList } from './components/FindingsList';
import { LiveConsole } from './components/LiveConsole';
import { RadarCommandDeck } from './components/RadarCommandDeck';
import { ScanningOverlay } from './components/ScanningOverlay';
import { ArchitectureView, RulesCatalogView } from './components/SecondaryViews';
import { Sidebar } from './components/Sidebar';
import { TopBar, type ActiveTab } from './components/TopBar';
import { playScanCompleteChime, unlockAudioContext } from './engine/audio';
import {
  readFromDataTransfer,
  readFromDirectoryHandle,
  readFromFileList,
} from './engine/browserFileLoader';
import {
  addEntryToGitignoreContent,
  computeSummaryFromFindings,
  extractContextLines,
  generateJsonReport,
  generateMarkdownReport,
  runBrowserVirtualScan,
  sanitizeSecretToEnvExample,
} from './engine/scanner';
import type {
  ScanLogEntry,
  ScanProgress,
  ScanSummary,
  SecretFinding,
  VirtualFile,
} from './types/scanner';

const INITIAL_PROGRESS: ScanProgress = {
  scannedFiles: 0,
  totalFiles: 0,
  skippedEntries: 0,
  currentFolder: '',
  currentFile: '',
  phaseLabel: '',
  statusLine: '',
  currentEntropy: 0,
  findingsCount: 0,
  criticalCount: 0,
  percent: 0,
};

interface ToastState {
  id: number;
  message: string;
  detail?: string;
}

export default function App() {
  const isElectronEnv = Boolean(window.secretGuard?.isElectron);

  const [activeTab, setActiveTab] = useState<ActiveTab>('scanner');
  const [isScanning, setIsScanning] = useState(false);
  const [isOverlayMinimized, setIsOverlayMinimized] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const [projectName, setProjectName] = useState('');
  const [projectPath, setProjectPath] = useState('');
  const [virtualFiles, setVirtualFiles] = useState<VirtualFile[]>([]);

  const [progress, setProgress] = useState<ScanProgress>(INITIAL_PROGRESS);
  const [logs, setLogs] = useState<ScanLogEntry[]>([]);
  const [findings, setFindings] = useState<SecretFinding[]>([]);
  const [summary, setSummary] = useState<ScanSummary | null>(null);
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((message: string, detail?: string) => {
    const id = Date.now();
    setToast({ id, message, detail });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4500);
  }, []);

  // Recompute summary cleanly whenever findings are remediated or ignored
  const syncSummaryCounts = useCallback(
    (updatedFindings: SecretFinding[], baseSummary: ScanSummary | null) => {
      if (!baseSummary) return null;
      return computeSummaryFromFindings(
        {
          projectName: baseSummary.projectName,
          projectPath: baseSummary.projectPath,
          startedAt: baseSummary.startedAt,
          completedAt: baseSummary.completedAt,
          durationMs: baseSummary.durationMs,
          totalFilesScanned: baseSummary.totalFilesScanned,
          skippedDirectories: baseSummary.skippedDirectories,
          skippedCount: baseSummary.skippedCount,
          detectedLanguages: baseSummary.detectedLanguages,
        },
        updatedFindings
      );
    },
    []
  );

  // Subscribe to Electron Main Process real-time streaming IPC events when in Electron
  useEffect(() => {
    const bridge = window.secretGuard;
    if (!bridge) return;

    const unsubProgress = bridge.onScanProgress((p) => {
      setProgress(p);
    });
    const unsubLog = bridge.onScanLog((entry) => {
      setLogs((prev) => [...prev.slice(-300), entry]);
    });
    const unsubFinding = bridge.onFindingDetected((finding) => {
      setFindings((prev) => [...prev, finding]);
      setSelectedFindingId((prevId) => prevId ?? finding.id);
    });

    return () => {
      unsubProgress();
      unsubLog();
      unsubFinding();
    };
  }, []);

  const startLocalBrowserScan = useCallback(
    async (name: string, pathLabel: string, files: VirtualFile[]) => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setActiveTab('scanner');
      setIsOverlayMinimized(false);
      setIsScanning(true);
      setProjectName(name);
      setProjectPath(pathLabel);
      setVirtualFiles(files);
      setFindings([]);
      setLogs([]);
      setSummary(null);
      setSelectedFindingId(null);
      setProgress({
        ...INITIAL_PROGRESS,
        totalFiles: files.length,
        currentFolder: 'kök dizin',
        statusLine: '/// Kök dizine erişiliyor — klasör yapısı çözümleniyor...',
      });

      try {
        const result = await runBrowserVirtualScan(
          name,
          pathLabel,
          files,
          {
            onProgress: (p) => setProgress(p),
            onLog: (entry) => setLogs((prev) => [...prev.slice(-300), entry]),
            onFinding: (finding) => {
              setFindings((prev) => [...prev, finding]);
              setSelectedFindingId((prevId) => prevId ?? finding.id);
            },
          },
          controller.signal
        );

        setSummary(result.summary);
        setFindings(result.findings);
        playScanCompleteChime(result.summary.verdict === 'SAFE_TO_SHIP');
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          setLogs((prev) => [
            ...prev,
            {
              id: `abort-${Date.now()}`,
              timestamp: new Date().toTimeString().slice(0, 8),
              level: 'warn',
              message: 'Tarama kullanıcı tarafından durduruldu.',
            },
          ]);
        }
      } finally {
        setIsScanning(false);
        setIsOverlayMinimized(false);
        abortRef.current = null;
      }
    },
    []
  );

  const handleSelectFiles = async () => {
    unlockAudioContext();

    if (window.secretGuard) {
      const picked = await window.secretGuard.selectFiles();
      if (picked.canceled || !picked.filePaths || picked.filePaths.length === 0) return;

      setActiveTab('scanner');
      setIsOverlayMinimized(false);
      setIsScanning(true);
      setProjectName(picked.name ?? 'seçili-dosyalar');
      setProjectPath(picked.filePaths[0]);
      setFindings([]);
      setLogs([]);
      setSummary(null);
      setSelectedFindingId(null);
      setProgress(INITIAL_PROGRESS);

      try {
        const result = await window.secretGuard.startFilesScan(picked.filePaths);
        setSummary(result.summary);
        setFindings(result.findings);
        if (result.findings.length > 0) {
          setSelectedFindingId(result.findings[0].id);
        }
        playScanCompleteChime(result.summary.verdict === 'SAFE_TO_SHIP');
      } finally {
        setIsScanning(false);
        setIsOverlayMinimized(false);
      }
      return;
    }

    fileInputRef.current?.click();
  };

  const handleSelectFolder = async () => {
    unlockAudioContext();

    if (window.secretGuard) {
      const picked = await window.secretGuard.selectDirectory();
      if (picked.canceled || !picked.path) return;

      setActiveTab('scanner');
      setIsOverlayMinimized(false);
      setIsScanning(true);
      setProjectName(picked.name ?? 'yerel-klasör');
      setProjectPath(picked.path);
      setFindings([]);
      setLogs([]);
      setSummary(null);
      setSelectedFindingId(null);
      setProgress(INITIAL_PROGRESS);

      try {
        const result = await window.secretGuard.startScan(picked.path);
        setSummary(result.summary);
        setFindings(result.findings);
        if (result.findings.length > 0) {
          setSelectedFindingId(result.findings[0].id);
        }
        playScanCompleteChime(result.summary.verdict === 'SAFE_TO_SHIP');
      } finally {
        setIsScanning(false);
        setIsOverlayMinimized(false);
      }
      return;
    }

    const winPicker = (window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<{
        kind: 'directory';
        name: string;
      }>;
    }).showDirectoryPicker;

    if (typeof winPicker === 'function') {
      try {
        const handle = await winPicker({ mode: 'read' });
        const { projectName: pickedName, files } = await readFromDirectoryHandle(handle);
        if (files.length === 0) {
          showToast('Klasörde taranabilir metin dosyası bulunamadı.');
          return;
        }
        await startLocalBrowserScan(pickedName, `yerel://${pickedName}`, files);
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return;
        }
      }
    }

    folderInputRef.current?.click();
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    unlockAudioContext();
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const { projectName: pickedName, files } = await readFromFileList(fileList);
    e.target.value = '';
    if (files.length === 0) {
      showToast('Seçilen dosyalar taranabilir metin içermiyor.');
      return;
    }
    await startLocalBrowserScan(pickedName, `sistem://${pickedName}`, files);
  };

  const handleFolderInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    unlockAudioContext();
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const { projectName: pickedName, files } = await readFromFileList(fileList);
    e.target.value = '';
    if (files.length === 0) {
      showToast('Klasörde taranabilir metin dosyası bulunamadı.');
      return;
    }
    await startLocalBrowserScan(pickedName, `yerel://${pickedName}`, files);
  };

  const handleStopScan = () => {
    if (abortRef.current) {
      abortRef.current.abort();
    } else {
      setIsScanning(false);
      setIsOverlayMinimized(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (isScanning) return;

    unlockAudioContext();
    const { projectName: droppedName, files } = await readFromDataTransfer(e.dataTransfer);
    if (files.length === 0) {
      showToast('Klasörde taranabilir metin dosyası bulunamadı.');
      return;
    }
    await startLocalBrowserScan(droppedName, `yerel://${droppedName}`, files);
  };

  const selectedFinding = useMemo(
    () => findings.find((f) => f.id === selectedFindingId) ?? null,
    [findings, selectedFindingId]
  );

  // One-click action: Open in VS Code
  const handleOpenVsCode = async (finding: SecretFinding) => {
    const cliCommand = `code -g "${finding.filePath}:${finding.line}"`;

    if (window.secretGuard) {
      const res = await window.secretGuard.openInVsCode(finding.filePath, finding.line);
      if (res.ok) {
        showToast("VS Code'da satır açıldı", res.command);
      } else {
        await navigator.clipboard?.writeText(res.command).catch(() => {});
        showToast('VS Code komutu panoya kopyalandı', res.command);
      }
      return;
    }

    await navigator.clipboard?.writeText(cliCommand).catch(() => {});
    const uri = `vscode://file/${encodeURI(finding.filePath.replace(/^\//, ''))}:${finding.line}`;
    const link = document.createElement('a');
    link.href = uri;
    link.click();
    showToast('VS Code komutu panoya kopyalandı', cliCommand);
  };

  // One-click action: Add to .gitignore
  const handleAddGitignore = async (finding: SecretFinding) => {
    const entryToAdd = finding.relativePath;

    if (window.secretGuard) {
      const res = await window.secretGuard.addToGitignore(projectPath, entryToAdd);
      if (!res.ok) {
        showToast('.gitignore güncellenemedi', res.error);
        return;
      }
    } else {
      setVirtualFiles((prev) => {
        const existing = prev.find((f) => f.relativePath === '.gitignore');
        const nextContent = addEntryToGitignoreContent(existing?.content ?? '', entryToAdd);
        if (existing) {
          return prev.map((f) =>
            f.relativePath === '.gitignore' ? { ...f, content: nextContent } : f
          );
        }
        return [...prev, { relativePath: '.gitignore', content: nextContent }];
      });
    }

    setFindings((prev) => {
      const next = prev.map((item) =>
        item.id === finding.id ||
        (finding.category === 'env-exposure' && item.relativePath === finding.relativePath)
          ? {
              ...item,
              status: 'remediated' as const,
              remediationNote: `${entryToAdd} .gitignore dosyasına eklendi.`,
            }
          : item
      );
      setSummary((cur) => syncSummaryCounts(next, cur));
      return next;
    });

    showToast('.gitignore güncellendi', `${entryToAdd} izleme dışı bırakıldı.`);
  };

  // One-click action: Move secret to .env.example & sanitize code
  const handleMoveToEnvExample = async (finding: SecretFinding) => {
    let updatedFileContent: string | undefined;

    if (window.secretGuard) {
      const res = await window.secretGuard.moveToEnvExample(projectPath, finding);
      if (!res.ok) {
        showToast('Otomatik temizleme başarısız', res.error);
        return;
      }
      updatedFileContent = res.updatedFileContent;
    } else {
      const targetFile = virtualFiles.find((f) => f.relativePath === finding.relativePath);
      const envExampleFile = virtualFiles.find((f) => f.relativePath === '.env.example');

      if (targetFile) {
        const sanitized = sanitizeSecretToEnvExample(
          targetFile.content,
          envExampleFile?.content ?? '',
          finding
        );
        updatedFileContent = sanitized.updatedFileContent;

        setVirtualFiles((prev) => {
          const withTarget = prev.map((f) =>
            f.relativePath === finding.relativePath
              ? { ...f, content: sanitized.updatedFileContent }
              : f
          );
          const hasEnvExample = withTarget.some((f) => f.relativePath === '.env.example');
          if (hasEnvExample) {
            return withTarget.map((f) =>
              f.relativePath === '.env.example'
                ? { ...f, content: sanitized.updatedEnvExample }
                : f
            );
          }
          return [
            ...withTarget,
            { relativePath: '.env.example', content: sanitized.updatedEnvExample },
          ];
        });
      }
    }

    setFindings((prev) => {
      const next = prev.map((item) => {
        if (item.id !== finding.id) return item;
        const lines = updatedFileContent ? updatedFileContent.split(/\r?\n/) : null;
        return {
          ...item,
          status: 'remediated' as const,
          contextLines: lines
            ? extractContextLines(lines, Math.max(0, item.line - 1), 3)
            : item.contextLines,
          remediationNote: `Anahtar .env.example şablonuna taşındı ve kaynak kod çevre değişkenine dönüştürüldü.`,
        };
      });
      setSummary((cur) => syncSummaryCounts(next, cur));
      return next;
    });

    showToast(
      '.env.example güncellendi ve kod temizlendi',
      `${finding.relativePath}:${finding.line}`
    );
  };

  // One-click action: Ignore / Restore finding
  const handleToggleIgnore = (finding: SecretFinding) => {
    setFindings((prev) => {
      const next = prev.map((item) => {
        if (item.id !== finding.id) return item;
        const nextStatus = item.status === 'ignored' ? 'active' : 'ignored';
        return {
          ...item,
          status: nextStatus as SecretFinding['status'],
          remediationNote:
            nextStatus === 'ignored' ? 'Kullanıcı tarafından yoksayıldı.' : undefined,
        };
      });
      setSummary((cur) => syncSummaryCounts(next, cur));
      return next;
    });
  };

  // Export Markdown or JSON report
  const handleExportReport = async (format: 'md' | 'json') => {
    if (!summary) return;
    const content =
      format === 'md'
        ? generateMarkdownReport(summary, findings)
        : generateJsonReport(summary, findings);
    const fileName = `secretguard-rapor-${summary.projectName}.${format}`;

    if (window.secretGuard) {
      const res = await window.secretGuard.exportReport(format, content, fileName);
      if (res.ok && res.savedPath) {
        showToast('Güvenlik raporu kaydedildi', res.savedPath);
      }
      return;
    }

    const blob = new Blob([content], {
      type: format === 'md' ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Güvenlik raporu indirildi', fileName);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragOver(false);
      }}
      onDrop={handleDrop}
      className="relative min-h-screen bg-[#050507] text-zinc-100 flex"
    >
      {/* Full-Screen Obsidian Black Dot-Wave Field everywhere */}
      <DotWaveCanvas intensity="ambient" />

      {/* Hidden browser direct file & directory pickers */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        webkitdirectory=""
        onChange={handleFolderInputChange}
        className="hidden"
      />

      {/* Full-Screen Animated Dot-Wave Waiting Screen */}
      <ScanningOverlay
        isScanning={isScanning}
        isMinimized={isOverlayMinimized}
        projectName={projectName}
        progress={progress}
        logs={logs}
        onMinimize={() => setIsOverlayMinimized(true)}
        onStopScan={handleStopScan}
      />

      {/* Left Navigation Sidebar */}
      <div className="relative z-10 flex">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          isElectronEnv={isElectronEnv}
          hasSummary={Boolean(summary)}
          shieldScore={summary?.shieldScore}
        />
      </div>

      {/* Main Workspace Column */}
      <div className="relative z-10 flex flex-1 flex-col min-w-0">
        <TopBar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          hasReport={Boolean(summary)}
          projectName={projectName}
          onExportReport={handleExportReport}
          onQuickSelectFiles={handleSelectFiles}
        />

        {/* Background Scan Notice Banner when minimized */}
        {isScanning && isOverlayMinimized && (
          <div className="border-b border-white/[0.08] bg-[#0B0C10]/90 backdrop-blur-md px-6 py-2.5">
            <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-semibold text-white">
                  SecretGuard kontrol ediyor
                </span>
                <span className="font-mono tabular-nums text-emerald-400">
                  %{progress.percent} ({progress.scannedFiles}/{progress.totalFiles})
                </span>
                <span className="hidden sm:inline font-mono text-zinc-400 truncate max-w-md">
                  {progress.statusLine || progress.currentFile}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsOverlayMinimized(false)}
                  className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-1 font-medium text-zinc-100 hover:bg-white/[0.12]"
                >
                  Ekranı Aç
                </button>
                <button
                  type="button"
                  onClick={handleStopScan}
                  className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 font-medium text-rose-300 hover:bg-rose-500/20"
                >
                  Durdur
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-6 py-7 space-y-5">
          {activeTab === 'scanner' && (
            <>
              <RadarCommandDeck
                isScanning={isScanning}
                summary={summary}
                projectName={projectName}
                projectPath={projectPath}
                isDragOver={isDragOver}
                onSelectFiles={handleSelectFiles}
                onSelectFolder={handleSelectFolder}
              />

              {(summary || findings.length > 0 || logs.length > 0) && (
                <>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    <div className="lg:col-span-5">
                      <FindingsList
                        findings={findings}
                        selectedId={selectedFindingId}
                        onSelect={(f) => setSelectedFindingId(f.id)}
                      />
                    </div>
                    <div className="lg:col-span-7">
                      <CodeInspector
                        finding={selectedFinding}
                        onOpenVsCode={handleOpenVsCode}
                        onAddGitignore={handleAddGitignore}
                        onMoveToEnvExample={handleMoveToEnvExample}
                        onToggleIgnore={handleToggleIgnore}
                      />
                    </div>
                  </div>

                  <LiveConsole
                    logs={logs}
                    isScanning={isScanning}
                    onClear={() => setLogs([])}
                  />
                </>
              )}
            </>
          )}

          {activeTab === 'rules' && <RulesCatalogView />}
          {activeTab === 'architecture' && <ArchitectureView />}
        </main>
      </div>

      {/* Action Feedback Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-5 right-5 z-50 flex max-w-md items-start gap-3 rounded-xl border border-white/10 bg-[#0E1015]/95 backdrop-blur-md px-4 py-3 shadow-2xl"
          >
            {toast.detail ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
            ) : (
              <Info className="h-4 w-4 text-zinc-200 mt-0.5 shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white">{toast.message}</div>
              {toast.detail && (
                <div className="mt-0.5 truncate font-mono text-[11px] text-zinc-400">
                  {toast.detail}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-zinc-500 hover:text-zinc-100"
              aria-label="Bildirimi kapat"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
