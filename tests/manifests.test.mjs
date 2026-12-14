import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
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

// "skills/*/SKILL.md" expands to one entry per skill directory.
const versionEntries = cfg.files.flatMap((e) => {
  if (!e.path.includes('*')) return [e];
  const [head, tail] = e.path.split('/*/');
  return readdirSync(join(ROOT, head)).sort().map((n) => ({ ...e, path: `${head}/${n}/${tail}` }));
});

function getField(file, field) {
  if (file.endsWith('.md')) {
    const fm = read(file).match(/^---\n([\s\S]*?)\n---\n/);
    return fm?.[1].match(/^version:[ \t]*(["']?)([^"'\s#]+)\1[ \t]*$/m)?.[2];
  }
  if (file.endsWith('.yaml')) return read(file).match(/^version:[ \t]*["']?([^"'\s#]+)["']?[ \t]*$/m)?.[1];
  return field.split('.').reduce((n, k) => n?.[k], json(file));
}

describe('Manifest consistency', () => {
  it('every declared version file exists and all versions agree', () => {
    const versions = versionEntries.map(({ path, field }) => {
      assert.ok(exists(path), `declared manifest missing: ${path}`);
      const v = getField(path, field);
      assert.match(v ?? '', /^\d+\.\d+\.\d+/, `${path} (${field}) has no semver version`);
      return v;
    });
    assert.deepEqual([...new Set(versions)].length, 1, `version drift: ${versions.join(', ')}`);
  });

  it('every plugin manifest on disk is covered by .version-bump.json', () => {
    const declared = new Set(versionEntries.map(f => f.path));
    const onDisk = readdirSync(ROOT).filter(d => /^\.[a-z]+-plugin$/.test(d))
      .flatMap(d => readdirSync(join(ROOT, d)).filter(f => /^(plugin\.(json|yaml)|marketplace\.json)$/.test(f)).map(f => `${d}/${f}`))
      .concat(exists('gemini-extension.json') ? ['gemini-extension.json'] : []);
    for (const f of onDisk) assert.ok(declared.has(f), `${f} is not listed in .version-bump.json`);
  });

  it('every skill carries the plugin version in its frontmatter (set by npm run bump-version)', () => {
    const pluginVersion = json('package.json').version;
    const wrong = skillNames.filter((n) => getField(`skills/${n}/SKILL.md`, 'version') !== pluginVersion);
    assert.deepEqual(wrong, [], `skills not at ${pluginVersion}; run: npm run bump-version -- ${pluginVersion}`);
  });

  it('SECURITY.md lists exactly the files that are executable', () => {
    const skip = new Set(['.git', 'node_modules']);
    const found = [];
    const walk = (dir) => {
      for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
        if (skip.has(e.name)) continue;
        const rel = dir ? `${dir}/${e.name}` : e.name;
        if (e.isDirectory()) walk(rel);
        else if (statSync(join(ROOT, rel)).mode & 0o111) found.push(rel);
      }
    };
    walk('');
    const security = read('SECURITY.md');
    const listed = [...security.matchAll(/`((?:hooks|tests|scripts)\/[\w.-]+)`/g)].map((m) => m[1]);
    const unlisted = found.filter((f) => !listed.includes(f));
    assert.deepEqual(unlisted, [], `executable files not named in SECURITY.md: ${unlisted.join(', ')}`);
    assert.match(security, new RegExp(`Exactly ${['zero','one','two','three','four','five','six'][found.length]}`), `SECURITY.md executable count must say "Exactly ${found.length}" (found: ${found.join(', ')})`);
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

  it('session hook files exist and are wired to the right harnesses', () => {
    const claude = json('hooks/hooks.json').hooks.SessionStart[0].hooks[0];
    assert.match(claude.command, /hooks\/run-hook\.cmd.*session-start/);
    assert.equal(json('hooks/hooks-cursor.json').hooks.sessionStart[0].command, './hooks/run-hook.cmd session-start');
    assert.equal(json('.cursor-plugin/plugin.json').hooks, './hooks/hooks-cursor.json');
    for (const f of ['hooks/session-start', 'hooks/run-hook.cmd']) assert.ok(exists(f), `${f} missing`);
  });

  it('marketplace sources are local', () => {
    for (const f of ['.claude-plugin/marketplace.json', '.muse-plugin/marketplace.json']) assert.equal(json(f).plugins[0].source, './');
  });
});

describe('Per-harness guardrails', () => {
  it('Codex keeps an empty hooks object so it does not auto-discover hooks/hooks.json', () => {
    // Codex has no session-start event. The empty object is deliberate: it stops Codex
    // from auto-loading the Claude Code hook config under hooks/. Do not "clean it up".
    assert.deepEqual(json('.codex-plugin/plugin.json').hooks, {});
  });

  it('Devin manifest stays skills-only (skills are auto-discovered, no hook fields)', () => {
    const m = json('.devin-plugin/plugin.json');
    const unsupported = ['skills', 'hooks', 'commands', 'sessionStart', 'contextFileName', 'inject'];
    assert.deepEqual(unsupported.filter(f => f in m), [], 'unsupported Devin manifest fields');
  });

  it('Antigravity has no root hooks.json (it would be shared by every harness reading the repo root)', () => {
    assert.equal(exists('hooks.json'), false);
  });

  it('Kimi loads using-storycraft at session start', () => {
    assert.equal(json('.kimi-plugin/plugin.json').sessionStart.skill, 'using-storycraft');
  });

  it('Muse registers the SessionStart hook through the shared script', () => {
    const hook = json('.muse-plugin/plugin.json').capabilities.hooks.find(h => h.id === 'session-start');
    assert.ok(hook, 'muse session-start hook missing');
    assert.equal(hook.event, 'SessionStart');
    assert.equal(hook.command.join(' '), 'bash hooks/session-start');
  });

  it('Codex marketplace entry is installable', () => {
    const entry = json('.agents/plugins/marketplace.json').plugins[0];
    assert.deepEqual(entry.policy, { installation: 'AVAILABLE', authentication: 'ON_INSTALL' });
    assert.equal(entry.category, 'Developer Tools');
  });
});

describe('Skill packaging', () => {
  // After a compaction Claude Code re-attaches each invoked skill truncated to 20,000
  // characters. Bytes are stricter than characters for non-ASCII text.
  it('every SKILL.md is under 20,000 bytes', () => {
    for (const name of skillNames) {
      const size = readFileSync(join(ROOT, 'skills', name, 'SKILL.md')).length;
      assert.ok(size < 20000, `skills/${name}/SKILL.md is ${size} bytes; move rarely-needed content into references/`);
    }
  });

  it('skills ship no development material (creation logs, pressure scenarios)', () => {
    const bad = [];
    const walk = (dir) => {
      for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
        const rel = `${dir}/${e.name}`;
        if (e.isDirectory()) walk(rel);
        else if (e.name === 'CREATION-LOG.md' || /^test-.*\.md$/.test(e.name)) bad.push(rel);
      }
    };
    walk('skills');
    assert.deepEqual(bad, []);
  });
});

describe('Skill descriptions', () => {
  // A description says only WHEN to use a skill. If it summarizes the workflow, agents follow the
  // summary instead of reading the skill (see superpowers' writing-skills/references/discovery.md).
  const descOf = (name) => {
    const m = readFileSync(join(ROOT, 'skills', name, 'SKILL.md'), 'utf8').match(/^description: "([^"\n]*)"$/m);
    return m ? m[1] : null;
  };

  it('every description is double-quoted, starts with "Use when", stays short, and has no workflow summary', () => {
    const bad = [];
    for (const name of skillNames) {
      const d = descOf(name);
      if (d === null) { bad.push(`${name}: description must be on one line, in double quotes, with no inner double quotes`); continue; }
      if (!d.startsWith('Use when ')) bad.push(`${name}: must start with "Use when " (got "${d.slice(0, 30)}")`);
      if (d.length > 300) bad.push(`${name}: ${d.length} chars; keep under 300`);
      if (/ — | – /.test(d)) bad.push(`${name}: contains a dash clause, which usually starts a workflow summary`);
    }
    assert.deepEqual(bad, []);
  });

  it('CLAUDE.md and AGENTS.md carry the exact SKILL.md description (run: npm run sync-descriptions)', () => {
    const claude = readFileSync(join(ROOT, 'CLAUDE.md'), 'utf8');
    const agents = readFileSync(join(ROOT, 'AGENTS.md'), 'utf8');
    const bad = [];
    for (const name of skillNames) {
      const d = descOf(name);
      if (!claude.includes(`- **${name}**: ${d}\n`)) bad.push(`CLAUDE.md: ${name}`);
      if (!agents.includes(`## ${name}\n\n${d}\n`)) bad.push(`AGENTS.md: ${name}`);
    }
    assert.deepEqual(bad, []);
  });
});

describe('Skill cross-references', () => {
  const read2 = (p) => readFileSync(join(ROOT, p), 'utf8');
  const templateHeadings = new Set();
  const placeholderHeadings = []; // e.g. "Session [Date]" matches "Session 2026-11-01"
  for (const f of ['templates/story-state.template.md', 'templates/story-bible.template.md']) {
    for (const m of read2(f).matchAll(/^#{2,3} (.+)$/gm)) {
      const h = m[1].trim();
      if (/\[[^\]]*\]/.test(h)) {
        const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        placeholderHeadings.push(new RegExp('^' + h.split(/\[[^\]]*\]/).map(escapeRe).join('.+') + '$'));
      } else templateHeadings.add(h);
    }
  }
  const isTemplateHeading = (h) => templateHeadings.has(h) || placeholderHeadings.some(re => re.test(h));
  const skillFiles = [];
  for (const name of skillNames) {
    skillFiles.push(`skills/${name}/SKILL.md`);
    const refDir = join(ROOT, 'skills', name, 'references');
    if (existsSync(refDir)) for (const f of readdirSync(refDir)) skillFiles.push(`skills/${name}/references/${f}`);
  }

  it('every heading a skill tells the agent to edit exists in the story-state / story-bible templates', () => {
    const bad = [];
    for (const f of skillFiles) {
      read2(f).split('\n').forEach((line, i) => {
        for (const m of line.matchAll(/`#{2,3} ([^`]+)`/g)) {
          if (!isTemplateHeading(m[1].trim())) bad.push(`${f}:${i + 1}  \`${m[0].slice(1, -1)}\``);
        }
        const q = line.match(/^>\s*#{2,3} (.+)$/);
        if (q && !isTemplateHeading(q[1].trim().replace(/: .*$/, '')) && !isTemplateHeading(q[1].trim())) {
          bad.push(`${f}:${i + 1}  quoted example heading "${q[1].trim()}"`);
        }
      });
    }
    assert.deepEqual(bad, [], 'headings not found in templates/:\n' + bad.join('\n'));
  });

  it('skills point at header fields and never at the plugin templates as files to edit', () => {
    const bad = [];
    for (const f of skillFiles) {
      read2(f).split('\n').forEach((line, i) => {
        if (/`## Current Active (Chapter|Scene)`/.test(line)) bad.push(`${f}:${i + 1} header field written as a heading`);
        if (/Update `templates\//.test(line)) bad.push(`${f}:${i + 1} tells the agent to edit a template file`);
        if (/storycraft init/.test(line)) bad.push(`${f}:${i + 1} references a CLI that does not exist`);
      });
    }
    assert.deepEqual(bad, []);
  });

  it('every file in a skill\'s references/ is linked from its SKILL.md, and every relative link resolves', () => {
    const bad = [];
    for (const name of skillNames) {
      const text = read2(`skills/${name}/SKILL.md`);
      const refDir = join(ROOT, 'skills', name, 'references');
      if (existsSync(refDir)) {
        for (const f of readdirSync(refDir)) {
          if (!text.includes(`](references/${f})`)) bad.push(`skills/${name}: references/${f} is never linked from SKILL.md`);
        }
      }
      for (const m of text.matchAll(/\]\((?!https?:|#)([^)\s]+)\)/g)) {
        if (!existsSync(join(ROOT, 'skills', name, m[1]))) bad.push(`skills/${name}: broken link ${m[1]}`);
      }
    }
    assert.deepEqual(bad, []);
  });

  it('references to other skills resolve', () => {
    const names = new Set(skillNames);
    const bad = [];
    for (const f of skillFiles) {
      for (const m of read2(f).matchAll(/`(novel-[a-z-]+|using-storycraft)`/g)) if (!names.has(m[1])) bad.push(`${f}: ${m[1]}`);
    }
    assert.deepEqual(bad, []);
  });
});

describe('Runtime entrypoints load', () => {
  it('root index re-exports the OpenCode plugin', async () => {
    const m = await import(join(ROOT, 'index.js'));
    assert.equal(m.default.id, NAME);
    assert.equal(typeof m.default.setup, 'function');
    assert.equal(typeof m.default.server, 'function');
  });

  it('Pi and OpenCode bootstraps name a plugin directory that resolves the skill references', async () => {
    const pi = await import(join(ROOT, '.pi/extensions/storycraft.js'));
    const piText = pi.getBootstrapContent();
    const piDir = piText.match(/^StoryCraft plugin directory: (.+)$/m)?.[1];
    assert.ok(piDir, 'Pi bootstrap has no plugin directory line');
    assert.ok(existsSync(join(piDir, 'skills/using-storycraft/references/pipeline-protocol.md')), 'Pi path does not resolve');

    const oc = await import(join(ROOT, '.opencode/plugins/storycraft.js'));
    const plugin = await oc.StoryCraftPlugin({ client: null, directory: '.' });
    const out = { messages: [{ info: { role: 'user', sessionID: 's' }, parts: [{ type: 'text', text: 'hi' }] }] };
    await plugin['experimental.chat.messages.transform']({}, out);
    const ocDir = out.messages[0].parts[0].text.match(/^StoryCraft plugin directory: (.+)$/m)?.[1];
    assert.ok(ocDir, 'OpenCode bootstrap has no plugin directory line');
    assert.ok(existsSync(join(ocDir, 'skills/using-storycraft/references/pipeline-protocol.md')), 'OpenCode path does not resolve');
  });

  it('the bootstrap skill stays small because every session pays for it', () => {
    const size = readFileSync(join(ROOT, 'skills/using-storycraft/SKILL.md')).length;
    assert.ok(size < 8000, `using-storycraft/SKILL.md is ${size} bytes; move detail into references/ (budget 8000)`);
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
