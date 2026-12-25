import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  FileCode2,
  Search,
  ShieldAlert,
  Info,
} from 'lucide-react';
import type { SecretFinding, Severity } from '../types/scanner';

type FilterTab = 'all' | 'critical' | 'high' | 'medium' | 'resolved';

interface FindingsListProps {
  findings: SecretFinding[];
  selectedId: string | null;
  onSelect: (finding: SecretFinding) => void;
}

const SEVERITY_META: Record<
  Severity,
  { label: string; textClass: string; icon: React.ReactNode }
> = {
  critical: {
    label: 'Kritik',
    textClass: 'text-rose-400',
    icon: <ShieldAlert className="h-3.5 w-3.5 text-rose-400 shrink-0" />,
  },
  high: {
    label: 'Yüksek',
    textClass: 'text-amber-400',
    icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />,
  },
  medium: {
    label: 'Orta',
    textClass: 'text-zinc-200',
    icon: <Info className="h-3.5 w-3.5 text-zinc-400 shrink-0" />,
  },
  low: {
    label: 'Düşük',
    textClass: 'text-zinc-400',
    icon: <Info className="h-3.5 w-3.5 text-zinc-500 shrink-0" />,
  },
};

export const FindingsList: React.FC<FindingsListProps> = ({
  findings,
  selectedId,
  onSelect,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return findings.filter((item) => {
      if (filter === 'resolved') {
        if (item.status === 'active') return false;
      } else if (filter !== 'all') {
        if (item.status !== 'active' || item.severity !== filter) return false;
      }

      if (!q) return true;
      return (
        item.ruleName.toLowerCase().includes(q) ||
        item.relativePath.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [findings, filter, search]);

  const filterButtons: Array<{ id: FilterTab; label: string }> = [
    { id: 'all', label: 'Tümü' },
    { id: 'critical', label: 'Kritik' },
    { id: 'high', label: 'Yüksek' },
    { id: 'medium', label: 'Orta' },
    { id: 'resolved', label: 'Çözümlenen' },
  ];

  return (
    <div className="flex flex-col rounded-2xl border border-white/[0.09] bg-[#0B0C10]/88 backdrop-blur-xl overflow-hidden h-[520px]">
      <div className="border-b border-white/[0.08] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-white">
            Tespit Edilen Bulgular
          </h2>
          <span className="font-mono text-xs tabular-nums text-zinc-400">
            {filtered.length} / {findings.length}
          </span>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Dosya yolu veya kural adı ara..."
            className="w-full rounded-lg border border-white/10 bg-black/50 py-1.5 pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-white/30 focus:bg-black/70 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-black/60 border border-white/[0.06] p-1">
          {filterButtons.map((btn) => {
            const active = filter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
        {filtered.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <FileCode2 className="h-8 w-8 text-zinc-700 mb-2.5" />
            <p className="text-sm font-medium text-zinc-200">
              {findings.length === 0
                ? 'Temiz — Hiçbir sızıntı veya açık bulunamadı'
                : 'Seçili filtreye uygun bulgu yok'}
            </p>
            <p className="mt-1 text-xs text-zinc-500 max-w-xs">
              {findings.length === 0
                ? 'Seçilen dosya veya klasörde hassas anahtar ya da zafiyet kalıbı tespit edilmedi.'
                : 'Arama terimini temizleyin veya tüm sekmeleri görüntüleyin.'}
            </p>
          </div>
        ) : (
          filtered.map((finding) => {
            const isSelected = finding.id === selectedId;
            const sev = SEVERITY_META[finding.severity];
            const isDone = finding.status !== 'active';

            return (
              <button
                key={finding.id}
                type="button"
                onClick={() => onSelect(finding)}
                className={`w-full text-left px-4 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/40 ${
                  isSelected ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'
                } ${isDone ? 'opacity-60' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {isDone ? (
                      finding.status === 'remediated' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                      )
                    ) : (
                      sev.icon
                    )}
                    <span className="truncate text-xs font-semibold text-zinc-100">
                      {finding.ruleName}
                    </span>
                  </div>

                  <span
                    className={`font-mono text-[11px] font-semibold shrink-0 ${
                      isDone
                        ? finding.status === 'remediated'
                          ? 'text-emerald-400'
                          : 'text-zinc-500'
                        : sev.textClass
                    }`}
                  >
                    {isDone
                      ? finding.status === 'remediated'
                        ? 'Temizlendi'
                        : 'Yoksayıldı'
                      : sev.label}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-400">
                  <span className="truncate">
                    {finding.relativePath}:{finding.line}
                  </span>
                  <span className="shrink-0 tabular-nums text-zinc-500">
                    H {finding.entropy.toFixed(2)}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center gap-2 font-mono text-[11px]">
                  <span className="truncate blur-[2px] select-none text-zinc-400">
                    {finding.maskedValue}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
