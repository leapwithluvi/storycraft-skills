# Pipeline Protocol: Stages, Gates, and the Full Routing Matrix

Reference for `using-storycraft`. Read this when running the full pipeline (`/using-storycraft pipeline`), when a request spans several stages, or when you need the complementary skill to pair with a primary route.

## 1. The Production Hierarchy of Needs (The 23-Skill Lifecycle)
Writing a novel is a sequential assembly process. Attempting downstream stages without upstream foundations produces structural collapse:
```
Stage 0: Creative Discovery & Meta-Orchestration
  (using-storycraft, novel-brainstorming, novel-session-memory)
    ↓
Stage 1: Market Positioning, Character Psychology & World Ecology
  (novel-market-analyst, novel-genre-specialist, novel-premise-hook, 
   novel-character-architect, novel-worldbuilder)
    ↓
Stage 2: Macro Plot Architecture & Long-Horizon Mega-Serials
  (novel-plot-architect, novel-twist-architect, novel-mega-serial-architect, 
   novel-chapter-outline)
    ↓
Stage 3: Scene Craft & Autonomous Deep POV Drafting
  (novel-chapter-drafter, novel-scene-beater, novel-deep-pov, 
   novel-sensory-immersion)
    ↓
Stage 4: Dialogue Subtext & Prose Musicality
  (novel-dialogue-subtext, novel-prose-stylist)
    ↓
Stage 5: Master Developmental Review Across 40 Aspects
  (novel-master-reviewer, novel-pacing-doctor, novel-structural-editor)
    ↓
Stage 6: Forensic Continuity & Canon Bible Management
  (novel-continuity-checker, novel-lore-bible)
```

- *The Cardinal Rule*: Never draft prose (Stage 3) if the character lacks an active Want and the scene lacks an opposing disaster (Stage 1 & 2).

## 2. The Master Pipeline Protocol with `<HARD-GATE>` Approvals

When the author invokes the full pipeline (`/using-storycraft pipeline`), the agent guides the author sequentially through each phase. **Under no circumstances may the agent leap across phases without explicit human approval:**

<HARD-GATE>
Before advancing to any downstream phase, the author must explicitly review and approve the artifact produced by the current phase:
- **Phase 0 Gate**: Author approves `docs/storycraft/YYYY-MM-DD-pitch-brief.md`.
- **Phase 1 Gate**: Author approves `docs/storycraft/YYYY-MM-DD-market-analysis.md` and character dossiers in `story-bible.md`.
- **Phase 2 Gate**: Author approves `docs/storycraft/YYYY-MM-DD-plot-architecture.md` and `twist-matrix.md` (and Arc Ledger for mega-serials).
- **Phase 3 Gate**: Author approves granular chapter beats in `docs/storycraft/YYYY-MM-DD-chapter-roadmaps.md`.
- **Phase 4 Gate**: Author approves drafted chapter(s) in `manuscript/chapter-[N].md`.
- **Phase 5 Gate**: Author reviews `docs/storycraft/audits/YYYY-MM-DD-review-40-aspects-ch[N].md` and approves required rewrites.
- **Phase 6 Gate**: Author approves updated `story-state.md` and canon entries in `story-bible.md`.
</HARD-GATE>

## 3. Skill Routing Matrix (All 23 Skills, with Complementary Skill)

| Project Condition | Primary Skill to Route | Complementary Skill |
| :--- | :--- | :--- |
| Raw spark or idea, need thematic exploration | `novel-brainstorming` | `novel-premise-hook` |
| Concept ready, need target platform & comp strategy | `novel-market-analyst` | `novel-genre-specialist` |
| Genre chosen, need obligatory scenes & conventions | `novel-genre-specialist` | `novel-premise-hook` |
| Premise formulated, need high-concept logline | `novel-premise-hook` | `novel-character-architect` |
| Characters feel flat, need psychological Lie & Wound | `novel-character-architect` | `novel-worldbuilder` |
| Setting empty or generic, need sensory ecology | `novel-worldbuilder` | `novel-lore-bible` |
| Macro plot needed, 3-Act or 7-Point architecture | `novel-plot-architect` | `novel-twist-architect` |
| Need airtight plot twist or fair-play red herrings | `novel-twist-architect` | `novel-structural-editor` |
| Long-horizon serial (500–5,000+ chapters), power scaling | `novel-mega-serial-architect` | `novel-plot-architect` |
| Macro plot locked, need granular scene-by-scene roadmap | `novel-chapter-outline` | `novel-scene-beater` |
| Roadmap approved, ready to draft full chapter(s) | `novel-chapter-drafter` | `novel-scene-beater` |
| Scene drafted, need In-Late/Out-Early beat polishing | `novel-scene-beater` | `novel-deep-pov` |
| Prose feels distant, filter words present (*"she saw"*) | `novel-deep-pov` | `novel-sensory-immersion` |
| Scene feels like a white room, visual-only description | `novel-sensory-immersion` | `novel-prose-stylist` |
| Dialogue on-the-nose, lacks subtext and power dynamics | `novel-dialogue-subtext` | `novel-prose-stylist` |
| Prose clunky, repetitive sentence lengths, weak verbs | `novel-prose-stylist` | `novel-deep-pov` |
| Need honest, 40-vector critique against 15 comps | `novel-master-reviewer` | `novel-structural-editor` |
| Pacing drags in Act 2, tension sagging | `novel-pacing-doctor` | `novel-structural-editor` |
| Plot holes detected, Chekhov guns dangling | `novel-structural-editor` | `novel-twist-architect` |
| Chapter drafted, need forensic continuity check | `novel-continuity-checker` | `novel-lore-bible` |
| World lore expanding, need Single Source of Truth | `novel-lore-bible` | `novel-session-memory` |
| Ending writing session, need zero-latency bootstrap | `novel-session-memory` | `using-storycraft` |
