import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const FORBIDDEN_TRACKED_PATH_PATTERNS = [
  /(^|\/)\.env$/i,
  /(^|\/)\.env\.(?!example$)[^/]+$/i,
  /\.(pem|key|p12|jks)$/i,
  /(^|\/)google-services\.json$/i,
  /(^|\/)GoogleService-Info\.plist$/i,
  /^(storage|uploads)\//,
];

const PEM_HEADER = '-'.repeat(5) + 'BEGIN ';

const FORBIDDEN_SECRET_PATTERNS = [
  { name: 'AWS Access Key', regex: new RegExp('AKIA' + '[0-9A-Z]{16}') },
  { name: 'RSA Private Key', regex: new RegExp(PEM_HEADER + 'RSA PRIVATE KEY') },
  { name: 'OpenSSH Private Key', regex: new RegExp(PEM_HEADER + 'OPENSSH PRIVATE KEY') },
  { name: 'EC Private Key', regex: new RegExp(PEM_HEADER + 'EC PRIVATE KEY') },
  { name: 'PKCS8 Private Key', regex: new RegExp(PEM_HEADER + 'PRIVATE KEY') },
  { name: 'Stripe Live Key', regex: new RegExp('sk_' + 'live_[0-9a-zA-Z]{16,}') },
  { name: 'OpenAI Project Key', regex: new RegExp('sk-' + 'proj-[0-9a-zA-Z_-]{16,}') },
];

const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.yml',
  '.yaml',
  '.md',
  '.dart',
  '.prisma',
  '.sql',
  '.env',
  '.example',
  '.txt',
  '.css',
]);

function getCandidateFiles() {
  const trackedRaw = execFileSync('git', ['ls-files', '-z'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  const tracked = trackedRaw ? trackedRaw.split('\0').filter(Boolean) : [];
  return tracked;
}

function shouldScanContent(relPath) {
  const base = path.basename(relPath);
  if (base === '.env.example' || base === '.gitignore' || base.endsWith('.example')) {
    return true;
  }
  return TEXT_EXTENSIONS.has(path.extname(relPath).toLowerCase());
}

function main() {
  const failures = [];
  const trackedFiles = getCandidateFiles();

  for (const relPath of trackedFiles) {
    const normalized = relPath.split(path.sep).join('/');
    for (const pattern of FORBIDDEN_TRACKED_PATH_PATTERNS) {
      if (pattern.test(normalized)) {
        failures.push(`Forbidden secret/storage file tracked in git: ${normalized}`);
      }
    }

    if (!shouldScanContent(normalized)) continue;
    const absPath = path.join(REPO_ROOT, relPath);
    if (!fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) continue;

    const content = fs.readFileSync(absPath, 'utf8');
    for (const { name, regex } of FORBIDDEN_SECRET_PATTERNS) {
      if (regex.test(content)) {
        failures.push(`Potential ${name} detected in tracked file: ${normalized}`);
      }
    }
  }

  for (const templateRel of ['.env.example', 'backend/.env.example', 'admin-web/.env.example']) {
    const templateAbs = path.join(REPO_ROOT, templateRel);
    if (!fs.existsSync(templateAbs)) {
      failures.push(`Missing required env template: ${templateRel}`);
      continue;
    }
    const content = fs.readFileSync(templateAbs, 'utf8');
    for (const { name, regex } of FORBIDDEN_SECRET_PATTERNS) {
      if (regex.test(content)) {
        failures.push(`Potential ${name} detected in template: ${templateRel}`);
      }
    }
  }

  if (failures.length > 0) {
    console.error('[secrets:check] FAILED:');
    for (const f of failures) {
      console.error(` - ${f}`);
    }
    process.exit(1);
  }

  console.log(
    `[secrets:check] OK (${trackedFiles.length} tracked files + 3 env templates verified clean).`,
  );
}

main();
