import fs from 'fs';
import path from 'path';

let fail = false;

console.log('=== Checking for TypeScript ===');
function scanDirForTs(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (['node_modules', '.git', '.next', 'graphify-out'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDirForTs(full);
    } else {
      if (
        (entry.name.endsWith('.ts') ||
          entry.name.endsWith('.tsx') ||
          entry.name.startsWith('tsconfig')) &&
        !entry.name.endsWith('.d.ts')
      ) {
        console.error(`✗ TypeScript file found: ${full}`);
        fail = true;
      }
    }
  }
}
scanDirForTs('.');

function checkPackages(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (['node_modules', '.git', '.next', 'graphify-out'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      checkPackages(full);
    } else if (entry.name === 'package.json') {
      const content = fs.readFileSync(full, 'utf8');
      if (/"(typescript|ts-node|tsx|tsup|@types\/[^"]+)"/.test(content)) {
        console.error(`✗ TypeScript dependency found in: ${full}`);
        fail = true;
      }
    }
  }
}
checkPackages('.');
if (!fail) console.log('✓ No TypeScript found. OK.');

console.log('=== Checking UI Provenance ===');
const appDir = 'apps/web/src/app';
const compDir = 'apps/web/src/components';
const specDir = 'design-system/dormio';

if (fs.existsSync(appDir)) {
  function scanAppPages(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'api' || entry.name === 'dev') continue;
        scanAppPages(full);
      } else if (entry.name === 'page.jsx' || entry.name === 'layout.jsx') {
        const content = fs.readFileSync(full, 'utf8');
        const lines = content.split('\n').slice(0, 5);
        const match = lines.join('\n').match(/ui-spec:\s*(\S+)/);
        if (!match) {
          console.error(
            `✗ ${full}: missing '// ui-spec: design-system/dormio/pages/<name>.md' header`
          );
          fail = true;
          continue;
        }
        const specPath = match[1].trim();
        if (!fs.existsSync(specPath)) {
          console.error(`✗ ${full}: spec file not found: ${specPath}`);
          fail = true;
          continue;
        }
        const specContent = fs.readFileSync(specPath, 'utf8');
        if (!specContent.includes('## UI UX Pro Max evidence')) {
          console.error(`✗ ${specPath}: missing '## UI UX Pro Max evidence' section`);
          fail = true;
        }
        const searchMatches = (specContent.match(/search\.py/g) || []).length;
        if (searchMatches < 3) {
          console.error(
            `✗ ${specPath}: needs ≥ 3 recorded search.py commands (found ${searchMatches})`
          );
          fail = true;
        }
        if (!specContent.includes('Selection rationale')) {
          console.error(`✗ ${specPath}: missing 'Selection rationale'`);
          fail = true;
        }
        if (!specContent.includes('Screenshot review log')) {
          console.error(`✗ ${specPath}: missing 'Screenshot review log'`);
          fail = true;
        }
      }
    }
  }
  scanAppPages(appDir);
}

if (fs.existsSync(compDir)) {
  const compMdPath = path.join(specDir, 'COMPONENTS.md');
  if (!fs.existsSync(compMdPath)) {
    console.error(`✗ ${compMdPath} missing`);
    fail = true;
  } else {
    const compMd = fs.readFileSync(compMdPath, 'utf8');
    const compFiles = fs.readdirSync(compDir);
    for (const f of compFiles) {
      if (!f.endsWith('.jsx') || f.endsWith('.test.jsx') || f.endsWith('.stories.jsx')) continue;
      const base = path.basename(f, '.jsx');
      if (!compMd.toLowerCase().includes(base.toLowerCase())) {
        console.error(`✗ Component '${base}' (${f}) not registered in COMPONENTS.md`);
        fail = true;
      }
    }
  }
}

console.log('=== Checking UI Rules ===');
const uiDirs = ['apps/web/src', 'packages/ui/src'];
const allowlistPath = 'scripts/ui-hex-allowlist.txt';
const allowlist = fs.existsSync(allowlistPath)
  ? fs
      .readFileSync(allowlistPath, 'utf8')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
  : [];

const BANS = [
  {
    label: 'Gradients are banned',
    regex:
      /(linear|radial|conic)-gradient|bg-gradient-|\b(from|via|to)-(\[|#|[a-z]+-[0-9]{2,3}\b|transparent|current)/,
  },
  {
    label: 'Black is banned',
    regex:
      /#000(000)?\b|\bbg-black\b|\btext-black\b|\bborder-black\b|\b(color|background)\s*:\s*black\b|rgb\(0,\s*0,\s*0\)/,
  },
  { label: 'Dark theme is out of scope for v1', regex: /dark:|prefers-color-scheme:\s*dark/ },
  { label: 'Glassmorphism/blur panels are banned', regex: /backdrop-blur|backdrop-filter/ },
  { label: 'Lorem ipsum is banned', regex: /[Ll]orem [Ii]psum/ },
  {
    label: 'Tailwind arbitrary values are banned',
    regex:
      /\b(text|bg|border|ring|fill|stroke|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|space-x|space-y|rounded)-\[/,
  },
];

function checkUiRules(dir) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.git', '.next'].includes(entry.name)) continue;
      checkUiRules(full);
    } else if (/\.(jsx?|mjs|css|scss|mdx)$/.test(entry.name)) {
      if (entry.name === 'tokens.css') continue;
      const content = fs.readFileSync(full, 'utf8');
      for (const ban of BANS) {
        if (ban.regex.test(content)) {
          console.error(`✗ ${ban.label} in ${full}`);
          fail = true;
        }
      }
      // Check hardcoded hex colors
      const hexMatches = content.match(/#[0-9a-fA-F]{3,8}\b/g);
      if (hexMatches && !allowlist.some((allowed) => full.replace(/\\/g, '/').includes(allowed))) {
        console.error(
          `✗ Hardcoded hex color found in ${full}: ${hexMatches.slice(0, 3).join(', ')}`
        );
        fail = true;
      }
    }
  }
}
for (const d of uiDirs) checkUiRules(d);

if (fail) {
  console.error('\nChecks FAILED.');
  process.exit(1);
} else {
  console.log('\nAll provenance, typescript, and UI rule checks passed OK.');
}
