import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  FolderSearch,
  Lock,
  Minimize2,
  Shield,
  Square,
} from 'lucide-react';
import type { ScanLogEntry, ScanProgress } from '../types/scanner';
import { DotWaveCanvas } from './DotWaveCanvas';

interface ScanningOverlayProps {
  isScanning: boolean;
  isMinimized: boolean;
  projectName: string;
  progress: ScanProgress;
  logs: ScanLogEntry[];
  onMinimize: () => void;
  onStopScan: () => void;
}

export const ScanningOverlay: React.FC<ScanningOverlayProps> = ({
  isScanning,
  isMinimized,
  projectName,
  progress,
  logs,
  onMinimize,
  onStopScan,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!isScanning) {
      setElapsedSec(0);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => clearInterval(timer);
  }, [isScanning]);

  const recentLogs = logs.slice(-5);
  const progressPercent = Math.max(2, Math.min(100, progress.percent));

  const stages = [
    {
      label: 'Klasör & Gizli Dosyalar',
      done: progress.percent >= 22,
      active: progress.percent < 22,
    },
    {
      label: 'Anahtar & Sızıntı Analizi',
      done: progress.percent >= 82,
      active: progress.percent >= 22 && progress.percent < 82,
    },
    {
      label: 'Zafiyet & Entropi Kontrolü',
      done: progress.percent >= 100,
      active: progress.percent >= 82 && progress.percent < 100,
    },
  ];

  const activeStatusLine =
    progress.statusLine ||
    `/// ${progress.currentFolder || 'kök dizin'} klasörüne erişiliyor — hata ve güvenlik açığı aranıyor...`;

  return (
    <AnimatePresence>
      {isScanning && !isMinimized && (
        <motion.div
          key="black-dot-wave-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label="SecretGuard kontrol ediyor"
          className="fixed inset-0 z-50 flex flex-col bg-[#050507] text-zinc-100 select-none overflow-hidden"
        >
          {/* Full-screen black dot wave grid */}
          <DotWaveCanvas intensity="active" />

          {/* Minimal Dark Top Header */}
          <div className="relative z-10 flex items-center justify-between border-b border-white/[0.08] bg-[#050507]/75 px-6 py-3.5 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-white text-zinc-950">
                <Shield className="h-3.5 w-3.5" strokeWidth={2.3} />
              </div>
              <span className="font-display text-sm font-bold tracking-tight text-white">
                SecretGuard
              </span>
              <span aria-hidden="true" className="text-zinc-700">/</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                <Lock className="h-3.5 w-3.5 text-emerald-400" />
                <span>Çevrimdışı Derin Denetim</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onMinimize}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900/80 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800 whitespace-nowrap"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Arka Plana Al</span>
              </button>

              <button
                type="button"
                onClick={onStopScan}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-1.5 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20 whitespace-nowrap"
              >
                <Square className="h-3 w-3 fill-current" />
                <span>Durdur</span>
              </button>
            </div>
          </div>

          {/* Centered Floating Obsidian Card over Dot Waves */}
          <div className="relative z-10 flex flex-1 items-center justify-center px-6 py-8">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-2xl rounded-2xl border border-white/12 bg-[#090A0E]/75 backdrop-blur-xl p-7 sm:p-8 shadow-[0_24px_80px_-16px_rgba(0,0,0,0.85)] space-y-6"
            >
              {/* Header + Live Percentage & Elapsed Time */}
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                    <span className="truncate">{projectName || 'Yerel Klasör'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-zinc-500">
                      {elapsedSec} sn
                    </span>
                  </div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white text-balance">
                    SecretGuard kontrol ediyor, lütfen işinize devam ediniz.
                  </h1>
                  <p className="font-mono text-xs text-emerald-400 truncate">
                    {activeStatusLine}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-mono text-3xl font-bold tracking-tight tabular-nums text-white">
                    %{progress.percent}
                  </div>
                  <div className="font-mono text-xs tabular-nums text-zinc-400">
                    {progress.scannedFiles} / {progress.totalFiles || '—'} dosya
                  </div>
                </div>
              </div>

              {/* 3-Stage Audit Pipeline */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {stages.map((stage, idx) => (
                  <div
                    key={stage.label}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                      stage.done
                        ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                        : stage.active
                        ? 'border-white/15 bg-white/[0.06] text-white font-semibold'
                        : 'border-white/[0.06] bg-white/[0.02] text-zinc-500'
                    }`}
                  >
                    {stage.done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full font-mono text-[10px] shrink-0 ${
                          stage.active
                            ? 'bg-white text-zinc-950'
                            : 'bg-zinc-800 text-zinc-500'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    )}
                    <span className="truncate">{stage.label}</span>
                  </div>
                ))}
              </div>

              {/* GPU Progress Bar + Current Folder/File */}
              <div className="rounded-xl border border-white/[0.08] bg-black/50 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <FolderSearch className="h-4 w-4 text-zinc-400 shrink-0" />
                    <span className="font-mono font-medium text-zinc-200 truncate">
                      {progress.currentFile || progress.currentFolder || 'Dizin hazırlanıyor...'}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-zinc-400 shrink-0">
                    {progress.phaseLabel || 'Derin Tarama'}
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                  <motion.div
                    className="h-full origin-left rounded-full bg-emerald-400"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: progressPercent / 100 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                  <span>Atlanan: {progress.skippedEntries} · H={progress.currentEntropy.toFixed(2)} b/c</span>
                  <span className={progress.findingsCount > 0 ? 'font-semibold text-rose-400' : ''}>
                    {progress.findingsCount} bulgu
                    {progress.criticalCount > 0 ? ` (${progress.criticalCount} kritik)` : ''}
                  </span>
                </div>
              </div>

              {/* Live Rolling Folder & Error Search Stream */}
              <div className="divide-y divide-white/[0.06] border-t border-white/[0.08] pt-2 font-mono text-[11px] min-h-[120px]">
                {recentLogs.length === 0 ? (
                  <div className="py-5 text-center text-zinc-500">
                    /// Kök dizine erişiliyor — klasör yapısı çözümleniyor...
                  </div>
                ) : (
                  recentLogs.map((entry) => (
                    <div
                      key={entry.id}
                      className="grid grid-cols-[60px_1fr_auto] items-center gap-3 py-1.5"
                    >
                      <span className="tabular-nums text-zinc-500">{entry.timestamp}</span>
                      <span
                        className={`truncate ${
                          entry.level === 'critical'
                            ? 'font-semibold text-rose-400'
                            : entry.level === 'warn'
                            ? 'font-medium text-amber-300'
                            : 'text-zinc-300'
                        }`}
                      >
                        {entry.message}
                      </span>
                      <span className="tabular-nums text-zinc-500">
                        {typeof entry.entropy === 'number' && entry.entropy > 0
                          ? `H=${entry.entropy.toFixed(2)}`
                          : ''}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
