import React, { useState } from 'react';
import {
  Check,
  Code2,
  Eye,
  EyeOff,
  FilePlus2,
  GitBranch,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { tokenizeCodeLine } from '../engine/syntaxHighlight';
import type { SecretFinding } from '../types/scanner';

interface CodeInspectorProps {
  finding: SecretFinding | null;
  onOpenVsCode: (finding: SecretFinding) => void;
  onAddGitignore: (finding: SecretFinding) => void;
  onMoveToEnvExample: (finding: SecretFinding) => void;
  onToggleIgnore: (finding: SecretFinding) => void;
}

const TOKEN_CLASSES = {
  plain: 'text-zinc-200',
  keyword: 'text-white font-semibold',
  string: 'text-amber-300',
  comment: 'text-zinc-500 italic',
  number: 'text-violet-300',
  key: 'text-emerald-300 font-medium',
  operator: 'text-zinc-400',
};

export const CodeInspector: React.FC<CodeInspectorProps> = ({
  finding,
  onOpenVsCode,
  onAddGitignore,
  onMoveToEnvExample,
  onToggleIgnore,
}) => {
  const [isRevealed, setIsRevealed] = useState(false);

  if (!finding) {
    return (
      <div className="flex h-[520px] flex-col items-center justify-center rounded-2xl border border-white/[0.09] bg-[#0B0C10]/88 backdrop-blur-xl p-8 text-center">
        <Code2 className="h-10 w-10 text-zinc-700 mb-3" />
        <h2 className="font-display text-base font-semibold text-white">
          Canlı Kod Röntgeni
        </h2>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-zinc-400">
          Sol listeden bir bulgu seçtiğinizde ilgili dosyanın 3 satır üstü ve 3 satır altı
          sözdizimi vurgulu olarak burada açılır ve tek tıkla müdahale edebilirsiniz.
        </p>
      </div>
    );
  }

  const renderLineContent = (lineContent: string, isTarget: boolean) => {
    let displayLine = lineContent;
    if (
      isTarget &&
      !isRevealed &&
      finding.matchedValue &&
      finding.category !== 'env-exposure' &&
      displayLine.includes(finding.matchedValue)
    ) {
      displayLine = displayLine.replace(finding.matchedValue, finding.maskedValue);
    }

    const tokens = tokenizeCodeLine(displayLine, finding.relativePath);
    return tokens.map((token, idx) => (
      <span key={idx} className={TOKEN_CLASSES[token.type]}>
        {token.text}
      </span>
    ));
  };

  return (
    <div className="flex h-[520px] flex-col rounded-2xl border border-white/[0.09] bg-[#0B0C10]/88 backdrop-blur-xl overflow-hidden">
      <div className="border-b border-white/[0.08] px-5 py-4 space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <span className="font-mono font-medium text-zinc-100 truncate">
                {finding.relativePath}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Satır {finding.line}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Entropi {finding.entropy.toFixed(2)} b/c</span>
            </div>
            <h2 className="mt-1 font-display text-base font-bold text-white truncate">
              {finding.ruleName}
            </h2>
          </div>

          <button
            type="button"
            onPointerDown={() => setIsRevealed(true)}
            onPointerUp={() => setIsRevealed(false)}
            onPointerLeave={() => setIsRevealed(false)}
            onPointerCancel={() => setIsRevealed(false)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') setIsRevealed(true);
            }}
            onKeyUp={() => setIsRevealed(false)}
            onBlur={() => setIsRevealed(false)}
            title="Anahtarı geçici olarak görmek için basılı tutun"
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors select-none whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
              isRevealed
                ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                : 'border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/[0.09]'
            }`}
          >
            {isRevealed ? (
              <>
                <Eye className="h-3.5 w-3.5 text-amber-300" />
                <span>Görünüyor (Bırakınca Gizlenir)</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5 text-zinc-400" />
                <span>Görmek İçin Basılı Tut</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-black/50 px-3.5 py-2">
          <span className="text-xs text-zinc-400 shrink-0">Yakalanan Değer:</span>
          <code
            className={`font-mono text-xs truncate transition-all duration-150 ${
              isRevealed ? 'text-rose-300 font-semibold select-text' : 'text-zinc-400 blur-[3px] select-none'
            }`}
          >
            {isRevealed ? finding.matchedValue : finding.maskedValue}
          </code>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-[#060709]/80 p-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#0B0C10] overflow-hidden font-mono text-xs leading-6">
          {finding.contextLines.map((ctxLine) => (
            <div
              key={ctxLine.lineNumber}
              className={`grid grid-cols-[52px_1fr] items-start px-3 py-0.5 ${
                ctxLine.isTarget
                  ? 'bg-rose-500/15 text-rose-100 ring-1 ring-inset ring-rose-500/35'
                  : 'text-zinc-300'
              }`}
            >
              <span
                className={`select-none pr-3 text-right tabular-nums ${
                  ctxLine.isTarget ? 'font-bold text-rose-400' : 'text-zinc-600'
                }`}
              >
                {ctxLine.lineNumber}
              </span>
              <pre className="overflow-x-auto whitespace-pre">
                {renderLineContent(ctxLine.content, ctxLine.isTarget)}
              </pre>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#0B0C10] p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <ShieldAlert className="h-3.5 w-3.5 text-zinc-300 shrink-0" />
            <span>Önerilen Güvenlik Aksiyonu</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            {finding.recommendation}
          </p>
          {finding.remediationNote && (
            <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-400">
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span>{finding.remediationNote}</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.08] bg-black/40 px-5 py-3.5">
        <button
          type="button"
          onClick={() => onOpenVsCode(finding)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition-colors hover:bg-white/[0.1] whitespace-nowrap shrink-0"
        >
          <Code2 className="h-3.5 w-3.5 text-zinc-300" />
          <span>VS Code'da Satıra Git</span>
        </button>

        <button
          type="button"
          onClick={() => onAddGitignore(finding)}
          disabled={finding.status === 'remediated'}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition-colors hover:bg-white/[0.1] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <GitBranch className="h-3.5 w-3.5 text-emerald-400" />
          <span>.gitignore'a Ekle</span>
        </button>

        {finding.category !== 'env-exposure' && finding.category !== 'code-vuln' && (
          <button
            type="button"
            onClick={() => onMoveToEnvExample(finding)}
            disabled={finding.status === 'remediated'}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-zinc-950 shadow-xs transition-colors hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            {finding.status === 'remediated' ? (
              <Sparkles className="h-3.5 w-3.5" />
            ) : (
              <FilePlus2 className="h-3.5 w-3.5" />
            )}
            <span>.env.example'a Taşı (Otomatik Temizle)</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onToggleIgnore(finding)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.09] hover:text-white whitespace-nowrap shrink-0"
        >
          {finding.status === 'ignored' ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Geri Al</span>
            </>
          ) : (
            <>
              <EyeOff className="h-3.5 w-3.5" />
              <span>Yoksay</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
