import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Invokes Turborepo safely even when pnpm v12 is installed with its shebang-less
 * POSIX fallback shim (which causes Rust's direct execve in turbo to return ENOEXEC).
 */
function resolvePnpmPath(envPath) {
  const dirs = (envPath || '').split(path.delimiter).filter(Boolean);
  for (const dir of dirs) {
    const candidate = path.join(dir, 'pnpm');
    if (fs.existsSync(candidate)) {
      try {
        fs.accessSync(candidate, fs.constants.X_OK);
        return candidate;
      } catch {
        // continue
      }
    }
  }
  return null;
}

function needsShebangShim(binaryPath) {
  try {
    const fd = fs.openSync(binaryPath, 'r');
    const header = Buffer.alloc(4);
    const bytesRead = fs.readSync(fd, header, 0, 4, 0);
    fs.closeSync(fd);
    if (bytesRead < 2) {
      return false;
    }
    const isShebang = header[0] === 0x23 && header[1] === 0x21; // #!
    const isElf =
      header[0] === 0x7f &&
      header[1] === 0x45 &&
      header[2] === 0x4c &&
      header[3] === 0x46;
    const isMachO =
      (header[0] === 0xcf && header[1] === 0xfa) ||
      (header[0] === 0xfe && header[1] === 0xed) ||
      (header[0] === 0xca && header[1] === 0xfe);
    return !isShebang && !isElf && !isMachO;
  } catch {
    return false;
  }
}

const args = process.argv.slice(2);
const env = { ...process.env };
let tempShimDir = null;

const pnpmPath = resolvePnpmPath(env.PATH);
if (pnpmPath && process.platform !== 'win32' && needsShebangShim(pnpmPath)) {
  tempShimDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cesme-pnpm-shim-'));
  const shimPath = path.join(tempShimDir, 'pnpm');
  fs.writeFileSync(
    shimPath,
    `#!/bin/sh\nexec /bin/sh "${pnpmPath}" "$@"\n`,
    { mode: 0o755 },
  );
  env.PATH = `${tempShimDir}${path.delimiter}${env.PATH || ''}`;
}

const turboBin = path.resolve(
  process.cwd(),
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'turbo.cmd' : 'turbo',
);

const result = spawnSync(turboBin, args, {
  stdio: 'inherit',
  env,
});

if (tempShimDir) {
  fs.rmSync(tempShimDir, { recursive: true, force: true });
}

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
