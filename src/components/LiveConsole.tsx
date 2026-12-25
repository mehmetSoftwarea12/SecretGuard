import React, { useEffect, useRef, useState } from 'react';
import { Terminal, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import type { ScanLogEntry } from '../types/scanner';

interface LiveConsoleProps {
  logs: ScanLogEntry[];
  isScanning: boolean;
  onClear: () => void;
}

const LEVEL_STYLES: Record<ScanLogEntry['level'], { tag: string; color: string }> = {
  info: { tag: 'BİLGİ', color: 'text-zinc-200' },
  scan: { tag: 'TARAMA', color: 'text-zinc-400' },
  skip: { tag: 'ATLANDI', color: 'text-zinc-500' },
  warn: { tag: 'UYARI', color: 'text-amber-300' },
  critical: { tag: 'KRİTİK', color: 'text-rose-400' },
  ok: { tag: 'TAMAM', color: 'text-emerald-400' },
};

export const LiveConsole: React.FC<LiveConsoleProps> = ({ logs, isScanning, onClear }) => {
  const [expanded, setExpanded] = useState(true);
  const [onlyFindings, setOnlyFindings] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const visibleLogs = onlyFindings
    ? logs.filter((l) => l.level === 'critical' || l.level === 'warn' || l.level === 'ok' || l.level === 'info')
    : logs;

  useEffect(() => {
    if (scrollRef.current && expanded) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [visibleLogs.length, expanded]);

  return (
    <section
      aria-label="Tarama Kayıt Akışı"
      className="rounded-2xl border border-white/[0.09] bg-[#0B0C10]/88 backdrop-blur-xl overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-2.5 bg-white/[0.03]">
        <div className="flex items-center gap-2.5">
          <Terminal className="h-4 w-4 text-zinc-400" />
          <h2 className="font-display text-xs font-semibold text-white">
            İnceleme Kayıtları
          </h2>
          {isScanning && (
            <span className="font-mono text-[11px] text-emerald-400">· Akış aktif</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyFindings((v) => !v)}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
              onlyFindings
                ? 'bg-white text-zinc-950'
                : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            {onlyFindings ? 'Sadece Bulgular' : 'Tüm Akış'}
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={logs.length === 0}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-zinc-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-40"
          >
            <Trash2 className="h-3 w-3" />
            <span>Temizle</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-zinc-400 hover:bg-white/[0.08] hover:text-white"
          >
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div
          ref={scrollRef}
          className="h-44 overflow-y-auto px-4 py-3 font-mono text-xs leading-6 bg-black/40"
        >
          {visibleLogs.length === 0 ? (
            <div className="text-zinc-500">
              Tarama sırasında erişilen klasörler, dosya yolları ve entropi değerleri burada listelenir.
            </div>
          ) : (
            visibleLogs.map((log) => {
              const style = LEVEL_STYLES[log.level];
              return (
                <div
                  key={log.id}
                  className="grid grid-cols-[68px_68px_1fr_auto] items-baseline gap-3 border-b border-white/[0.05] py-0.5 last:border-b-0"
                >
                  <span className="tabular-nums text-zinc-500">{log.timestamp}</span>
                  <span className={`font-semibold ${style.color}`}>{style.tag}</span>
                  <span
                    className={`truncate ${
                      log.level === 'critical'
                        ? 'text-rose-300 font-medium'
                        : log.level === 'warn'
                        ? 'text-amber-200'
                        : log.level === 'skip'
                        ? 'text-zinc-500'
                        : 'text-zinc-300'
                    }`}
                  >
                    {log.message}
                  </span>
                  <span className="tabular-nums text-right text-[11px] text-zinc-500">
                    {typeof log.entropy === 'number' && log.entropy > 0 ? `H=${log.entropy.toFixed(2)} b/c` : ''}
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
};
