import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const DEFAULT_DEV_DB_URL = 'postgresql://postgres:postgres@localhost:5432/saic_campus_dev';
const DEFAULT_TEST_DB_URL = 'postgresql://postgres:postgres@localhost:5432/saic_campus_test';
const HOMEBREW_PG_BIN = '/opt/homebrew/opt/postgresql@17/bin';
const HOMEBREW_PG_DATA = '/opt/homebrew/var/postgresql@17';

const PG_BIN_DIR = process.env.PG_BIN_DIR || HOMEBREW_PG_BIN;
const PG_DATA_DIR = process.env.PG_DATA_DIR || HOMEBREW_PG_DATA;

function buildEnv(extra = {}) {
  const env = { ...process.env, ...extra };
  if (process.platform === 'darwin' && fs.existsSync(PG_BIN_DIR)) {
    const currentPath = env.PATH || '';
    if (!currentPath.split(path.delimiter).includes(PG_BIN_DIR)) {
      env.PATH = `${PG_BIN_DIR}${path.delimiter}${currentPath}`;
    }
  }
  return env;
}

function hasLocalHomebrewCluster() {
  return process.platform === 'darwin' && fs.existsSync(PG_DATA_DIR);
}

function pgCtlBin(env) {
  if (process.platform === 'darwin' && fs.existsSync(path.join(PG_BIN_DIR, 'pg_ctl'))) {
    return path.join(PG_BIN_DIR, 'pg_ctl');
  }
  const probe = spawnSync('which', ['pg_ctl'], { env, encoding: 'utf8' });
  return probe.status === 0 ? probe.stdout.trim() : 'pg_ctl';
}

function psqlBin() {
  if (process.platform === 'darwin' && fs.existsSync(path.join(PG_BIN_DIR, 'psql'))) {
    return path.join(PG_BIN_DIR, 'psql');
  }
  return 'psql';
}

function isLocalClusterRunning(env) {
  if (!hasLocalHomebrewCluster()) {
    const ready = spawnSync('pg_isready', ['-h', 'localhost', '-p', '5432'], {
      env,
      stdio: 'ignore',
    });
    return ready.status === 0;
  }
  const status = spawnSync(pgCtlBin(env), ['-D', PG_DATA_DIR, 'status'], {
    env,
    stdio: 'ignore',
  });
  return status.status === 0;
}

function startPostgres(env) {
  if (!hasLocalHomebrewCluster()) {
    const ready = spawnSync('pg_isready', ['-h', 'localhost', '-p', '5432'], {
      env,
      stdio: 'inherit',
    });
    if (ready.status !== 0) {
      throw new Error('PostgreSQL is not reachable on localhost:5432');
    }
    return false;
  }
  if (isLocalClusterRunning(env)) {
    console.log('[db] PostgreSQL 17 is already running.');
    return false;
  }
  const logFile = path.join(PG_DATA_DIR, 'logfile');
  execFileSync(pgCtlBin(env), ['-D', PG_DATA_DIR, '-l', logFile, 'start'], {
    env,
    stdio: 'inherit',
  });
  console.log('[db] Started Homebrew PostgreSQL 17.');
  return true;
}

function stopPostgres(env) {
  if (!hasLocalHomebrewCluster()) {
    console.log('[db] Non-Homebrew PostgreSQL environment; skipping stop.');
    return;
  }
  if (!isLocalClusterRunning(env)) {
    console.log('[db] PostgreSQL 17 is already stopped.');
    return;
  }
  execFileSync(pgCtlBin(env), ['-D', PG_DATA_DIR, 'stop'], {
    env,
    stdio: 'inherit',
  });
  console.log('[db] Stopped Homebrew PostgreSQL 17.');
}

function printStatus(env) {
  if (!hasLocalHomebrewCluster()) {
    const res = spawnSync('pg_isready', ['-h', 'localhost', '-p', '5432'], {
      env,
      stdio: 'inherit',
    });
    process.exit(res.status ?? 1);
  }
  const res = spawnSync(pgCtlBin(env), ['-D', PG_DATA_DIR, 'status'], {
    env,
    stdio: 'inherit',
  });
  process.exit(res.status ?? 1);
}

function assertStopped(env) {
  if (!hasLocalHomebrewCluster()) {
    console.log('[db] Skipping local cluster stop check outside macOS Homebrew cluster.');
    return;
  }
  if (isLocalClusterRunning(env)) {
    console.error('[db] ERROR: PostgreSQL 17 is still running idle!');
    process.exit(1);
  }
  console.log('[db] Confirmed PostgreSQL 17 is stopped.');
}

function runPsqlAdmin(env, sql, database = 'postgres') {
  const bin = psqlBin();
  const attempts = [];
  if (process.platform === 'darwin') {
    attempts.push([
      '-h',
      'localhost',
      '-p',
      '5432',
      '-d',
      database,
      '-v',
      'ON_ERROR_STOP=1',
      '-tAc',
      sql,
    ]);
    attempts.push([
      '-h',
      'localhost',
      '-p',
      '5432',
      '-U',
      'postgres',
      '-d',
      database,
      '-v',
      'ON_ERROR_STOP=1',
      '-tAc',
      sql,
    ]);
  } else {
    attempts.push([
      '-h',
      'localhost',
      '-p',
      '5432',
      '-U',
      'postgres',
      '-d',
      database,
      '-v',
      'ON_ERROR_STOP=1',
      '-tAc',
      sql,
    ]);
  }

  let lastError;
  for (const args of attempts) {
    const res = spawnSync(bin, args, {
      env: { ...env, PGPASSWORD: env.PGPASSWORD || 'postgres' },
      encoding: 'utf8',
    });
    if (res.status === 0) {
      return res.stdout.trim();
    }
    lastError = res.stderr || res.stdout || `psql exited ${res.status}`;
  }
  throw new Error(`psql execution failed: ${lastError}`);
}

function setupDatabases(env) {
  startPostgres(env);

  const hasPostgresRole = runPsqlAdmin(env, "SELECT 1 FROM pg_roles WHERE rolname = 'postgres';");
  if (hasPostgresRole !== '1') {
    runPsqlAdmin(env, "CREATE ROLE postgres WITH SUPERUSER LOGIN PASSWORD 'postgres';");
    console.log('[db] Created postgres superuser role.');
  } else {
    runPsqlAdmin(env, "ALTER ROLE postgres WITH SUPERUSER LOGIN PASSWORD 'postgres';");
  }

  for (const dbName of ['saic_campus_dev', 'saic_campus_test']) {
    const exists = runPsqlAdmin(env, `SELECT 1 FROM pg_database WHERE datname = '${dbName}';`);
    if (exists !== '1') {
      runPsqlAdmin(env, `CREATE DATABASE ${dbName} OWNER postgres;`);
      console.log(`[db] Created database ${dbName}.`);
    } else {
      console.log(`[db] Database ${dbName} already exists.`);
    }
    const probe = spawnSync(
      psqlBin(),
      ['-h', 'localhost', '-p', '5432', '-U', 'postgres', '-d', dbName, '-c', 'SELECT 1;'],
      {
        env: { ...env, PGPASSWORD: 'postgres' },
        stdio: 'ignore',
      },
    );
    if (probe.status !== 0) {
      throw new Error(`Failed connectivity check for database ${dbName}`);
    }
  }
  console.log('[db] Verified saic_campus_dev and saic_campus_test connectivity.');
}

function runPrisma(env, args, dbUrl) {
  const res = spawnSync('npx', ['-w', 'backend', 'prisma', ...args], {
    cwd: REPO_ROOT,
    env: { ...env, DATABASE_URL: dbUrl },
    stdio: 'inherit',
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

function withTestDb(env, cmdArgs) {
  if (cmdArgs.length === 0) {
    throw new Error('with-test-db requires a command to execute');
  }
  const startedHere = startPostgres(env);
  try {
    const testUrl = env.TEST_DATABASE_URL || DEFAULT_TEST_DB_URL;
    const res = spawnSync(cmdArgs[0], cmdArgs.slice(1), {
      cwd: REPO_ROOT,
      env: {
        ...env,
        DATABASE_URL: testUrl,
        TEST_DATABASE_URL: testUrl,
      },
      stdio: 'inherit',
    });
    if (res.status !== 0) {
      process.exitCode = res.status ?? 1;
    }
  } finally {
    if (startedHere) {
      stopPostgres(env);
    }
  }
}

function main() {
  const [command, ...rest] = process.argv.slice(2);
  const env = buildEnv();

  switch (command) {
    case 'start':
      startPostgres(env);
      break;
    case 'stop':
      stopPostgres(env);
      break;
    case 'status':
      printStatus(env);
      break;
    case 'assert-stopped':
      assertStopped(env);
      break;
    case 'setup':
      setupDatabases(env);
      break;
    case 'migrate':
      runPrisma(env, ['migrate', 'dev'], env.DATABASE_URL || DEFAULT_DEV_DB_URL);
      break;
    case 'test:migrate':
      runPrisma(env, ['migrate', 'deploy'], env.TEST_DATABASE_URL || DEFAULT_TEST_DB_URL);
      break;
    case 'reset':
      runPrisma(env, ['migrate', 'reset', '--force'], env.DATABASE_URL || DEFAULT_DEV_DB_URL);
      break;
    case 'test:reset':
      runPrisma(env, ['migrate', 'reset', '--force'], env.TEST_DATABASE_URL || DEFAULT_TEST_DB_URL);
      break;
    case 'with-test-db':
      withTestDb(env, rest);
      break;
    default:
      console.error(
        'Usage: node scripts/db.mjs <start|stop|status|assert-stopped|setup|migrate|test:migrate|reset|test:reset|with-test-db <cmd...>>',
      );
      process.exit(1);
  }
}

main();
