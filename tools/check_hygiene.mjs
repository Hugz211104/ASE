import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const MAX_TS_LINES = 550;

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name.endsWith('.ts')) out.push(full);
  }
  return out;
}

const tsFiles = walk(SRC_DIR);
const nonTestTs = tsFiles.filter((f) => !f.endsWith('.test.ts') && !f.endsWith('.d.ts'));
const contents = new Map(tsFiles.map((f) => [f, fs.readFileSync(f, 'utf8')]));
const rel = (f) => path.relative(ROOT, f).replaceAll('\\', '/');

const violations = [];

const lineRules = [
  { name: 'no-any', re: /:\s*any\b|\bas\s+any\b/ },
  { name: 'no-console-log', re: /\bconsole\.log\s*\(/ },
  { name: 'no-todo-marker', re: /\b(TODO|FIXME|HACK|XXX)\b/ },
  {
    name: 'no-raw-fetch-outside-api',
    re: /\bfetch\s*\(/,
    allow: (relPath) => relPath === 'src/core/ApiClient.ts',
  },
];

for (const file of nonTestTs) {
  const relPath = rel(file);
  const text = contents.get(file);
  const lines = text.split(/\r?\n/);

  if (lines.length > MAX_TS_LINES) {
    violations.push(`${relPath}:1: max-lines (${lines.length} > ${MAX_TS_LINES})`);
  }

  lines.forEach((line, idx) => {
    for (const rule of lineRules) {
      if (rule.allow && rule.allow(relPath)) continue;
      if (rule.re.test(line)) {
        violations.push(`${relPath}:${idx + 1}: ${rule.name} — ${line.trim()}`);
      }
    }
  });

  if (/catch\s*(?:\([^)]*\))?\s*\{\s*\}/.test(text)) {
    violations.push(`${relPath}:1: no-empty-catch`);
  }
}

// Check for orphan non-test .ts files (never imported anywhere in src/ or index.html)
const imported = new Set();
const importRe = /(?:from|import)\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
for (const file of tsFiles) {
  const text = contents.get(file);
  let m;
  while ((m = importRe.exec(text)) !== null) {
    const spec = m[1] || m[2];
    if (!spec.startsWith('.')) continue;
    const base = path.resolve(path.dirname(file), spec);
    for (const cand of [base, `${base}.ts`, path.join(base, 'index.ts')]) {
      if (contents.has(cand)) {
        imported.add(cand);
        break;
      }
    }
  }
}

const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const file of nonTestTs) {
  const r = rel(file);
  if (r === 'src/main.ts') continue;
  if (!imported.has(file) && !indexHtml.includes(path.basename(file, '.ts'))) {
    violations.push(`${r}:1: no-orphan-file (never imported)`);
  }
}

if (violations.length > 0) {
  console.error(`Hygiene check failed (${violations.length} violation(s)):`);
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}

console.log(`Hygiene check passed (${nonTestTs.length} non-test .ts files).`);
