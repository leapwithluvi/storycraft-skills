---
name: using-storycraft
description: "Use when starting any session in a novel project, or when the user wants to write, plan, resume, or revise fiction or is unsure what to do next, before any other response"
version: "1.1.0"
category: "auxiliary"
stage: 0
tags: ["novel", "fiction", "meta", "orchestrator", "workflow", "router", "bootstrap", "session", "pipeline"]
---

# Overview & Purpose

`using-storycraft` is the conductor for the other 22 StoryCraft skills. It inspects the novel project, finds the single highest-leverage skill for the next step, and enforces the approval gates between production phases, so the agent never dives into generic prose or ungrounded plots.

Planning, audit, and roadmap artifacts go into `docs/storycraft/` with ISO date prefixes (for example `docs/storycraft/YYYY-MM-DD-pitch-brief.md`).

## When to Use & Trigger Phrases

**Activate this skill when:**
- A session starts in a novel workspace, or the author resumes after days or weeks away.
- The author asks broadly: "Where are we?", "What's next?", "Let's continue my novel."
- The author is overwhelmed and does not know which skill to call.
- The author wants the full pipeline: `/using-storycraft pipeline`.
- A new novel project needs onboarding into the StoryCraft layout.

**Example trigger phrases:** "Where are we on my novel?", "What's our next step?", "Run the storycraft pipeline", "Start today's writing session", "/using-storycraft".

## Core Literary Methodology & Rules

**The Cardinal Rule:** Never draft prose if the protagonist lacks an active Want and the scene lacks an opposing disaster. Foundations (Stages 0 to 2) come before drafting (Stage 3).

**The stages:** 0 Discovery and memory, 1 Market, character and world, 2 Plot, twists and chapter outline, 3 Drafting, 4 Dialogue and prose polish, 5 Review, 6 Continuity and canon bible. The full diagram is in [references/pipeline-protocol.md](references/pipeline-protocol.md).

<HARD-GATE>
In pipeline mode the agent may not advance to the next phase until the author has explicitly approved the current phase's artifact:
- Phase 0: pitch brief. Phase 1: market analysis and character dossiers in `story-bible.md`.
- Phase 2: plot architecture, twist matrix, and the Arc Ledger for mega-serials.
- Phase 3: chapter roadmaps. Phase 4: drafted chapter(s) in `manuscript/`.
- Phase 5: the review report and the rewrites it requires. Phase 6: updated `story-state.md` and `story-bible.md`.
Exact artifact paths per phase are in the pipeline protocol reference.
</HARD-GATE>

**Routing table (primary skill for each project condition):**

| Project condition | Skill |
| :--- | :--- |
| Raw spark or idea, needs thematic exploration | `novel-brainstorming` |
| Concept ready, needs platform and comp strategy | `novel-market-analyst` |
| Genre chosen, needs obligatory scenes and conventions | `novel-genre-specialist` |
| Premise formed, needs a high-concept logline | `novel-premise-hook` |
| Characters flat, need Lie, Wound, Want, Need | `novel-character-architect` |
| Setting empty or generic | `novel-worldbuilder` |
| Macro plot needed (3-Act, 7-Point, etc.) | `novel-plot-architect` |
| Airtight twist or fair-play red herrings needed | `novel-twist-architect` |
| Serial of 500 to 5,000+ chapters, power scaling | `novel-mega-serial-architect` |
| Macro plot locked, needs scene-by-scene roadmap | `novel-chapter-outline` |
| Roadmap approved, ready to draft chapter(s) | `novel-chapter-drafter` |
| Scene drafted, needs beat polishing | `novel-scene-beater` |
| Prose distant, filter words present ("she saw") | `novel-deep-pov` |
| Scene is a white room, visual-only description | `novel-sensory-immersion` |
| Dialogue on-the-nose, no subtext | `novel-dialogue-subtext` |
| Prose clunky, repetitive rhythm, weak verbs | `novel-prose-stylist` |
| Honest 40-vector critique needed | `novel-master-reviewer` |
| Pacing drags, Act 2 sags | `novel-pacing-doctor` |
| Plot holes, dangling Chekhov's guns | `novel-structural-editor` |
| Chapter drafted, needs continuity check | `novel-continuity-checker` |
| Lore expanding, needs a single source of truth | `novel-lore-bible` |
| Ending a session, needs a bootstrap prompt | `novel-session-memory` |

The complementary skill to pair with each route is in the pipeline protocol reference.

## Required Project State & Inputs

**Before executing this skill, check for:**
- `story-state.md` (active coordinates, POV, format, pending tasks).
- `story-bible.md` (canonical lore and character dossiers).
- `manuscript/` (drafted chapter files) and `docs/storycraft/` (planning briefs and audits).

**If no files exist:** offer to start the project with `novel-brainstorming`.

## Step-by-Step Execution Protocol

1. **Step 1: Rapid Environment Scan**
   - Read `story-state.md`: active chapter and scene, POV, word count, target platform.
   - Find the latest file in `manuscript/` (for example `chapter-04.md`).

2. **Step 2: Calculate Stage Completion**
   - Check earlier stages for unresolved gaps (missing antagonist Lie, open plot hole).

3. **Step 3: Present the Executive Status Dashboard** (four lines)
   - Novel title and current coordinates; current milestone objective; blockers or open loops; recommended next skill. A worked example is in [references/status-dashboard-example.md](references/status-dashboard-example.md).

4. **Step 4: Offer Two Action Paths**
   - **Path A (recommended):** run the next sequential skill.
   - **Path B (fast-track):** jump straight to drafting or editing if the author has momentum.

## Quality Checklist & Verification Criteria

- [ ] The current phase is identified from the files, not assumed.
- [ ] The recommendation follows the Stage 0 to 6 hierarchy and names one skill.
- [ ] Pipeline mode stops at every `<HARD-GATE>` for approval.
- [ ] Generated planning and audit documents carry ISO date stamps in `docs/storycraft/`.
- [ ] Execution moves into the chosen skill as soon as the author confirms.

## Anti-Patterns & Prohibited AI Tropes

- **The "Just Start Writing" Trap**: drafting Chapter 1 before the protagonist's flaw and the core dramatic question exist.
- **The Overwhelming Menu**: listing all 23 skills instead of diagnosing and recommending one action.
- **Skipping the Hard Gates**: generating many chapters without stopping for author review.
- **The Amnesiac Reboot**: asking "What is your novel about?" when `story-bible.md` already has the answer.

## Concrete Examples (Before vs. After Craft Application)

**Before:** asked "What should we do?", the agent answers "We could write a chapter, brainstorm characters, or edit. What sounds fun?"

**After:** the agent reads the files and answers with a dashboard: "Chapter 4, Scene 2, POV Kira Vance, about 11,200 words. Scene 2 is outlined but not drafted, and Kira's dislocated shoulder needs sensory grounding. Recommended: `novel-chapter-drafter` for Scene 2, or `novel-master-reviewer` on Chapters 1 to 3 first. Which?" The full dashboard is in [references/status-dashboard-example.md](references/status-dashboard-example.md).

## Session State Hook

When completing project orchestration:
1. Save newly determined project goals into `story-state.md` under `## 2. Active Plot Threads & Stakes`.
2. Hand execution to the chosen skill.
