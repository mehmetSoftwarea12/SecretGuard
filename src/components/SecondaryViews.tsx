import React, { useState } from 'react';
import { calculateShannonEntropy, maskSecretValue } from '../engine/scanner';
import { IGNORED_DIRECTORIES, SECRET_RULES } from '../engine/rules';
import { Calculator, Cpu, FolderX, HardDrive, Lock } from 'lucide-react';

export const RulesCatalogView: React.FC = () => {
  const [sampleInput, setSampleInput] = useState('');
  const entropy = calculateShannonEntropy(sampleInput);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-white/[0.09] bg-[#0B0C10]/88 backdrop-blur-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-400">
              <Calculator className="h-4 w-4 text-white" />
              <span>Shannon Entropi Analiz Laboratuvarı</span>
            </div>
            <h1 className="mt-1 font-display text-lg font-bold text-white">
              Yerel Rastgelelik ve Gizli Anahtar Eşiği Hesaplayıcı
            </h1>
          </div>
          <div className="text-right font-mono">
            <div className="text-2xl font-bold tabular-nums text-white">
              {entropy.toFixed(2)} <span className="text-xs font-normal text-zinc-400">bits/char</span>
            </div>
            <div className="text-xs text-zinc-400">
              {entropy >= 3.8
                ? 'Yüksek rastgelelik (Muhtemel API Anahtarı)'
                : entropy >= 3.1
                ? 'Orta rastgelelik (Şüpheli Token / Parola)'
                : 'Düşük entropi (Normal metin)'}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="md:col-span-2">
            <input
              type="text"
              value={sampleInput}
              onChange={(e) => setSampleInput(e.target.value)}
              placeholder="Entropisini ölçmek istediğiniz metni yazın..."
              className="w-full rounded-lg border border-white/10 bg-black/50 px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-zinc-500 focus:border-white/30 focus:bg-black/70 focus:outline-none"
            />
          </div>
          <div className="rounded-lg border border-white/10 bg-black/50 px-3.5 py-2.5 font-mono text-xs text-zinc-400 flex items-center justify-between">
            <span>Maskeli Önizleme:</span>
            <span className="text-zinc-100">{sampleInput ? maskSecretValue(sampleInput) : '—'}</span>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.09] bg-[#0B0C10]/88 backdrop-blur-xl p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <FolderX className="h-4 w-4 text-zinc-300" />
          <span>Otomatik Atlanan Dizinler</span>
        </div>
        <p className="mt-1 text-xs text-zinc-400">
          Tarama hızını korumak ve yanlış pozitifleri önlemek için aşağıdaki klasörler otomatik olarak atlanır:
        </p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 font-mono text-xs text-zinc-200">
          {Array.from(IGNORED_DIRECTORIES).map((dir) => (
            <span key={dir}>{dir}/</span>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.09] bg-[#0B0C10]/88 backdrop-blur-xl overflow-hidden">
        <div className="border-b border-white/[0.08] px-6 py-4 bg-white/[0.03] flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-white">
            Çok Dilli Tespit Kuralları ({SECRET_RULES.length})
          </h2>
          <span className="text-xs text-zinc-400">
            Python · PHP · Java · C# · Go · Rust · Ruby · C/C++ · JS/TS · SQL · Docker/IaC
          </span>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {SECRET_RULES.map((rule) => (
            <div
              key={rule.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-3 px-6 py-3.5 items-center text-xs"
            >
              <div className="lg:col-span-4 font-semibold text-zinc-100">{rule.name}</div>
              <div className="lg:col-span-3 font-mono">
                <span
                  className={
                    rule.severity === 'critical'
                      ? 'font-semibold text-rose-400'
                      : rule.severity === 'high'
                      ? 'font-semibold text-amber-400'
                      : 'font-semibold text-zinc-200'
                  }
                >
                  {rule.severity.toUpperCase()}
                </span>
                {rule.languages && rule.languages.length > 0 && (
                  <span className="text-zinc-400"> · {rule.languages.join(', ')}</span>
                )}
                {rule.minEntropy ? (
                  <span className="text-zinc-500"> · H≥{rule.minEntropy}</span>
                ) : null}
              </div>
              <div className="lg:col-span-5 text-zinc-400">{rule.description}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const ArchitectureView: React.FC = () => {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-white/[0.09] bg-[#0B0C10]/88 backdrop-blur-xl p-6">
        <h1 className="font-display text-lg font-bold text-white">
          Electron + Node.js Çevrimdışı Masaüstü Mimarisi
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 max-w-3xl">
          SecretGuard iki modda sorunsuz çalışacak şekilde tasarlanmıştır: Masaüstü Electron ortamında
          doğrudan Node.js dosya sistemi (electron/main.ts) ve güvenli contextBridge IPC kanalı
          üzerinden, tarayıcı önizlemesinde ise yerel File System Access / Sürükle-Bırak API üzerinden
          sıfır ağ trafiğiyle çalışır.
        </p>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-xl border border-white/[0.08] bg-black/45 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Cpu className="h-4 w-4 text-zinc-300" />
              <span>electron/main.ts</span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-400">
              fs/promises ile asenkron dosya ve klasör taraması yapar, her dosya için scan:progress ve
              scan:log IPC olaylarını yayar. code -g dosya:satır ile VS Code'u güvenli execFile
              üzerinden tetikler.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-black/45 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Lock className="h-4 w-4 text-emerald-400" />
              <span>%100 Zero-Telemetry</span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-400">
              Electron session.defaultSession.webRequest.onBeforeRequest kancası yerel adresler
              dışındaki tüm giden ağ isteklerini çekirdek seviyesinde engeller. Gizli anahtarlar asla
              dışarı çıkmaz.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-black/45 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <HardDrive className="h-4 w-4 text-amber-400" />
              <span>Yerel Müdahale (Disk Yazma)</span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-400">
              .gitignore ekleme ve .env.example taşıma aksiyonları doğrudan yerel proje dosyalarını
              temizler ve tarama raporlarını .md / .json olarak dışa aktarır.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
