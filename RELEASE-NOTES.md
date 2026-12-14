# Release Notes

## Release v1.1.0 (2026-12-14)

Multi-harness hardening: every harness manifest now follows the schema used by the reference multi-harness plugin obra/superpowers, the plugin can be installed from this repository on more harnesses, and `using-storycraft` activates deterministically where the harness allows it.

### Highlights

- **Deterministic activation via SessionStart hook (Claude Code, Cursor, Muse; Copilot CLI shares the Claude Code hook path).** `hooks/session-start` injects the `using-storycraft` skill together with your current `story-state.md` when the working folder is a novel project (`story-state.md`, `story-bible.md`, or `manuscript/` present). In any other folder it injects only a short pointer, so coding sessions are not cluttered. Claude Code and Muse use the nested `hookSpecificOutput` form, Cursor uses `additional_context`, and other hosts get the generic `additionalContext` form.
- **Runtime plugins** that inject the same bootstrap on harnesses without a shell hook: OpenCode (V1 and V2, `.opencode/plugins/storycraft.js`), Pi (`.pi/extensions/storycraft.js`), and Hermes (`.hermes-plugin/__init__.py`). Kimi loads `using-storycraft` through `sessionStart.skill`.
- **Marketplace manifests** for Claude Code (`.claude-plugin/marketplace.json`), Muse (`.muse-plugin/marketplace.json`), and Codex (`.agents/plugins/marketplace.json`). This repository can now be registered directly as a marketplace.
- **Version tooling that cannot drift.** `scripts/bump-version.mjs` (`--check`, `--audit`, bump) updates the 12 manifest version fields and the frontmatter `version` of all 23 skills, and a test fails if any of them disagrees or a manifest is missing from `.version-bump.json`. Skills used to sit at `1.0.0` forever; they now follow the plugin version.
- **New tests:** manifest consistency and path resolution, skill description format, heading and reference-link integrity, per-harness guardrails, a 20,000-byte ceiling per `SKILL.md` (Claude Code truncates larger skills after compaction), no development files inside `skills/`, and a behavioural test of the session hook (all tiers, every harness output shape, empty `PATH`, and plugin-root working directories).

### Skills

- **Descriptions are now triggers only.** Every `description` starts with "Use when", names the symptoms and keywords authors actually type, and no longer summarizes the workflow (average 149 characters, down from 226). Agents that read a workflow summary tend to follow it instead of the skill. `CLAUDE.md` and `AGENTS.md` are generated from the frontmatter (`npm run sync-descriptions`) and a test fails if they drift.
- **Fixed wrong section references in 14 skills.** Skills told the agent to update `## 3. Session Checkpoint & Recent Decisions` (the template section is `## 4.`), `## 4. Next Session Bootstrap Prompt` (`## 5.`), and several `story-bible.md` headings that do not exist (`Character Profiles & Ensembles`, `Worldbuilding & Setting Rules`, `Motifs, Themes & Symbolic Echoes`). Header fields were written as headings, and two skills told the agent to edit the plugin's template files instead of the project's `story-bible.md`. A test now checks every referenced heading against `templates/`.
- **`novel-session-memory` and `novel-lore-bible` now match the templates heading for heading.** Their "Four Pillar" and "eight domains" layouts, and the examples, were structurally different from `templates/story-state.template.md` and `templates/story-bible.template.md`.
- **9 reference files (about 47 KB) were never linked from any `SKILL.md`** and so were never read. Each is now linked at the point of use, and a test keeps it that way.
- **`using-storycraft` shrank from 11.7 KB to 7.3 KB.** It is injected into every novel session, so the stage diagram, the full routing matrix with complementary skills, the per-phase gate artifacts, and the worked dashboard example moved to `skills/using-storycraft/references/`. The HARD-GATE block and the routing table stay inline. The injected copy now states the plugin directory so `references/` links and templates resolve from the novel project (hook, Pi, OpenCode, Hermes).
- **Removed the `storycraft init` command from the docs.** It never existed as code. `docs/QUICKSTART.md` now shows the real copy commands, and the skills create `story-state.md` and `story-bible.md` from the templates.
- The Magic / Technology subsection of `templates/story-bible.template.md` is now titled `### Magic / Technology System` (the "(if applicable)" moved into a comment) so skills can reference it exactly.

### Security

- **`SECURITY.md` matches reality.** It said only one file is executable and that every script is Node.js. It now documents the session hook and runtime plugins (read-only, no network, no commands beyond `sed`/`awk`/`tr`), the four executable files, and the GitHub links in the Codex manifest. A test fails if an executable file is added without being listed.

### Migration notes

- **Existing `story-state.md` and `story-bible.md` files** written under the old skill layouts are migrated in place the first time `novel-session-memory` or `novel-lore-bible` touches them: content moves under the matching template heading and nothing is dropped.
- **The plugin and package are renamed from `storycraft-skills` to `storycraft`**, matching the install commands in the README. Reinstall under the new name. The GitHub repository name is unchanged.
- **Claude Code and Copilot:** the marketplace is now this repository. Run `/plugin marketplace add leapwithluvi/storycraft-skills`, then `/plugin install storycraft@storycraft-marketplace`.
- **Hermes** now uses `.hermes-plugin/plugin.yaml` plus `__init__.py` instead of `plugin.json`.
- **`scripts/bump-version.sh` is replaced** by `scripts/bump-version.mjs` (Node, no `jq` or `yq`). Use `npm run bump-version -- <version>` and `npm run check-version`.
- **OpenCode** install instructions changed. See `.opencode/INSTALL.md`.
- **Gemini** now declares `contextFileName: "GEMINI.md"` instead of `entrypoint`.

### Known limits

- Codex has no session-start event, and Devin and Antigravity are left on description-based triggering: Devin surfaces skill descriptions natively, and an Antigravity hook needs a root `hooks.json` shared by every harness that reads the repository root. `tests/manifests.test.mjs` guards both decisions. Codex's empty `hooks` object is deliberate.
- On Cursor and Muse the hook may start from the plugin directory instead of your workspace. In that case it injects the short pointer, and `using-storycraft` reads `story-state.md` itself.
- The OpenCode, Pi, Hermes, and hook runtimes, and all manifest schemas, are tested with stubs and scripts, not against the live hosts.

### Credits

Parts of the multi-harness layer are adapted from [obra/superpowers](https://github.com/obra/superpowers) (MIT). See `THIRD_PARTY_NOTICES.md`.

## Release v1.0.0 (2026-11-01)

Initial release of StoryCraft Skills: a complete fiction writing methodology and agentic skill system for novel architects, fiction authors, and writing agents.

### Highlights

- **23 Specialized Fiction Skills**: Complete literary pipeline spanning Stage 0 (Meta & Ideation) through Stage 6 (Continuity & Story Bible).
- **Zero-Latency State Persistence**: Solves LLM context-window truncation and memory loss via `story-state.md` checkpoints and the Next Session Bootstrap Prompt.
- **Autonomous Chapter Drafter**: Single and multi-chapter batch drafting engine (`novel-chapter-drafter`) that ingests project state and prior chapter files.
- **Zero-Dependency Validation Suite**: `scripts/validate-skills.mjs` and native Node.js tests verify all skills against strict literary craft standards with zero third-party dependencies.
- **Multi-Harness Plugin Architecture**: Native manifests and configurations for Antigravity, Cursor, Claude Code, OpenAI Codex, Devin, Factory Droid, Gemini CLI, Grok, Kimi Code, OpenCode, Pi, Qwen Code, Hermes Agent, and Muse.

### Skills Included in v1.0.0

#### Stage 0: Meta & Creative Discovery
- `using-storycraft`: Diagnostic project auditor and autonomous skill router.
- `novel-brainstorming`: Socratic creative interview, theme discovery, and comp title alignment.
- `novel-session-memory`: Real-time session checkpointing and bootstrap prompt generation.

#### Stage 1: Ideation & World Architecture
- `novel-premise-hook`: 4-Element Logline, Core Dramatic Question, and What-If escalation.
- `novel-character-architect`: Psychological Lie, Origin Wound (Ghost), Want vs. Need, and ensemble foils.
- `novel-worldbuilder`: Sanderson's Laws of Magic, Iceberg Principle, and sensory ecology.
- `novel-genre-specialist`: Obligatory scene enforcement, trope subversion, and publishing format adaptation.
- `novel-market-analyst`: Physical print vs. digital serial platforms, audience demographics, tag algorithms, and monetization models.

#### Stage 2: Plotting & Narrative Architecture
- `novel-plot-architect`: Three-Act Nine-Block, Dan Wells 7-Point, Midpoint Reversals, and Kishotenketsu.
- `novel-twist-architect`: Fair-Play Clue Protocol, three-dimensional red herrings, and Recontextualization twists.
- `novel-chapter-outline`: Chapter roadmaps with McKee Value Shifts (+/-), Swain's Scene/Sequel, and multi-POV scheduling.

#### Stage 3: Scene & Chapter Drafting
- `novel-chapter-drafter`: Full chapter and batch execution engine reading state and preceding manuscript files.
- `novel-scene-beater`: In Late / Out Early cutting, micro-tension injection, and "Yes, but / No, and" outcomes.
- `novel-sensory-immersion`: 5+1 sensory architecture (sound, smell, touch, temperature, somatics) and defamiliarization.
- `novel-deep-pov`: Sensory filter word eradication, Gardner Level 5 psychic distance, and neurobiological reaction sequences.

#### Stage 4: Dialogue & Voice Styling
- `novel-dialogue-subtext`: Text vs. Subtext, conversational power dynamics, distinct idiolects, and prop stage business.
- `novel-prose-stylist`: Gary Provost sentence cadence, active verb vigor, precision nouns, and cliché elimination.

#### Stage 5: Revision & Developmental Editing
- `novel-pacing-doctor`: Tension curve analysis, Act 2 middle repair, time dilation/compression, and ticking clocks.
- `novel-structural-editor`: Setup-and-Payoff matrix auditing, Chekhov's Gun tracking, and Idiot Plot prevention.
- `novel-master-reviewer`: Quad-persona brutally honest developmental audit across 40 craft and commercial vectors, benchmarked against 10-15 industry-leading titles per chapter, arc, or volume.

#### Stage 6: Continuity & Story Bible
- `novel-lore-bible`: Single Source of Truth `story-bible.md` management and relational taxonomies.
- `novel-continuity-checker`: 5-vector forensic audits (biometrics, wound decay, inventory custody, spatial travel).
- `novel-mega-serial-architect`: Hierarchical recursive ledger system and anti-hallucination sentinels for ultra-long serial fiction (500-5,000+ chapters).
