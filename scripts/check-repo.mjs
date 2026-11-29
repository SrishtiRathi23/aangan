#!/usr/bin/env node
/**
 * Repository guard run in CI (and locally with `npm run check:repo`):
 * 1. secret scan: no API keys, private keys, tokens or service-account JSON in tracked files;
 * 2. size: tracked files stay under 10 MB in total (PromptWars rule), with a 2 MB target.
 * Uses only Node built-ins and `git ls-files`, so it needs no third-party action.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const LIMIT_BYTES = 10 * 1024 * 1024;
const TARGET_BYTES = 2 * 1024 * 1024;

const PATTERNS = [
  ['Google API key', /AIza[0-9A-Za-z_-]{35}/],
  ['Private key block', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['Service account JSON', /"type"\s*:\s*"service_account"/],
  ['GitHub token', /gh[pousr]_[0-9A-Za-z]{36}/],
  ['OAuth client secret', /GOCSPX-[0-9A-Za-z_-]{20,}/],
  ['AWS access key', /AKIA[0-9A-Z]{16}/],
  ['Slack token', /xox[baprs]-[0-9A-Za-z-]{10,}/]
];

const SKIP = [/^package-lock\.json$/, /\.(png|webp|jpg|ico|woff2?)$/];

const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);
let total = 0;
const findings = [];

for (const file of files) {
  let size = 0;
  try {
    size = statSync(file).size;
  } catch {
    continue; // deleted in the working tree
  }
  total += size;
  if (SKIP.some((re) => re.test(file))) continue;
  const text = readFileSync(file, 'utf8');
  for (const [name, re] of PATTERNS) {
    if (re.test(text)) findings.push(`${file}: looks like a ${name}`);
  }
}

const mb = (n) => (n / 1024 / 1024).toFixed(2);
console.info(`Tracked files: ${files.length}, total ${mb(total)} MB (limit 10 MB, target 2 MB).`);

if (findings.length > 0) {
  console.error(`Possible secrets found:\n${findings.join('\n')}`);
  process.exit(1);
}
if (total > LIMIT_BYTES) {
  console.error('Repository is over the 10 MB limit.');
  process.exit(1);
}
if (total > TARGET_BYTES) console.warn('Repository is over the 2 MB target.');
console.info('No secrets found.');
