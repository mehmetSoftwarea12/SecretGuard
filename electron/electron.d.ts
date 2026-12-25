declare module 'electron' {
  export interface OpenDialogOptions {
    title?: string;
    properties?: Array<'openFile' | 'openDirectory' | 'multiSelections' | 'showHiddenFiles'>;
  }

  export interface OpenDialogReturnValue {
    canceled: boolean;
    filePaths: string[];
  }

  export interface SaveDialogOptions {
    title?: string;
    defaultPath?: string;
    filters?: Array<{ name: string; extensions: string[] }>;
  }

  export interface SaveDialogReturnValue {
    canceled: boolean;
    filePath?: string;
  }

  export interface WebContents {
    send(channel: string, ...args: unknown[]): void;
  }

  export interface IpcMainInvokeEvent {
    sender: WebContents;
  }

  export interface IpcRendererEvent {
    sender: unknown;
  }

  export class BrowserWindow {
    constructor(options?: Record<string, unknown>);
    loadURL(url: string): Promise<void>;
    loadFile(filePath: string): Promise<void>;
    on(event: string, listener: (...args: unknown[]) => void): this;
    once(event: string, listener: (...args: unknown[]) => void): this;
    show(): void;
    static getAllWindows(): BrowserWindow[];
  }

  export const app: {
    whenReady(): Promise<void>;
    on(event: string, listener: (...args: unknown[]) => void): void;
    quit(): void;
    isPackaged: boolean;
  };

  export const dialog: {
    showOpenDialog(options: OpenDialogOptions): Promise<OpenDialogReturnValue>;
    showSaveDialog(options: SaveDialogOptions): Promise<SaveDialogReturnValue>;
  };

  export const ipcMain: {
    handle(
      channel: string,
      listener: (event: IpcMainInvokeEvent, ...args: any[]) => Promise<unknown> | unknown
    ): void;
  };

  export const contextBridge: {
    exposeInMainWorld(apiKey: string, api: unknown): void;
  };

  export const ipcRenderer: {
    invoke(channel: string, ...args: unknown[]): Promise<any>;
    on(channel: string, listener: (event: IpcRendererEvent, ...args: any[]) => void): void;
    removeListener(channel: string, listener: (event: IpcRendererEvent, ...args: any[]) => void): void;
  };

  export const session: {
    defaultSession: {
      webRequest: {
        onBeforeRequest(
          filter: { urls: string[] },
          listener: (
            details: { url: string },
            callback: (response: { cancel?: boolean }) => void
          ) => void
        ): void;
      };
    };
  };
}
