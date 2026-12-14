#!/usr/bin/env node
// bump-version.mjs — bump version numbers across every manifest declared in
// .version-bump.json, with drift detection and a repo-wide audit.
// Zero dependencies. Adapted from obra/superpowers (MIT, Copyright (c) 2025 Jesse Vincent).
// See THIRD_PARTY_NOTICES.md for the full license text.
//
// Usage:
//   node scripts/bump-version.mjs <new-version>   Bump all declared files
//   node scripts/bump-version.mjs --check         Show versions, detect drift
//   node scripts/bump-version.mjs --audit         Check + scan for undeclared version strings
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const CONFIG = JSON.parse(readFileSync(join(ROOT, '.version-bump.json'), 'utf8'));
// A declared path may contain one "*" path segment (e.g. "skills/*/SKILL.md"); expand it to
// every existing directory entry so each skill's frontmatter version is tracked individually.
function expandEntries(files) {
  const out = [];
  for (const entry of files) {
    if (!entry.path.includes('*')) { out.push(entry); continue; }
    const [head, tail] = entry.path.split('/*/');
    if (tail === undefined) throw new Error(`unsupported wildcard in ${entry.path}`);
    for (const name of readdirSync(join(ROOT, head)).sort()) {
      const rel = `${head}/${name}/${tail}`;
      if (existsSync(join(ROOT, rel))) out.push({ ...entry, path: rel });
    }
  }
  return out;
}
const FILES = expandEntries(CONFIG.files);
const SEMVER = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;

const isYaml = (p) => p.endsWith('.yaml') || p.endsWith('.yml');
const isMarkdown = (p) => p.endsWith('.md');
// Markdown: only the YAML frontmatter block (between the first two --- lines) is read or written.
const FRONTMATTER_RE = /^---\n([\s\S]*?)\n---\n/;
const MD_VERSION_RE = /^version:[ \t]*(["']?)([^"'\s#]+)\1[ \t]*$/m;
// Top-level scalar "version: x.y.z" (quotes optional). Anchored to column 0 so
// nested keys never match.
const YAML_RE = /^version:[ \t]*["']?([^"'\s#]+)["']?[ \t]*$/m;

function readField(file, field) {
  const text = readFileSync(file, 'utf8');
  if (isMarkdown(file)) {
    const fm = text.match(FRONTMATTER_RE);
    const m = fm && fm[1].match(MD_VERSION_RE);
    if (!m) throw new Error(`no frontmatter "${field}" in ${file}`);
    return m[2];
  }
  if (isYaml(file)) {
    const m = text.match(YAML_RE);
    if (!m) throw new Error(`no top-level "${field}" in ${file}`);
    return m[1];
  }
  let node = JSON.parse(text);
  for (const key of field.split('.')) node = node?.[key];
  if (typeof node !== 'string') throw new Error(`field "${field}" is not a string in ${file}`);
  return node;
}

function writeField(file, field, value) {
  const text = readFileSync(file, 'utf8');
  if (isMarkdown(file)) {
    const fm = text.match(FRONTMATTER_RE);
    if (!fm || !MD_VERSION_RE.test(fm[1])) throw new Error(`no frontmatter "${field}" in ${file}`);
    const updated = fm[1].replace(MD_VERSION_RE, (_, q) => `version: ${q}${value}${q}`);
    writeFileSync(file, text.replace(fm[1], () => updated));
    return;
  }
  if (isYaml(file)) {
    if (!YAML_RE.test(text)) throw new Error(`no top-level "${field}" in ${file}`);
    writeFileSync(file, text.replace(YAML_RE, `version: ${value}`));
    return;
  }
  const data = JSON.parse(text);
  const keys = field.split('.');
  const last = keys.pop();
  let node = data;
  for (const key of keys) node = node[key];
  node[last] = value;
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

function check() {
  let drift = false;
  const seen = [];
  console.log('Version check:\n');
  for (const { path, field } of FILES) {
    const full = join(ROOT, path);
    const label = `${path} (${field})`.padEnd(45);
    if (!existsSync(full)) { console.log(`  ${label}  MISSING`); drift = true; continue; }
    const v = readField(full, field);
    console.log(`  ${label}  ${v}`);
    seen.push(v);
  }
  const unique = [...new Set(seen)];
  console.log('');
  if (unique.length > 1) { console.log(`DRIFT DETECTED: ${unique.join(', ')}`); drift = true; }
  else if (!drift) console.log(`All files agree: ${unique[0]}`);
  return drift ? 1 : 0;
}

function walk(dir, excludes, out = []) {
  for (const name of readdirSync(dir)) {
    if (excludes.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, excludes, out);
    else if (st.size < 2_000_000) out.push(full);
  }
  return out;
}

function audit() {
  const status = check();
  const versions = FILES.filter(f => existsSync(join(ROOT, f.path))).map(f => readField(join(ROOT, f.path), f.field));
  const counts = new Map();
  for (const v of versions) counts.set(v, (counts.get(v) ?? 0) + 1);
  const [current] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (!current) { console.error('error: could not determine current version'); return 1; }

  console.log(`\nAudit: scanning repo for version string '${current}'...\n`);
  const declared = new Set(FILES.map(f => f.path));
  const excludes = new Set(CONFIG.audit?.exclude ?? []);
  excludes.add('.git'); excludes.add('node_modules');
  // Match the version unless it is part of a longer number (e.g. an IP address).
  const pattern = new RegExp(`(^|[^0-9.])${current.replace(/\./g, '\\.')}([^0-9]|$)`);
  let undeclared = 0;
  for (const file of walk(ROOT, excludes)) {
    const rel = relative(ROOT, file);
    if (declared.has(rel)) continue;
    let text;
    try { text = readFileSync(file, 'utf8'); } catch { continue; }
    if (text.includes('\u0000')) continue; // binary
    text.split('\n').forEach((line, i) => {
      if (pattern.test(line)) {
        if (!undeclared) console.log(`UNDECLARED files containing '${current}':`);
        undeclared++;
        console.log(`  ${rel}:${i + 1}: ${line.trim().slice(0, 100)}`);
      }
    });
  }
  if (!undeclared) console.log('No undeclared files contain the version string. All clear.');
  else console.log('\nReview the above. If they should be bumped, add them to .version-bump.json; otherwise add them to audit.exclude.');
  return status;
}

function bump(version) {
  if (!SEMVER.test(version)) { console.error(`error: '${version}' does not look like a version (expected X.Y.Z)`); return 1; }
  // Preflight: every declared manifest must exist and be readable before we write anything.
  for (const { path, field } of FILES) {
    const full = join(ROOT, path);
    if (!existsSync(full)) { console.error(`error: declared manifest is missing: ${path}`); return 1; }
    readField(full, field);
  }
  console.log(`Bumping all declared files to ${version}...\n`);
  for (const { path, field } of FILES) {
    const full = join(ROOT, path);
    const old = readField(full, field);
    writeField(full, field, version);
    console.log(`  ${`${path} (${field})`.padEnd(45)}  ${old} -> ${version}`);
  }
  console.log('\nDone. Running audit to check for missed files...\n');
  return audit();
}

const arg = process.argv[2];
let code;
if (arg === '--check') code = check();
else if (arg === '--audit') code = audit();
else if (!arg || arg === '--help' || arg === '-h') {
  console.log('Usage: bump-version.mjs <new-version> | --check | --audit');
  code = 0;
} else if (arg.startsWith('--')) { console.error(`error: unknown flag '${arg}'`); code = 1; }
else code = bump(arg);
process.exit(code);
