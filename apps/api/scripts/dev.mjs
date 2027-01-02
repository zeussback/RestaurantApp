import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const tscEntrypoint = require.resolve('typescript/bin/tsc');

// 1. Initial compile with real tsc so emitDecoratorMetadata is present for NestJS DI
const initialBuild = spawnSync(
  process.execPath,
  [tscEntrypoint, '-p', 'tsconfig.build.json'],
  { cwd: apiRoot, stdio: 'inherit' },
);

if (initialBuild.status !== 0) {
  process.exit(initialBuild.status ?? 1);
}

// 2. Run incremental tsc --watch alongside Node 22 native --watch
const tscWatch = spawn(
  process.execPath,
  [tscEntrypoint, '-p', 'tsconfig.build.json', '--watch', '--preserveWatchOutput'],
  { cwd: apiRoot, stdio: 'inherit' },
);

const nodeWatch = spawn(
  process.execPath,
  ['--watch', '--env-file-if-exists=../../.env', 'dist/main.js'],
  { cwd: apiRoot, stdio: 'inherit' },
);

let exiting = false;
function shutdown(code = 0) {
  if (exiting) return;
  exiting = true;
  tscWatch.kill('SIGTERM');
  nodeWatch.kill('SIGTERM');
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

nodeWatch.on('exit', (code) => {
  if (!exiting) shutdown(code ?? 0);
});

tscWatch.on('exit', (code) => {
  if (!exiting && code && code !== 0) shutdown(code);
});
