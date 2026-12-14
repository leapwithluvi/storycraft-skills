#!/usr/bin/env node
// Keeps the skill descriptions in CLAUDE.md and AGENTS.md identical to the
// description in each skills/<name>/SKILL.md frontmatter (the single source).
//
// Usage:
//   node scripts/sync-context-files.mjs          Rewrite CLAUDE.md and AGENTS.md
//   node scripts/sync-context-files.mjs --check  Exit 1 if either file is out of date
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const check = process.argv.includes('--check');

const descriptions = new Map();
for (const name of readdirSync(join(ROOT, 'skills')).sort()) {
  const text = readFileSync(join(ROOT, 'skills', name, 'SKILL.md'), 'utf8');
  const m = text.match(/^description: "([^"\n]*)"$/m);
  if (!m) { console.error(`error: skills/${name}/SKILL.md has no double-quoted description`); process.exit(1); }
  descriptions.set(name, m[1]);
}

const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function syncClaude(text) {
  for (const [name, desc] of descriptions) {
    const re = new RegExp(`^(- \\*\\*${escapeRe(name)}\\*\\*: ).*$`, 'm');
    if (!re.test(text)) throw new Error(`CLAUDE.md has no entry for ${name}`);
    text = text.replace(re, (_, head) => head + desc);
  }
  return text;
}

function syncAgents(text) {
  for (const [name, desc] of descriptions) {
    const re = new RegExp(`(^## ${escapeRe(name)}\\n\\n).*$`, 'm');
    if (!re.test(text)) throw new Error(`AGENTS.md has no entry for ${name}`);
    text = text.replace(re, (_, head) => head + desc);
  }
  return text;
}

let stale = 0;
for (const [file, fn] of [['CLAUDE.md', syncClaude], ['AGENTS.md', syncAgents]]) {
  const path = join(ROOT, file);
  const before = readFileSync(path, 'utf8');
  const after = fn(before);
  if (after === before) { console.log(`${file}: up to date`); continue; }
  if (check) { console.error(`${file}: out of date (run: npm run sync-descriptions)`); stale++; continue; }
  writeFileSync(path, after);
  console.log(`${file}: updated`);
}
process.exit(stale ? 1 : 0);
