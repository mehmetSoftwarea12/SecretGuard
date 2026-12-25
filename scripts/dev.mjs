import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const server = await createServer({
  configFile: resolve('vite.config.ts'),
  server: {
    host: '127.0.0.1',
    port: 3000,
    strictPort: true,
  },
});

await server.listen();
server.printUrls();

const app = spawn(require('electron'), ['.'], {
  env: {
    ...process.env,
    VITE_DEV_SERVER_URL: 'http://127.0.0.1:3000',
  },
  stdio: 'inherit',
});

process.once('SIGINT', () => app.kill('SIGINT'));
process.once('SIGTERM', () => app.kill('SIGTERM'));

const exitCode = await new Promise((resolveExit) => {
  app.once('error', (error) => {
    console.error('Electron başlatılamadı:', error);
    resolveExit(1);
  });
  app.once('exit', (code, signal) => {
    console.error(`Electron kapandı (kod: ${code}, sinyal: ${signal ?? 'yok'}).`);
    resolveExit(code ?? 1);
  });
});

await server.close();
process.exitCode = exitCode;
