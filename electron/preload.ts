import { contextBridge, ipcRenderer } from 'electron';
import type {
  ScanLogEntry,
  ScanProgress,
  SecretFinding,
  SecretGuardElectronBridge,
} from '../src/types/scanner';

const bridge: SecretGuardElectronBridge = {
  isElectron: true,
  selectDirectory: () => ipcRenderer.invoke('dialog:select-directory'),
  selectFiles: () => ipcRenderer.invoke('dialog:select-files'),
  startScan: (dirPath: string) => ipcRenderer.invoke('scan:start', dirPath),
  startFilesScan: (filePaths: string[]) => ipcRenderer.invoke('scan:files', filePaths),
  onScanProgress: (cb) => {
    const handler = (_event: unknown, progress: ScanProgress) => cb(progress);
    ipcRenderer.on('scan:progress', handler);
    return () => ipcRenderer.removeListener('scan:progress', handler);
  },
  onScanLog: (cb) => {
    const handler = (_event: unknown, entry: ScanLogEntry) => cb(entry);
    ipcRenderer.on('scan:log', handler);
    return () => ipcRenderer.removeListener('scan:log', handler);
  },
  onFindingDetected: (cb) => {
    const handler = (_event: unknown, finding: SecretFinding) => cb(finding);
    ipcRenderer.on('scan:finding', handler);
    return () => ipcRenderer.removeListener('scan:finding', handler);
  },
  openInVsCode: (filePath: string, line: number) =>
    ipcRenderer.invoke('action:open-vscode', { filePath, line }),
  addToGitignore: (projectPath: string, entry: string) =>
    ipcRenderer.invoke('action:add-gitignore', { projectPath, entry }),
  moveToEnvExample: (projectPath: string, finding: SecretFinding) =>
    ipcRenderer.invoke('action:move-to-env-example', { projectPath, finding }),
  exportReport: (format, content, defaultFileName) =>
    ipcRenderer.invoke('report:export', { format, content, defaultFileName }),
};

contextBridge.exposeInMainWorld('secretGuard', bridge);
