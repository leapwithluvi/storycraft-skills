#!/usr/bin/env bash
# Behavioral test for hooks/session-start.
# The hook must always inject something (so routing is deterministic): the full skill plus
# state in a novel project, the full skill when only story-bible.md/manuscript/ exist, and a
# short pointer elsewhere. It must emit valid JSON per harness and survive awkward characters.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HOOK="$ROOT/hooks/session-start"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
fail() { echo "FAIL: $1" >&2; exit 1; }

[ -x "$HOOK" ] || fail "hooks/session-start is not executable"
[ -x "$ROOT/hooks/run-hook.cmd" ] || fail "hooks/run-hook.cmd is not executable"

# 1. Not a novel project: only a short pointer, never the full skill.
mkdir "$TMP/empty"
CLAUDE_PLUGIN_ROOT=x CLAUDE_PROJECT_DIR="$TMP/empty" "$HOOK" > "$TMP/empty.json"
node -e '
  const c = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).hookSpecificOutput.additionalContext;
  if (!c.includes("invoke the using-storycraft skill first")) { console.error("pointer missing"); process.exit(1); }
  if (c.length > 600) { console.error("pointer too long: " + c.length); process.exit(1); }
' "$TMP/empty.json" || fail "short pointer outside a novel project"

# 1b. Novel markers without story-state.md: full skill, no state section.
mkdir -p "$TMP/bible/manuscript"
CLAUDE_PLUGIN_ROOT=x CLAUDE_PROJECT_DIR="$TMP/bible" "$HOOK" > "$TMP/bible.json"
node -e '
  const c = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).hookSpecificOutput.additionalContext;
  if (!c.includes("no story-state.md yet") || !c.includes("<HARD-GATE>") || c.includes("## Current story-state.md")) process.exit(1);
' "$TMP/bible.json" || fail "manuscript/ folder should load the full skill without state"

# 2. Novel project with awkward characters (quotes, backslash, tab, CRLF, unicode).
mkdir "$TMP/novel"
printf '# State "quoted"\n\tTabbed back\\slash\r\nUnicode — dash\n' > "$TMP/novel/story-state.md"
for i in $(seq 1 200); do echo "line $i" >> "$TMP/novel/story-state.md"; done

check() { # $1=label $2=json-file $3=expression selecting the context string
  node -e '
    const j = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    const c = eval(process.argv[2]);
    if (typeof c !== "string") { console.error("context missing"); process.exit(1); }
    const need = ["<EXTREMELY_IMPORTANT>", "State \"quoted\"", "back\\slash", "Unicode — dash", "using-storycraft", "truncated at 150"];
    for (const n of need) if (!c.includes(n)) { console.error("missing: " + n); process.exit(1); }
    if (/^name: using-storycraft/m.test(c)) { console.error("frontmatter leaked"); process.exit(1); }
    if (c.includes("line 200")) { console.error("state was not truncated"); process.exit(1); }
  ' "$2" "$3" || fail "$1"
}

CLAUDE_PLUGIN_ROOT=x CLAUDE_PROJECT_DIR="$TMP/novel" "$HOOK" > "$TMP/claude.json"
check "claude shape" "$TMP/claude.json" 'j.hookSpecificOutput.additionalContext'

CURSOR_PLUGIN_ROOT=x CLAUDE_PROJECT_DIR="$TMP/novel" "$HOOK" > "$TMP/cursor.json"
check "cursor shape" "$TMP/cursor.json" 'j.additional_context'

CLAUDE_PLUGIN_ROOT=x COPILOT_CLI=1 CLAUDE_PROJECT_DIR="$TMP/novel" "$HOOK" > "$TMP/generic.json"
check "generic shape" "$TMP/generic.json" 'j.additionalContext'

# 3. Falls back to the current directory when no project dir variable is set.
(cd "$TMP/novel" && "$ROOT/hooks/run-hook.cmd" session-start > "$TMP/pwd.json")
check "pwd fallback via run-hook.cmd" "$TMP/pwd.json" 'j.additionalContext'

# 4. Muse: nested hookSpecificOutput even when CLAUDE_PLUGIN_ROOT is also set.
MUSE_PLUGIN_ROOT=x CLAUDE_PLUGIN_ROOT=x CLAUDE_PROJECT_DIR="$TMP/novel" "$HOOK" > "$TMP/muse.json"
check "muse shape" "$TMP/muse.json" 'j.hookSpecificOutput.additionalContext'

# 5. Empty PATH (SessionStart can run with a broken PATH): hook must still work.
/usr/bin/env -i PATH= CLAUDE_PLUGIN_ROOT=x CLAUDE_PROJECT_DIR="$TMP/novel" /bin/sh "$HOOK" > "$TMP/nopath.json" \
  || fail "hook failed with an empty PATH"
check "empty PATH" "$TMP/nopath.json" 'j.hookSpecificOutput.additionalContext'

# 6. Harnesses that start hooks from the plugin root (no workspace signal): a
# story-state.md that happens to sit in the plugin dir must NOT be treated as the
# user's project; the hook falls back to the short pointer.
mkdir -p "$TMP/plugin/skills"
cp -r "$ROOT/hooks" "$TMP/plugin/hooks"
cp -r "$ROOT/skills/using-storycraft" "$TMP/plugin/skills/using-storycraft"
echo "# plugin-dir state" > "$TMP/plugin/story-state.md"
(cd "$TMP/plugin" && env -u CLAUDE_PROJECT_DIR CURSOR_PLUGIN_ROOT=x "$TMP/plugin/hooks/run-hook.cmd" session-start > "$TMP/plugin-root.json")
node -e '
  const c = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).additional_context;
  if (!c.includes("invoke the using-storycraft skill first") || c.length > 600 || c.includes("plugin-dir state")) process.exit(1);
' "$TMP/plugin-root.json" || fail "plugin-root cwd must yield the pointer tier, not the plugin dir's state"

# 7. The injected copy must say where the plugin lives, and that path must resolve to the
# skill's references/ files (the model's working directory is the novel project).
CLAUDE_PLUGIN_ROOT=x CLAUDE_PROJECT_DIR="$TMP/novel" "$HOOK" > "$TMP/dir.json"
plugin_dir=$(node -e '
  const c = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).hookSpecificOutput.additionalContext;
  const m = c.match(/^StoryCraft plugin directory: (.+)$/m);
  if (!m) process.exit(1);
  process.stdout.write(m[1]);
' "$TMP/dir.json") || fail "injected context has no plugin directory line"
[ -f "$plugin_dir/skills/using-storycraft/references/pipeline-protocol.md" ] \
  || fail "plugin directory '$plugin_dir' does not resolve the skill's references/ files"
[ -f "$plugin_dir/templates/story-state.template.md" ] || fail "plugin directory does not resolve templates/"

# 8. Hermes bootstrap names a skills directory that exists (stubbed host, no Hermes needed).
if command -v python3 >/dev/null 2>&1; then
  (cd "$ROOT" && python3 - <<'PY'
import importlib.util, os, sys
spec = importlib.util.spec_from_file_location("storycraft_hermes", ".hermes-plugin/__init__.py")
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
skills_dir = m._skills_dir()
text = m._build_bootstrap(skills_dir)
assert os.path.isdir(skills_dir), skills_dir
assert os.path.isfile(os.path.join(skills_dir, "using-storycraft", "references", "pipeline-protocol.md"))
assert "StoryCraft plugin directory: " + os.path.dirname(skills_dir) in text
PY
  ) || fail "Hermes bootstrap does not resolve skill references"
fi

echo "PASS: session-start hook (all checks)"
