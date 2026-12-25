export interface SyntaxToken {
  text: string;
  type: 'plain' | 'keyword' | 'string' | 'comment' | 'number' | 'key' | 'operator';
}

const KEYWORDS = new Set([
  // JS / TS
  'const',
  'let',
  'var',
  'function',
  'return',
  'export',
  'import',
  'from',
  'default',
  'async',
  'await',
  'if',
  'else',
  'try',
  'catch',
  'new',
  'true',
  'false',
  'null',
  'undefined',
  'interface',
  'type',
  'class',
  'for',
  'in',
  'process',
  'env',
  // Python
  'def',
  'elif',
  'except',
  'with',
  'as',
  'lambda',
  'True',
  'False',
  'None',
  // PHP
  'echo',
  'foreach',
  'require',
  'require_once',
  'include',
  'include_once',
  // Go / Rust / Java / C# / C++ / Ruby / SQL / Docker
  'func',
  'package',
  'defer',
  'go',
  'chan',
  'fn',
  'pub',
  'mut',
  'impl',
  'match',
  'unsafe',
  'use',
  'mod',
  'struct',
  'enum',
  'public',
  'private',
  'protected',
  'static',
  'void',
  'using',
  'namespace',
  'override',
  'final',
  'SELECT',
  'INSERT',
  'UPDATE',
  'DELETE',
  'FROM',
  'WHERE',
  'JOIN',
  'RUN',
  'COPY',
  'USER',
  'ENV',
  'CMD',
]);

export function tokenizeCodeLine(line: string, filePath: string): SyntaxToken[] {
  const lower = filePath.toLowerCase();
  const isEnv = lower.endsWith('.env') || lower.includes('.env.');

  if (isEnv) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#')) {
      return [{ text: line, type: 'comment' }];
    }
    const eqIdx = line.indexOf('=');
    if (eqIdx > 0) {
      return [
        { text: line.slice(0, eqIdx), type: 'key' },
        { text: '=', type: 'operator' },
        { text: line.slice(eqIdx + 1), type: 'string' },
      ];
    }
  }

  const tokens: SyntaxToken[] = [];
  const regex = /(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b|[=:{},()[\].;+-]+)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), type: 'plain' });
    }
    const word = match[0];
    if (word.startsWith('//') || (word.startsWith('#') && !word.startsWith('#include'))) {
      tokens.push({ text: word, type: 'comment' });
    } else if (word.startsWith('"') || word.startsWith("'") || word.startsWith('`')) {
      tokens.push({ text: word, type: 'string' });
    } else if (/^\d/.test(word)) {
      tokens.push({ text: word, type: 'number' });
    } else if (KEYWORDS.has(word)) {
      tokens.push({ text: word, type: 'keyword' });
    } else if (/^[=:{},()[\].;+-]+$/.test(word)) {
      tokens.push({ text: word, type: 'operator' });
    } else {
      tokens.push({ text: word, type: 'plain' });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), type: 'plain' });
  }

  return tokens.length > 0 ? tokens : [{ text: line, type: 'plain' }];
}
