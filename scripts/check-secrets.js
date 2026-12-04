/**
 * @file check-secrets.js - Automated repository secret & credential leak scanner (Task 15.4)
 */
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';

const ALLOW_FILES = new Set([
  '.env.example',
  '.env.prod.example',
  'apps/api/src/config/env.js',
  'docker-compose.yml',
  'scripts/check-secrets.js',
]);

const PATTERNS = [
  { name: 'AWS Access Key', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z\-_]{35}\b/g },
  { name: 'GitHub PAT', regex: /\bgh[pousr]_[A-Za-z0-9_]{30,}\b/g },
  { name: 'Private Key Block', regex: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  { name: 'Groq Live Key', regex: /\bgsk_[A-Za-z0-9]{20,}\b/g },
];

const files = execSync('git ls-files --cached --others --exclude-standard', {
  encoding: 'utf8',
})
  .split(/\r?\n/)
  .filter(Boolean);

const findings = [];

for (const rel of files) {
  const normalized = rel.replace(/\\/g, '/');
  if (ALLOW_FILES.has(normalized)) continue;
  if (normalized.startsWith('graphify-out/')) continue;
  if (/\.(png|jpg|jpeg|webp|woff2|ico|pdf|lock|yaml)$/i.test(normalized)) continue;

  const base = path.basename(normalized);
  if (base === '.env' || base.startsWith('.env.local') || base === '.env.prod') {
    findings.push(`${normalized}: unignored env file must never be committed`);
    continue;
  }

  if (!fs.existsSync(rel) || fs.statSync(rel).isDirectory()) continue;
  const content = fs.readFileSync(rel, 'utf8');
  for (const p of PATTERNS) {
    const match = content.match(p.regex);
    if (match) {
      findings.push(`${normalized}: potential ${p.name} detected (${match[0].slice(0, 12)}...)`);
    }
  }
}

if (findings.length > 0) {
  console.error('✗ Secrets scan FAILED:\n' + findings.join('\n'));
  process.exit(1);
}

console.log(`✓ Secrets scan passed across ${files.length} tracked/stageable files: 0 leaks.`);
