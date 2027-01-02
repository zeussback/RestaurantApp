import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const ENV_PATH = path.join(ROOT_DIR, '.env');
const ENV_EXAMPLE_PATH = path.join(ROOT_DIR, '.env.example');
const COMPOSE_FILE = path.join(ROOT_DIR, 'docker', 'docker-compose.yml');
const IS_WIN = process.platform === 'win32';
const PNPM_CMD = IS_WIN ? 'pnpm.cmd' : 'pnpm';

function run(cmd, args, options = {}) {
  const result = spawnSync(cmd, args, {
    cwd: ROOT_DIR,
    stdio: options.silent ? 'pipe' : 'inherit',
    shell: cmd === PNPM_CMD || (IS_WIN && cmd === 'docker'),
    encoding: 'utf8',
  });
  if (result.error) {
    throw result.error;
  }
  return result;
}

function runOrExit(cmd, args, stepLabel) {
  console.log(`\n→ ${stepLabel}`);
  const result = run(cmd, args);
  if (result.status !== 0) {
    console.error(`\nHata: "${stepLabel}" adımı başarısız oldu (çıkış kodu: ${result.status ?? 1}).`);
    process.exit(result.status ?? 1);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForService(label, checkFn, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  process.stdout.write(`→ ${label} hazır olması bekleniyor`);
  while (Date.now() < deadline) {
    if (checkFn()) {
      console.log(' — hazır.');
      return;
    }
    process.stdout.write('.');
    await sleep(1500);
  }
  console.log('');
  console.error(`Hata: ${label} ${timeoutMs / 1000} saniye içinde hazır olmadı.`);
  process.exit(1);
}

async function main() {
  console.log('Çeşme Operasyon Platformu — Yerel Ortam Kurulumu');

  // 1. Ensure .env exists
  if (!fs.existsSync(ENV_PATH)) {
    if (!fs.existsSync(ENV_EXAMPLE_PATH)) {
      console.error('Hata: .env.example dosyası bulunamadı.');
      process.exit(1);
    }
    fs.copyFileSync(ENV_EXAMPLE_PATH, ENV_PATH);
    console.log('→ .env dosyası .env.example üzerinden oluşturuldu.');
  } else {
    console.log('→ Mevcut .env dosyası korundu.');
  }

  // 2. Verify Docker daemon is running
  const dockerCheck = run('docker', ['info'], { silent: true });
  if (dockerCheck.status !== 0) {
    console.error(
      '\nHata: Docker çalışmıyor. Lütfen Docker Desktop uygulamasını açıp "pnpm setup:local" komutunu tekrar çalıştırın.',
    );
    process.exit(1);
  }

  // 3. Start PostgreSQL 16 + Redis 7
  runOrExit(
    'docker',
    ['compose', '-f', COMPOSE_FILE, 'up', '-d'],
    'Docker Compose ile PostgreSQL 16 ve Redis 7 başlatılıyor',
  );

  // 4. Wait until both containers accept connections
  await waitForService('PostgreSQL 16', () => {
    const res = run(
      'docker',
      ['exec', 'cesme-postgres', 'pg_isready', '-U', 'cesme_admin', '-d', 'cesme_app'],
      { silent: true },
    );
    return res.status === 0;
  });

  await waitForService('Redis 7', () => {
    const res = run('docker', ['exec', 'cesme-redis', 'redis-cli', 'ping'], {
      silent: true,
    });
    return res.status === 0 && (res.stdout || '').trim() === 'PONG';
  });

  // 5. Generate Prisma Client, apply RLS migrations, and apply idempotent pilot seed
  runOrExit(PNPM_CMD, ['db:generate'], 'Prisma istemcisi üretiliyor');
  runOrExit(PNPM_CMD, ['db:migrate'], 'Veritabanı migrasyonları ve RLS politikaları uygulanıyor');
  runOrExit(PNPM_CMD, ['db:seed'], 'Çeşme pilot seed verisi yükleniyor');

  console.log(`
Yerel kurulum tamamlandı. Şimdi geliştirme sunucularını başlatmak için çalıştırın:

  pnpm dev

Tarayıcı adresleri:
  - İşletme & Garson Paneli : http://localhost:3001/login
  - Müşteri Kabuğu          : http://localhost:3002/m/cesme-pilot
  - API Sağlık Kontrolü     : http://localhost:3000/api/v1/health

Pilot hesap (cesme-pilot):
  - Yönetici : admin@cesme-pilot.local / PilotAdmin2026 (PIN: 1453)
  - Garson   : garson@cesme-pilot.local / PilotWaiter2026 (PIN: 2580)
  - Mutfak   : mutfak@cesme-pilot.local / PilotKitchen2026 (PIN: 3690)
`);
}

main().catch((error) => {
  console.error('Kurulum hatası:', error);
  process.exit(1);
});
