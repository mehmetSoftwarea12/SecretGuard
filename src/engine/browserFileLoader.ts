import { IGNORED_DIRECTORIES, IGNORED_EXTENSIONS, MAX_FILE_SIZE_BYTES } from './rules';
import type { VirtualFile } from '../types/scanner';

function shouldSkipRelative(relativePath: string): boolean {
  const parts = relativePath.replace(/\\/g, '/').split('/').filter(Boolean);
  for (const part of parts.slice(0, -1)) {
    if (IGNORED_DIRECTORIES.has(part)) return true;
  }
  const fileName = parts[parts.length - 1] ?? '';
  if (IGNORED_DIRECTORIES.has(fileName)) return true;
  const dotIdx = fileName.lastIndexOf('.');
  if (dotIdx > 0 && IGNORED_EXTENSIONS.has(fileName.slice(dotIdx).toLowerCase())) {
    return true;
  }
  return false;
}

export async function readFromFileList(fileList: FileList): Promise<{
  projectName: string;
  files: VirtualFile[];
}> {
  const files: VirtualFile[] = [];
  let rootName = 'yerel-proje';

  const arr = Array.from(fileList);
  if (arr.length > 0) {
    const firstRel = (arr[0] as File & { webkitRelativePath?: string }).webkitRelativePath;
    if (firstRel && firstRel.includes('/')) {
      rootName = firstRel.split('/')[0];
    } else if (arr.length === 1) {
      rootName = arr[0].name;
    } else {
      rootName = `${arr.length} Seçili Dosya`;
    }
  }

  for (const file of arr) {
    const rawRel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const relativePath = rawRel.includes('/')
      ? rawRel.split('/').slice(1).join('/')
      : rawRel;

    if (!relativePath) continue;
    if (shouldSkipRelative(relativePath) || file.size > MAX_FILE_SIZE_BYTES) {
      files.push({ relativePath, content: '' });
      continue;
    }

    try {
      const text = await file.text();
      if (!text.includes('\u0000')) {
        files.push({ relativePath, content: text });
      }
    } catch {
      // Ignore unreadable file
    }
  }

  return { projectName: rootName, files };
}

interface WebKitEntryLike {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath: string;
  file?: (cb: (f: File) => void, err?: (e: unknown) => void) => void;
  createReader?: () => {
    readEntries: (cb: (entries: WebKitEntryLike[]) => void, err?: (e: unknown) => void) => void;
  };
}

async function readEntryRecursively(
  entry: WebKitEntryLike,
  prefix: string,
  out: VirtualFile[]
): Promise<void> {
  const rel = prefix ? `${prefix}/${entry.name}` : entry.name;

  if (entry.isDirectory) {
    if (IGNORED_DIRECTORIES.has(entry.name)) {
      out.push({ relativePath: `${rel}/__skipped__`, content: '' });
      return;
    }
    const reader = entry.createReader?.();
    if (!reader) return;

    const readAll = (): Promise<WebKitEntryLike[]> =>
      new Promise((resolve) => {
        const collected: WebKitEntryLike[] = [];
        const nextBatch = () => {
          reader.readEntries(
            (batch) => {
              if (!batch || batch.length === 0) {
                resolve(collected);
              } else {
                collected.push(...batch);
                nextBatch();
              }
            },
            () => resolve(collected)
          );
        };
        nextBatch();
      });

    const children = await readAll();
    for (const child of children) {
      await readEntryRecursively(child, rel, out);
    }
    return;
  }

  if (entry.isFile && entry.file) {
    if (shouldSkipRelative(rel)) {
      out.push({ relativePath: rel, content: '' });
      return;
    }
    const file = await new Promise<File | null>((resolve) => {
      entry.file?.(
        (f) => resolve(f),
        () => resolve(null)
      );
    });
    if (!file || file.size > MAX_FILE_SIZE_BYTES) return;
    try {
      const content = await file.text();
      if (!content.includes('\u0000')) {
        out.push({ relativePath: rel, content });
      }
    } catch {
      // Ignore unreadable file
    }
  }
}

export async function readFromDataTransfer(dataTransfer: DataTransfer): Promise<{
  projectName: string;
  files: VirtualFile[];
}> {
  const items = Array.from(dataTransfer.items ?? []);
  const entries: WebKitEntryLike[] = [];
  for (const item of items) {
    const maybeGetter = (item as unknown as { webkitGetAsEntry?: () => WebKitEntryLike | null })
      .webkitGetAsEntry;
    const entry = typeof maybeGetter === 'function' ? maybeGetter.call(item) : null;
    if (entry) entries.push(entry);
  }

  if (entries.length === 0) {
    return readFromFileList(dataTransfer.files);
  }

  const projectName = entries.length === 1 && entries[0].isDirectory ? entries[0].name : 'suruklenen-proje';
  const files: VirtualFile[] = [];

  for (const entry of entries) {
    if (entries.length === 1 && entry.isDirectory && entry.createReader) {
      const rawOut: VirtualFile[] = [];
      await readEntryRecursively(entry, '', rawOut);
      const rootPrefix = `${entry.name}/`;
      for (const f of rawOut) {
        files.push({
          relativePath: f.relativePath.startsWith(rootPrefix)
            ? f.relativePath.slice(rootPrefix.length)
            : f.relativePath,
          content: f.content,
        });
      }
    } else {
      await readEntryRecursively(entry, '', files);
    }
  }

  return { projectName, files };
}

interface DirectoryHandleLike {
  kind: 'file' | 'directory';
  name: string;
  values?: () => AsyncIterable<DirectoryHandleLike>;
  getFile?: () => Promise<File>;
}

export async function readFromDirectoryHandle(
  rootHandle: DirectoryHandleLike
): Promise<{ projectName: string; files: VirtualFile[] }> {
  const files: VirtualFile[] = [];

  async function walk(dirHandle: DirectoryHandleLike, prefix: string): Promise<void> {
    if (!dirHandle.values) return;
    for await (const entry of dirHandle.values()) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.kind === 'directory') {
        if (IGNORED_DIRECTORIES.has(entry.name)) {
          files.push({ relativePath: `${rel}/__skipped__`, content: '' });
          continue;
        }
        await walk(entry, rel);
      } else if (entry.kind === 'file' && entry.getFile) {
        if (shouldSkipRelative(rel)) {
          files.push({ relativePath: rel, content: '' });
          continue;
        }
        try {
          const file = await entry.getFile();
          if (file.size > MAX_FILE_SIZE_BYTES) continue;
          const text = await file.text();
          if (!text.includes('\u0000')) {
            files.push({ relativePath: rel, content: text });
          }
        } catch {
          // Ignore unreadable file
        }
      }
    }
  }

  await walk(rootHandle, '');
  return { projectName: rootHandle.name || 'yerel-klasör', files };
}

