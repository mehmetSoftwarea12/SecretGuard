import React from 'react';
import { motion } from 'motion/react';
import {
  FileSearch,
  FolderOpen,
  Lock,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Upload,
} from 'lucide-react';
import { SECRET_RULES } from '../engine/rules';
import type { ScanSummary } from '../types/scanner';

interface RadarCommandDeckProps {
  isScanning: boolean;
  summary: ScanSummary | null;
  projectName: string;
  projectPath: string;
  isDragOver: boolean;
  onSelectFiles: () => void;
  onSelectFolder: () => void;
}

export const RadarCommandDeck: React.FC<RadarCommandDeckProps> = ({
  isScanning,
  summary,
  projectName,
  projectPath,
  isDragOver,
  onSelectFiles,
  onSelectFolder,
}) => {
  // Before first scan: Obsidian Black Launchpad + Dropzone + 4-Metric Feature Strip
  if (!summary) {
    return (
      <div className="space-y-6">
        <section
          aria-label="Dosya ve Klasör Tarama Başlatıcısı"
          className={`rounded-2xl border bg-[#0B0C10]/85 backdrop-blur-xl p-7 sm:p-8 shadow-[0_20px_50px_-16px_rgba(0,0,0,0.75)] transition-colors ${
            isDragOver ? 'border-white/40 bg-zinc-900/90' : 'border-white/[0.09]'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Action Column */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <Lock className="h-3.5 w-3.5 text-emerald-400" />
                <span>Yerel Derin Tarama Motoru</span>
                <span aria-hidden="true">·</span>
                <span>Ağ Erişimi Kapalı</span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance max-w-xl">
                Tüm programlama dillerinde güvenlik açıklarını ve gizli anahtarları denetleyin.
              </h1>

              <p className="text-sm leading-relaxed text-zinc-400 max-w-xl">
                Proje eklemeden sisteminizden bir klasör veya dosya seçin. Python, PHP, Java,
                C#, Go, Rust, Ruby, C/C++, TypeScript, SQL, Shell ve Docker/Terraform dosyaları
                SQLi, XSS, RCE ve anahtar sızıntılarına karşı yerelde taranır.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onSelectFolder}
                  disabled={isScanning}
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-zinc-950 shadow-xs transition-colors hover:bg-zinc-200 disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <FolderOpen className="h-4 w-4" />
                  <span>Klasör Seç ve Tümünü Tara</span>
                </button>

                <button
                  type="button"
                  onClick={onSelectFiles}
                  disabled={isScanning}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-zinc-200 transition-colors hover:bg-white/[0.09] disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  <FileSearch className="h-4 w-4 text-zinc-400" />
                  <span>Dosya Seç</span>
                </button>
              </div>
            </div>

            {/* Right Interactive Dropzone */}
            <div className="lg:col-span-5 flex">
              <div
                onClick={onSelectFolder}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectFolder();
                  }
                }}
                className={`flex w-full cursor-pointer flex-col justify-between rounded-xl border border-dashed p-6 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                  isDragOver
                    ? 'border-white/50 bg-white/[0.08]'
                    : 'border-white/15 bg-black/45 hover:border-white/30 hover:bg-black/60'
                }`}
              >
                <div className="space-y-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-white">
                    <Upload className="h-4 w-4 text-zinc-200" />
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-semibold text-white">
                      Klasörü veya Dosyaları Sürükleyip Bırakın
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      `.py`, `.php`, `.java`, `.cs`, `.go`, `.rs`, `.ts`, `.js`, `.c/.cpp`, `.rb`, `.sql`,
                      `Dockerfile`, `.tf` ve `.env` dosyalarının tamamı cihazınızdan çıkmadan analiz edilir.
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-white/[0.08] pt-3.5 text-[11px] text-zinc-400">
                  <span className="font-medium text-zinc-200">Otomatik atlananlar:</span>{' '}
                  <span className="font-mono text-zinc-400">node_modules, .git, dist, build, __pycache__</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4-Column Engine Overview Strip */}
        <section
          aria-label="Denetim Motoru Özeti"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="rounded-xl border border-white/[0.08] bg-[#0B0C10]/85 backdrop-blur-md p-5">
            <div className="text-xs font-medium text-zinc-400">Tespit Kuralı</div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
              {SECRET_RULES.length}+
            </div>
            <div className="mt-1 text-xs text-zinc-500">AI, DB URI, Zafiyet ve .env</div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#0B0C10]/85 backdrop-blur-md p-5">
            <div className="text-xs font-medium text-zinc-400">Entropi Doğrulaması</div>
            <div className="mt-2 font-display text-lg font-bold text-white">
              Shannon H(X)
            </div>
            <div className="mt-1 text-xs text-zinc-500">Bilinmeyen gizli anahtar tespiti</div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#0B0C10]/85 backdrop-blur-md p-5">
            <div className="text-xs font-medium text-zinc-400">Kod Röntgeni</div>
            <div className="mt-2 font-display text-lg font-bold text-white">
              ±3 Satır Bağlam
            </div>
            <div className="mt-1 text-xs text-zinc-500">Basılı tutunca açılan maske</div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#0B0C10]/85 backdrop-blur-md p-5">
            <div className="text-xs font-medium text-zinc-400">Tek Tıkla Aksiyon</div>
            <div className="mt-2 font-display text-lg font-bold text-white">
              VS Code & .env
            </div>
            <div className="mt-1 text-xs text-zinc-500">Otomatik temizleme ve rapor</div>
          </div>
        </section>
      </div>
    );
  }

  // Post-Scan Audit Summary Header + 4-Cell KPI Row
  const score = summary.shieldScore;
  const circumference = 2 * Math.PI * 38;
  const strokeOffset = circumference - (score / 100) * circumference;

  const scoreColor =
    summary.verdict === 'CRITICAL_LEAK'
      ? '#FB7185'
      : summary.verdict === 'REVIEW_REQUIRED'
      ? '#FBBF24'
      : '#34D399';

  const scoreTextClass =
    summary.verdict === 'CRITICAL_LEAK'
      ? 'text-rose-400'
      : summary.verdict === 'REVIEW_REQUIRED'
      ? 'text-amber-400'
      : 'text-emerald-400';

  return (
    <div className="space-y-4">
      <section
        aria-label="Tarama Özeti"
        className="rounded-2xl border border-white/[0.09] bg-[#0B0C10]/88 backdrop-blur-xl p-6 shadow-[0_16px_48px_-16px_rgba(0,0,0,0.7)]"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                <circle
                  cx="48"
                  cy="48"
                  r="38"
                  fill="none"
                  stroke="#27272A"
                  strokeWidth="6.5"
                />
                <motion.circle
                  cx="48"
                  cy="48"
                  r="38"
                  fill="none"
                  stroke={scoreColor}
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: strokeOffset }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`font-mono text-xl font-bold tabular-nums ${scoreTextClass}`}>
                  %{summary.shieldScore}
                </span>
              </div>
            </div>

            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span className="font-mono font-medium text-zinc-200 truncate max-w-[340px]">
                  {projectPath || projectName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{summary.totalFilesScanned} dosya</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {(summary.durationMs / 1000).toFixed(1)} sn
                </span>
              </div>

              <div>
                {summary.verdict === 'SAFE_TO_SHIP' ? (
                  <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-300">
                    <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>YAYINA HAZIR (SAFE TO SHIP)</span>
                  </div>
                ) : summary.verdict === 'CRITICAL_LEAK' ? (
                  <div className="inline-flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/12 px-3 py-1.5 text-xs font-bold text-rose-300">
                    <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" />
                    <span>KRİTİK SIZINTI TESPİT EDİLDİ</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/12 px-3 py-1.5 text-xs font-bold text-amber-300">
                    <ShieldQuestion className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>İNCELEME GEREKLİ</span>
                  </div>
                )}
              </div>

              {summary.detectedLanguages && summary.detectedLanguages.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 text-[11px] text-zinc-400">
                  <span className="font-medium text-zinc-300">Taranan Diller:</span>
                  {summary.detectedLanguages.slice(0, 8).map((langStat, idx) => (
                    <React.Fragment key={langStat.language}>
                      {idx > 0 && <span aria-hidden="true" className="text-zinc-700">·</span>}
                      <span className="font-mono tabular-nums">
                        {langStat.language} ({langStat.files})
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onSelectFolder}
              disabled={isScanning}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-zinc-950 shadow-xs transition-colors hover:bg-zinc-200 disabled:opacity-50 whitespace-nowrap"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Klasör Seç</span>
            </button>
            <button
              type="button"
              onClick={onSelectFiles}
              disabled={isScanning}
              className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:bg-white/[0.09] disabled:opacity-50 whitespace-nowrap"
            >
              <FileSearch className="h-3.5 w-3.5 text-zinc-400" />
              <span>Dosya Seç</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#0B0C10]/85 backdrop-blur-md p-4">
          <div className="text-xs font-medium text-zinc-400">Kritik Sızıntı</div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tabular-nums text-rose-400">
              {summary.counts.critical}
            </span>
            <span className="text-[11px] text-zinc-500">API / Key / SQLi</span>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#0B0C10]/85 backdrop-blur-md p-4">
          <div className="text-xs font-medium text-zinc-400">Yüksek Risk</div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tabular-nums text-amber-400">
              {summary.counts.high}
            </span>
            <span className="text-[11px] text-zinc-500">Secret / XSS / Exec</span>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#0B0C10]/85 backdrop-blur-md p-4">
          <div className="text-xs font-medium text-zinc-400">Orta Risk</div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tabular-nums text-white">
              {summary.counts.medium}
            </span>
            <span className="text-[11px] text-zinc-500">Yol / İç IP / CORS</span>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#0B0C10]/85 backdrop-blur-md p-4">
          <div className="text-xs font-medium text-zinc-400">Çözümlenen</div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tabular-nums text-emerald-400">
              {summary.counts.remediated + summary.counts.ignored}
            </span>
            <span className="text-[11px] text-zinc-500">
              {summary.counts.remediated} temiz · {summary.counts.ignored} yoksay
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
