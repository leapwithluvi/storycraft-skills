import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(process.cwd());
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const exists = (p) => existsSync(join(ROOT, p));
const skillNames = readdirSync(join(ROOT, 'skills'), { withFileTypes: true })
  .filter(d => d.isDirectory() && exists(`skills/${d.name}/SKILL.md`))
  .map(d => d.name).sort();
const cfg = json('.version-bump.json');
const NAME = 'storycraft';

function getField(file, field) {
  if (file.endsWith('.yaml')) return read(file).match(/^version:[ \t]*["']?([^"'\s#]+)["']?[ \t]*$/m)?.[1];
  return field.split('.').reduce((n, k) => n?.[k], json(file));
}

describe('Manifest consistency', () => {
  it('every declared version file exists and all versions agree', () => {
    const versions = cfg.files.map(({ path, field }) => {
      assert.ok(exists(path), `declared manifest missing: ${path}`);
      const v = getField(path, field);
      assert.match(v ?? '', /^\d+\.\d+\.\d+/, `${path} (${field}) has no semver version`);
      return v;
    });
    assert.deepEqual([...new Set(versions)].length, 1, `version drift: ${versions.join(', ')}`);
  });

  it('every plugin manifest on disk is covered by .version-bump.json', () => {
    const declared = new Set(cfg.files.map(f => f.path));
    const onDisk = readdirSync(ROOT).filter(d => /^\.[a-z]+-plugin$/.test(d))
      .flatMap(d => readdirSync(join(ROOT, d)).filter(f => /^(plugin\.(json|yaml)|marketplace\.json)$/.test(f)).map(f => `${d}/${f}`))
      .concat(exists('gemini-extension.json') ? ['gemini-extension.json'] : []);
    for (const f of onDisk) assert.ok(declared.has(f), `${f} is not listed in .version-bump.json`);
  });

  it('uses one plugin name everywhere', () => {
    assert.equal(json('package.json').name, NAME);
    for (const f of ['.claude-plugin/plugin.json', '.cursor-plugin/plugin.json', '.codex-plugin/plugin.json', '.devin-plugin/plugin.json',
      '.kimi-plugin/plugin.json', '.antigravity-plugin/plugin.json', '.muse-plugin/plugin.json', 'gemini-extension.json']) {
      assert.equal(json(f).name, NAME, `${f} name`);
    }
    assert.match(read('.hermes-plugin/plugin.yaml'), new RegExp(`^name: ${NAME}$`, 'm'));
    for (const f of ['.claude-plugin/marketplace.json', '.muse-plugin/marketplace.json']) {
      assert.equal(json(f).plugins[0].name, NAME, `${f} plugin name`);
    }
    assert.equal(json('.agents/plugins/marketplace.json').plugins[0].name, NAME);
  });

  it('marketplace manifests share one marketplace name', () => {
    const names = ['.claude-plugin/marketplace.json', '.muse-plugin/marketplace.json', '.agents/plugins/marketplace.json'].map(f => json(f).name);
    assert.equal(new Set(names).size, 1, names.join(', '));
  });

  it('plugin manifests carry the same skill count as skills/', () => {
    const n = String(skillNames.length);
    for (const f of ['.claude-plugin/plugin.json', '.cursor-plugin/plugin.json', '.codex-plugin/plugin.json', '.antigravity-plugin/plugin.json', '.muse-plugin/plugin.json', 'package.json']) {
      const d = json(f).description;
      const m = d.match(/(\d+) (?:literary )?craft skills/);
      if (m) assert.equal(m[1], n, `${f} description says ${m[1]} skills`);
    }
  });
});

describe('Manifest path references resolve', () => {
  it('Muse skill list equals the skills/ directories', () => {
    const skills = json('.muse-plugin/plugin.json').capabilities.skills;
    assert.deepEqual(skills.map(s => s.id).sort(), skillNames);
    for (const s of skills) assert.ok(exists(s.path), `missing ${s.path}`);
  });

  it('skills directory references exist', () => {
    for (const f of ['.cursor-plugin/plugin.json', '.codex-plugin/plugin.json', '.kimi-plugin/plugin.json']) {
      const p = json(f).skills;
      assert.ok(exists(p.replace(/^\.\//, '')), `${f}: skills path ${p} missing`);
    }
  });

  it('logo and icon assets exist', () => {
    const logo = json('.antigravity-plugin/plugin.json').logo;
    assert.ok(exists(logo), `antigravity logo missing: ${logo}`);
    const iface = json('.codex-plugin/plugin.json').interface;
    for (const k of ['logo', 'composerIcon']) if (iface[k]) assert.ok(exists(iface[k].replace(/^\.\//, '')), `codex ${k} missing`);
  });

  it('gemini context file, skill bootstrap, and package entries exist', () => {
    assert.ok(exists(json('gemini-extension.json').contextFileName));
    assert.ok(exists(`skills/${json('.kimi-plugin/plugin.json').sessionStart.skill}/SKILL.md`));
    const pkg = json('package.json');
    assert.ok(exists(pkg.main), 'package.json main');
    for (const e of pkg.pi.extensions) assert.ok(exists(e.replace(/^\.\//, '')), `pi extension ${e}`);
    for (const s of pkg.pi.skills) assert.ok(exists(s.replace(/^\.\//, '')), `pi skills ${s}`);
    assert.ok(exists('index.js'));
  });

  it('marketplace sources are local', () => {
    for (const f of ['.claude-plugin/marketplace.json', '.muse-plugin/marketplace.json']) assert.equal(json(f).plugins[0].source, './');
  });
});

describe('Runtime entrypoints load', () => {
  it('root index re-exports the OpenCode plugin', async () => {
    const m = await import(join(ROOT, 'index.js'));
    assert.equal(m.default.id, NAME);
    assert.equal(typeof m.default.setup, 'function');
    assert.equal(typeof m.default.server, 'function');
  });

  it('Pi extension injects the bootstrap once', async () => {
    const { default: ext } = await import(join(ROOT, '.pi/extensions/storycraft.js'));
    const h = {};
    ext({ on: (e, f) => { h[e] = f; } });
    const r = await h.context({ messages: [{ role: 'user', content: 'hi' }] });
    assert.equal(r.messages.length, 2);
    assert.equal(await h.context({ messages: r.messages }), undefined);
  });
});
