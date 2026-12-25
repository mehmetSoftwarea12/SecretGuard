import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Download,
  FileJson,
  FileSearch,
  FileText,
  Shield,
} from 'lucide-react';

export type ActiveTab = 'scanner' | 'rules' | 'architecture';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  hasReport: boolean;
  projectName: string;
  onExportReport: (format: 'md' | 'json') => void;
  onQuickSelectFiles: () => void;
}

const TAB_LABELS: Record<ActiveTab, string> = {
  scanner: 'Tarama Merkezi',
  rules: 'Kurallar & Entropi',
  architecture: 'Masaüstü Mimari',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  hasReport,
  projectName,
  onExportReport,
  onQuickSelectFiles,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#08090C]/85 backdrop-blur-md">
      <div className="flex h-14 items-center justify-between gap-6 px-6">
        {/* Left: Mobile Brand + Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab('scanner')}
            className="flex lg:hidden items-center gap-2 text-left whitespace-nowrap shrink-0"
          >
            <Shield className="h-4 w-4 text-white" />
            <span className="font-display text-sm font-bold text-white">SecretGuard</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-zinc-400 min-w-0">
            <span className="hidden lg:inline font-medium text-zinc-400">Çalışma Alanı</span>
            <span className="hidden lg:inline text-zinc-700">/</span>
            <span className="font-semibold text-white truncate">
              {TAB_LABELS[activeTab]}
            </span>
            {activeTab === 'scanner' && projectName && (
              <>
                <span className="text-zinc-700">/</span>
                <span className="font-mono text-zinc-300 truncate max-w-[220px]">
                  {projectName}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right: Primary Action only (sound toggle removed per user request) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative" ref={menuRef}>
            {hasReport ? (
              <>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-950 shadow-xs transition-colors hover:bg-zinc-200 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Rapor İndir</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-white/10 bg-[#0E1015] p-1.5 shadow-2xl">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onExportReport('md');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-zinc-200 hover:bg-white/[0.07] transition-colors"
                    >
                      <FileText className="h-4 w-4 text-zinc-300 shrink-0" />
                      <div>
                        <div>Markdown Raporu (.md)</div>
                        <div className="text-[11px] text-zinc-400">Maskeli güvenlik özeti</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onExportReport('json');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-zinc-200 hover:bg-white/[0.07] transition-colors"
                    >
                      <FileJson className="h-4 w-4 text-amber-400 shrink-0" />
                      <div>
                        <div>JSON Çıktısı (.json)</div>
                        <div className="text-[11px] text-zinc-400">CI/CD uyumlu yapısal rapor</div>
                      </div>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={onQuickSelectFiles}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-950 shadow-xs transition-colors hover:bg-zinc-200 whitespace-nowrap shrink-0"
              >
                <FileSearch className="h-3.5 w-3.5" />
                <span>Dosya Seç</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Tab Row */}
      <div className="flex lg:hidden items-center gap-1 border-t border-white/[0.06] px-4 py-1.5 overflow-x-auto">
        {(['scanner', 'rules', 'architecture'] as ActiveTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => onSelectTab(tab)}
            className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap ${
              activeTab === tab ? 'bg-white text-zinc-950' : 'text-zinc-400'
            }`}
          >
            {TAB_LABELS[tab]}
          </button>
        ))}
      </div>
    </header>
  );
};
