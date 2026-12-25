export type Severity = 'critical' | 'high' | 'medium' | 'low';

export type FindingCategory =
  | 'ai-key'
  | 'cloud-key'
  | 'vcs-token'
  | 'payment-key'
  | 'db-uri'
  | 'webhook-token'
  | 'generic-secret'
  | 'private-key'
  | 'env-exposure'
  | 'code-vuln'
  | 'local-path'
  | 'private-ip';

export type FindingStatus = 'active' | 'ignored' | 'remediated';

export interface CodeContextLine {
  lineNumber: number;
  content: string;
  isTarget: boolean;
}

export interface SecretFinding {
  id: string;
  ruleId: string;
  ruleName: string;
  category: FindingCategory;
  severity: Severity;
  filePath: string;
  relativePath: string;
  line: number;
  column: number;
  matchedValue: string;
  maskedValue: string;
  lineContent: string;
  entropy: number;
  recommendation: string;
  suggestedEnvVar: string;
  contextLines: CodeContextLine[];
  status: FindingStatus;
  remediationNote?: string;
}

export interface ScanLogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'scan' | 'skip' | 'warn' | 'critical' | 'ok';
  message: string;
  filePath?: string;
  entropy?: number;
}

export interface ScanProgress {
  scannedFiles: number;
  totalFiles: number;
  skippedEntries: number;
  currentFolder: string;
  currentFile: string;
  phaseLabel: string;
  statusLine: string;
  currentEntropy: number;
  findingsCount: number;
  criticalCount: number;
  percent: number;
}

export type VerdictType = 'SAFE_TO_SHIP' | 'REVIEW_REQUIRED' | 'CRITICAL_LEAK';

export interface LanguageAuditStat {
  language: string;
  files: number;
  findings: number;
}

export interface ScanSummary {
  projectName: string;
  projectPath: string;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  totalFilesScanned: number;
  skippedDirectories: string[];
  skippedCount: number;
  shieldScore: number;
  verdict: VerdictType;
  detectedLanguages?: LanguageAuditStat[];
  counts: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    ignored: number;
    remediated: number;
  };
}

export interface VirtualFile {
  relativePath: string;
  content: string;
}

export interface RuleDefinition {
  id: string;
  name: string;
  category: FindingCategory;
  severity: Severity;
  patternSource: string;
  patternFlags: string;
  minEntropy?: number;
  extensions?: string[];
  languages?: string[];
  description: string;
  recommendation: string;
}

export interface SecretGuardElectronBridge {
  isElectron: true;
  selectDirectory: () => Promise<{ canceled: boolean; path?: string; name?: string }>;
  selectFiles: () => Promise<{ canceled: boolean; filePaths?: string[]; name?: string }>;
  startScan: (dirPath: string) => Promise<{
    summary: ScanSummary;
    findings: SecretFinding[];
  }>;
  startFilesScan: (filePaths: string[]) => Promise<{
    summary: ScanSummary;
    findings: SecretFinding[];
  }>;
  onScanProgress: (cb: (progress: ScanProgress) => void) => () => void;
  onScanLog: (cb: (entry: ScanLogEntry) => void) => () => void;
  onFindingDetected: (cb: (finding: SecretFinding) => void) => () => void;
  openInVsCode: (filePath: string, line: number) => Promise<{ ok: boolean; command: string; error?: string }>;
  addToGitignore: (projectPath: string, entry: string) => Promise<{ ok: boolean; updatedContent?: string; error?: string }>;
  moveToEnvExample: (
    projectPath: string,
    finding: SecretFinding
  ) => Promise<{ ok: boolean; updatedFileContent?: string; updatedEnvExample?: string; error?: string }>;
  exportReport: (
    format: 'md' | 'json',
    content: string,
    defaultFileName: string
  ) => Promise<{ ok: boolean; savedPath?: string; canceled?: boolean; error?: string }>;
}

declare global {
  interface Window {
    secretGuard?: SecretGuardElectronBridge;
  }
}
