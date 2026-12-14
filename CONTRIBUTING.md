# Contributing to StoryCraft Skills

Thank you for your interest in contributing to **StoryCraft Skills**! Our mission is to build the world's most disciplined, craft-accurate, and multiplatform AI skill library for novelists and story architects.

Whether you are fixing a typo, refining an existing literary methodology, or authoring a brand new Genre Expansion Pack, this guide covers everything you need to know.

---

## Code of Conduct

We are committed to providing a welcoming, constructive, and inclusive community for writers, narrative designers, and developers of all backgrounds. Please treat fellow contributors with kindness, empathy, and respect.

---

## Development Setup

StoryCraft Skills has **zero external runtime dependencies**. You only need [Node.js](https://nodejs.org/) (v18.0.0 or higher) and Git installed.

1. **Clone the repository:**
 ```bash
 git clone https://github.com/leapwithluvi/storycraft-skills.git
 cd storycraft-skills
 ```
2. **Verify installation & validation:**
 ```bash
 npm run validate
 ```
3. **Run the test suite:**
 ```bash
 npm test
 ```

---

## Anatomical Standards for `SKILL.md`

Every skill in StoryCraft resides in its own dedicated directory:
```
skills/
└── novel-<skill-name>/
 └── SKILL.md
```

### 1. YAML Frontmatter Requirements
The YAML header at the top of `SKILL.md` must adhere to this exact schema:

```yaml
---
name: novel-<skill-slug>
description: "Use when <the situations, symptoms, or phrases that signal this skill applies>"
version: "<plugin version, set by npm run bump-version>"
category: "ideation | plotting | drafting | style | revision | continuity | auxiliary"
stage: 0 | 1 | 2 | 3 | 4 | 5 | 6
tags: ["novel", "fiction", "<craft-tag>", "<optional-tags>"]
---
```

- `name` MUST start with `novel-` (the `using-storycraft` orchestrator is the only exception).
- `description` says only **when** to use the skill: start with "Use when", name the symptoms and keywords an author would actually type, keep it on one line in double quotes (single quotes inside), and stay under 300 characters. Never summarize the skill's workflow: an agent that reads a workflow summary follows it instead of reading the skill, and on harnesses without a hook the description is the only trigger.
- After changing a description, run `npm run sync-descriptions` so `CLAUDE.md` and `AGENTS.md` stay identical to it. A test fails if they drift.
- `version` always equals the plugin version in `package.json`. Skills are not versioned independently: do not edit it by hand, run `npm run bump-version -- <version>` and it updates every skill together with the manifests. A new skill starts at the current plugin version.
- `stage` must be an integer between `0` and `6`.
- `category` must match one of the 7 official categories.

### 2. Mandatory Content Sections
To ensure consistency and high-level reasoning across all LLMs, every `SKILL.md` **must** include the following 9 sections in order:

1. `# Overview & Purpose`
2. `## When to Use & Trigger Phrases`
3. `## Core Literary Methodology & Rules`
4. `## Required Project State & Inputs`
5. `## Step-by-Step Execution Protocol`
6. `## Quality Checklist & Verification Criteria`
7. `## Anti-Patterns & Prohibited AI Tropes`
8. `## Concrete Examples (Before vs. After Craft Application)`
9. `## Session State Hook`

---

## Creating a New Skill

Create a new directory under `skills/` and populate `SKILL.md`:

```bash
# Example: Creating a romance tropes skill
mkdir -p skills/novel-romance-rivalry
```

Create `skills/novel-romance-rivalry/SKILL.md` populated with all 9 required sections described below.

### Guidelines for Writing High-Quality Skills:
- **Literary Rigor**: Ground instructions in established narrative craft (e.g., K.M. Weiland, Robert McKee, John Gardner, Donald Maass, Jim Butcher, Brandon Sanderson).
- **Proactive & Actionable**: Tell the agent *exactly* what actions to take, what questions to ask, and what pitfalls to avoid.
- **Rich Before/After Examples**: Include at least two detailed before-and-after transformations comparing generic, flat writing with craft-polished prose.
- **Link every reference file**: put heavy material in `skills/<name>/references/` and link each file from `SKILL.md` at the step that needs it, as `[references/x.md](references/x.md)`. A reference file that `SKILL.md` never names is never read, and a test fails on it.
- **Match the templates exactly**: when a skill tells the agent to update `story-state.md` or `story-bible.md`, use the exact headings from `templates/`. A test checks every backticked `## ...` heading against the templates.
- **Keep skills under 20,000 bytes**: Claude Code truncates larger skills after compaction. The `using-storycraft` bootstrap is injected into every session, so it has a tighter 8,000-byte budget.
- **Prohibit AI Tropes**: Explicitly ban lazy AI tendencies (filter words, smiling nodders, talking heads, unmotivated soap opera confessions).

---

## Genre Expansion Roadmap

We actively welcome Pull Requests introducing specialized **Genre Expansion Packs**:

- **Fantasy & World**: `novel-magic-costs`, `novel-faction-politics`, `novel-mythology-weaver`
- **Sci-Fi & Cyberpunk**: `novel-hard-scifi-physics`, `novel-cybernetic-body-horror`, `novel-space-naval-tactics`
- **Thriller & Mystery**: `novel-whodunit-clue-matrix`, `novel-red-herring-architect`, `novel-procedural-interrogation`
- **Romance & Drama**: `novel-enemies-to-lovers-beats`, `novel-emotional-intimacy-pacing`, `novel-slow-burn-tension`
- **Horror & Gothic**: `novel-dread-escalator`, `novel-uncanny-valley-atmosphere`, `novel-cosmic-insignificance`

---

## Testing & Validation

Before submitting a Pull Request, run the automated validator:

```bash
npm test
```

The test runner will verify:
- Valid YAML frontmatter and required metadata fields.
- Presence of all 9 mandatory sections.
- Body length adequacy (minimum 80 lines of substantive craft instructions).
- No placeholder or unfinished TODO tokens.
- Every plugin manifest (Claude, Cursor, Codex, Devin, Kimi, Antigravity, Muse, Hermes, Gemini, and the marketplace files) agrees on version and plugin name, and every path they reference exists.
- Muse's explicit skill list matches the `skills/` directories.
- The SessionStart hook (`hooks/session-start`) always injects (full skill in a novel project, short pointer elsewhere) and emits valid JSON per harness (`tests/test-session-hook.sh`).

## Releasing

All version numbers live in the manifests listed in `.version-bump.json`. Never edit them by hand:

```bash
npm run check-version          # show every version and detect drift
npm run bump-version -- 1.1.0  # bump every manifest, then audit for missed files
```

If you add a new harness manifest, add it to `.version-bump.json`; the manifest test fails until you do. Skill frontmatter versions are covered by the `skills/*/SKILL.md` entry.

---

## Pull Request Submission Checklist

- [ ] My skill directory follows the `skills/novel-<slug>/SKILL.md` naming convention.
- [ ] Frontmatter contains valid `name`, `description`, `version`, `category`, `stage`, and `tags`.
- [ ] All 9 mandatory sections are present and fully fleshed out with deep literary craft.
- [ ] At least two concrete before-and-after craft examples are provided.
- [ ] `npm test` passes with zero errors.
- [ ] No extraneous dependencies or temporary build artifacts are included.
- [ ] Commit messages follow the Conventional Commits specification (e.g., `feat(skills): add novel-romance-rivalry skill`).

Thank you for helping writers craft unforgettable novels.
