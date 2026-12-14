# Installing StoryCraft for OpenCode

## Prerequisites

- [OpenCode.ai](https://opencode.ai) installed

## Installation

OpenCode V2 requires version 2.0.4 or later.

### OpenCode V1

Add the plugin to your `opencode.json`:

```json
{
  "plugin": ["storycraft@git+https://github.com/leapwithluvi/storycraft-skills.git"]
}
```

### OpenCode V2 (2.0.4 or later)

```json
{
  "plugins": ["storycraft@git+https://github.com/leapwithluvi/storycraft-skills.git"]
}
```

For a local V2 installation, configure the repository directory containing
`index.js` (an absolute path; `~` is not expanded). OpenCode 2.0.4 and 2.0.7
reject a path that points directly at a JavaScript file.

Restart OpenCode. The plugin installs through OpenCode's plugin manager and
registers all 23 StoryCraft skills, then injects the `using-storycraft`
bootstrap into the first message of each top-level session.

Verify by asking: "What novel skills are available?"

OpenCode uses its own plugin install. If you also use Claude Code, Codex, or
another harness, install StoryCraft separately for each one.

## Usage

Use OpenCode's native `skill` tool:

```
use skill tool to list skills
use skill tool to load novel-brainstorming
```

Or just say what you want: "I want to write a novel" or "Resume my novel
project" triggers `using-storycraft`.

## Updating

OpenCode installs StoryCraft through a git-backed package spec. Some OpenCode
and Bun versions pin that resolved git dependency in a lockfile or cache, so a
restart may not pick up the newest commit. If updates do not appear, clear
OpenCode's package cache or reinstall the plugin.

To pin a specific version, add a tag or commit to the spec (same form for the
V1 `plugin` key and the V2 `plugins` key):

```json
{
  "plugin": ["storycraft@git+https://github.com/leapwithluvi/storycraft-skills.git#vX.Y.Z"]
}
```

## Troubleshooting

### Plugin not loading

1. Check logs. V1: `opencode run --print-logs "hello" 2>&1 | grep -i storycraft`.
   V2 loads plugins in the background server, so add `--standalone`:
   `opencode run --standalone --print-logs "hello" 2>&1 | grep -i storycraft`.
2. Verify the plugin line in your `opencode.json`.
3. Make sure you are running a recent version of OpenCode.

### Skills not found

Use OpenCode's `skill` tool to list what is loaded. If StoryCraft skills are
missing, confirm the plugin line above and restart OpenCode.
