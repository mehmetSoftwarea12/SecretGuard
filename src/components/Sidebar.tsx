import React from 'react';
import {
  BookOpen,
  Cpu,
  Lock,
  ScanSearch,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { SECRET_RULES } from '../engine/rules';
import type { ActiveTab } from './TopBar';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  isElectronEnv: boolean;
  hasSummary: boolean;
  shieldScore?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isElectronEnv,
  hasSummary,
  shieldScore,
}) => {
  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'scanner',
      label: 'Tarama Merkezi',
      icon: <ScanSearch className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'rules',
      label: 'Kurallar & Entropi',
      icon: <BookOpen className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'architecture',
      label: 'Masaüstü Mimari',
      icon: <Cpu className="h-4 w-4 shrink-0" />,
    },
  ];

  return (
    <aside className="hidden lg:flex w-60 shrink-0 flex-col justify-between border-r border-white/[0.08] bg-[#08090C]/90 backdrop-blur-md px-4 py-5">
      <div className="space-y-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onSelectTab('scanner')}
          className="flex w-full items-center gap-2.5 px-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-lg"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-zinc-950 shadow-xs">
            <Shield className="h-4 w-4" strokeWidth={2.3} />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-bold tracking-tight text-white">
              SecretGuard
            </div>
            <div className="text-[11px] text-zinc-400 truncate">
              Yerel Güvenlik Stüdyosu
            </div>
          </div>
        </button>

        {/* Navigation */}
        <nav className="space-y-1" aria-label="Çalışma alanı menüsü">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                  active
                    ? 'bg-white/[0.09] text-white font-semibold'
                    : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
                }`}
              >
                <span className={active ? 'text-white' : 'text-zinc-500'}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Workspace Privacy & Engine Summary */}
      <div className="space-y-3 border-t border-white/[0.08] pt-4">
        {hasSummary && typeof shieldScore === 'number' && (
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>Son Kalkan Skoru</span>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <div className="mt-1 font-mono text-lg font-bold tabular-nums text-white">
              %{shieldScore}
            </div>
          </div>
        )}

        <div className="px-2 space-y-1.5 text-[11px] text-zinc-400">
          <div className="flex items-center gap-1.5 font-medium text-zinc-200">
            <Lock className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>%100 Çevrimdışı Çalışma</span>
          </div>
          <div>
            {isElectronEnv ? 'Electron Node.js Motoru' : 'Yerel Tarayıcı Motoru'} · {SECRET_RULES.length} kural
          </div>
        </div>
      </div>
    </aside>
  );
};
