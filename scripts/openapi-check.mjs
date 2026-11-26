import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const OPENAPI_JSON_PATH = path.join(REPO_ROOT, 'docs', 'openapi', 'openapi.json');
const ADMIN_TYPES_PATH = path.join(REPO_ROOT, 'admin-web', 'src', 'types', 'api.d.ts');

function readFileOrFail(targetPath, label) {
  if (!fs.existsSync(targetPath)) {
    console.error(`[openapi:check] Missing ${label}: ${path.relative(REPO_ROOT, targetPath)}`);
    process.exit(1);
  }
  return fs.readFileSync(targetPath, 'utf8');
}

function main() {
  const prevSpec = readFileOrFail(OPENAPI_JSON_PATH, 'OpenAPI spec');
  const prevTypes = readFileOrFail(ADMIN_TYPES_PATH, 'Admin Web generated types');

  const env = { ...process.env, SKIP_DB_CONNECT: 'true' };
  execFileSync('npm', ['-w', 'backend', 'run', 'openapi:export'], {
    cwd: REPO_ROOT,
    env,
    stdio: 'inherit',
  });
  execFileSync('npm', ['-w', 'admin-web', 'run', 'openapi:types'], {
    cwd: REPO_ROOT,
    env,
    stdio: 'inherit',
  });

  const nextSpec = readFileOrFail(OPENAPI_JSON_PATH, 'regenerated OpenAPI spec');
  const nextTypes = readFileOrFail(ADMIN_TYPES_PATH, 'regenerated Admin Web types');

  if (prevSpec !== nextSpec || prevTypes !== nextTypes) {
    console.error(
      '[openapi:check] Contract drift detected! Run `npm run openapi:generate` and commit the updated artifacts.',
    );
    if (prevSpec !== nextSpec) {
      console.error(' - Drift in docs/openapi/openapi.json');
    }
    if (prevTypes !== nextTypes) {
      console.error(' - Drift in admin-web/src/types/api.d.ts');
    }
    process.exit(1);
  }

  console.log(
    '[openapi:check] OK (docs/openapi/openapi.json and admin-web/src/types/api.d.ts are up to date).',
  );
}

main();
