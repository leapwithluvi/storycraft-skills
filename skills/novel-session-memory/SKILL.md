---
name: novel-session-memory
description: "Use when ending, pausing, or resuming a writing session, when context is running out, or when story-state.md is missing, stale, or contradicts the manuscript"
version: "1.1.0"
category: "auxiliary"
stage: 0
tags: ["novel", "fiction", "session", "memory", "state", "persistence", "context-window", "continuity", "bootstrap"]
---

# Overview & Purpose

This skill functions as the persistent neural backbone of the entire StoryCraft ecosystem. AI language models suffer from finite context windows, conversational truncation, and session resets. Without an automated, disciplined state management mechanism, long-form novel projects inevitably suffer from narrative amnesia: characters forget their recent trauma, plot threads vanish, inventory resets, and the author must spend forty minutes re-explaining the plot every time they open a new chat session.

The agent uses this skill to:
- Maintain and update the living **`story-state.md`** project file after every significant creative milestone.
- Track real-time **Narrative Coordinates** (active chapter, active scene, active POV character, cumulative word count, story timeline day).
- Maintain an active ledger of **Open Plot Threads, Unresolved Loops & Looming Stakes**.
- Record **Session Checkpoints and Tactical Lore Decisions** established during the current working session.
- Generate an authoritative **Next-Session Bootstrap Prompt** that allows any AI agent (Antigravity, Claude, Cursor, Codex) to resume drafting instantly with zero context loss.

## When to Use & Trigger Phrases

**Activate this skill when:**
- Ending a writing or planning session with the author.
- The conversation history is getting long, approaching token limits, or showing warning signs of compaction.
- Starting a brand-new chat session in an existing novel workspace.
- A major plot milestone, character death, romance development, or item loss has just occurred in the manuscript.
- The author asks: "Where were we?", "Summarize where we left off", or "Prepare the resume prompt for next time."

**Example trigger phrases:**
- "Update the story state"
- "Save session progress"
- "Where did we leave off last time?"
- "Prepare the next session bootstrap prompt"
- "Check our active plot threads and unresolved loops"
- "Checkpoint the current chapter before closing"

## Core Literary Methodology & Rules

### 1. The Zero-Latency Bootstrap Philosophy
A novel state file must not be an unstructured dumping ground of conversational transcripts. It must be a precision dashboard engineered for immediate cognitive ingestion by an LLM in under 500 tokens:
- **High Signal-to-Noise**: Only record actionable current facts, active constraints, and immediate forward momentum.
- **Self-Contained**: An agent reading `story-state.md` for the first time should be able to begin drafting the very next paragraph without asking the author "What happened previously?"

### 2. The Six-Section State Architecture (`story-state.md`)
`story-state.md` follows `templates/story-state.template.md` exactly. Never renumber, rename, or merge the sections, because every other skill's Session State Hook points at these headings.
1. **Header Block** (above the first numbered section): Title, `**Last Updated:**`, `**Target Publishing Format:**`, `**Current Active Chapter:**`, `**Current Active Scene:**`, `**POV Character (this chapter):**`, `**Word Count (approximate):**`.
2. **`## 1. Quick Narrative Summary`**: 2–3 sentences summarizing the total arc so far, plus what is at stake right now.
3. **`## 2. Active Plot Threads & Stakes`**:
   - `### Main Plot`: current status, the protagonist's immediate goal, the primary obstacle, and the stakes.
   - `### Subplots`: B-plot and C-plot threads, each marked active, dormant, or resolved.
   - `### Unresolved Questions / Open Loops`: secrets, clues, or promises that must be paid off.
   - `### Foreshadowing & Setups Planted`: Chekhov's guns with their planned payoff chapter.
4. **`## 3. Character State Snapshot`**: a table with each character's location, physical state (injuries, fatigue), emotional state, and key knowledge.
5. **`## 4. Session Checkpoint & Recent Decisions`**: a `### Session [Date]` log of plot decisions, character choices, canonized world facts, and inventory changes, plus `### Pending Decisions (for next session)`.
6. **`## 5. Next Session Bootstrap Prompt`**: a single blockquote the author can paste into a brand-new chat to resume flawlessly.
7. **`## 6. Timeline Tracker`**: a table of chapter, scene, in-story time, key event, and POV.

### 3. The Continuous Synchronization Rule
Every creative skill in the StoryCraft catalog (`novel-scene-beater`, `novel-character-architect`, `novel-pacing-doctor`, etc.) ends with a **Session State Hook**. The agent must never declare a task complete without executing the corresponding update to `story-state.md`.

## Required Project State & Inputs

**Before executing this skill, check for:**
- `story-state.template.md` from the StoryCraft plugin's `templates/` folder (if initializing for the first time).
- Existing `story-state.md` in the project root.
- Recent changes from drafted scenes or structural plans.

**If no inputs exist:** Copy `story-state.template.md` from the StoryCraft plugin's `templates/` folder to `story-state.md` in the project root, then interview the author to populate current narrative coordinates.

## Step-by-Step Execution Protocol

1. **Step 1: Ingest Current Session Deltas**
   - Identify what changed during the current conversation:
     - Did the chapter number or scene advance?
     - Did a character gain or lose a physical asset or sustain an injury?
     - Was a new secret, alliance, or betrayal canonized?
     - How many words were drafted or revised?

2. **Step 2: Read Existing `story-state.md`**
   - Open the project's `story-state.md`.
   - If its headings differ from the template (for example a file written by an older StoryCraft release, with the session checkpoint as section 3, the bootstrap prompt as section 4, and no character snapshot or timeline sections), migrate it in place before editing: move each block's content under the matching template heading, add any missing template section, and never drop content. Tell the author what moved.
   - Reconcile current facts against the previous state (retire resolved plot threads, increment word count, advance the story clock).

3. **Step 3: Update Header & Coordinate Block**
   - Update `**Last Updated:** [Current Timestamp]`.
   - Update `**Current Active Chapter:**` and `**Current Active Scene:**`.
   - Update `**POV Character:**` and `**Word Count:**`.

4. **Step 4: Prune and Update Plot Threads, Characters, and Timeline**
   - In `## 2. Active Plot Threads & Stakes`, retire resolved threads into `## 1. Quick Narrative Summary`, and make sure the Main Plot lists the immediate physical obstacle confronting the POV character right now.
   - In `## 3. Character State Snapshot`, update each affected character's location, injuries, and knowledge.
   - In `## 4. Session Checkpoint & Recent Decisions`, add a `### Session [Date]` entry with the plot decisions, canonized facts, and inventory deltas from this session.
   - In `## 6. Timeline Tracker`, add a row for each scene written.

5. **Step 5: Formulate the Next Session Bootstrap Prompt**
   - Draft the bootstrap prompt following the exact formula:
     > *"We are writing [Novel Title]. Currently working on Chapter [N], Scene [M] from the POV of [Character]. In the last scene, [Immediate Past Event/Disaster]. Right now, [Character] is [Immediate Objective / Facing Immediate Threat]. Refer to story-state.md and story-bible.md. Continue drafting from beat: [Next Action Beat]."*

6. **Step 6: Write to Disk & Present Confirmation**
   - Save `story-state.md` to the project root.
   - Present the bootstrap prompt to the author as their departure receipt.

## Quality Checklist & Verification Criteria

- [ ] Does `story-state.md` accurately reflect the latest narrative coordinates (Chapter, Scene, POV, Word Count)?
- [ ] Are all active character injuries, somatic conditions, and inventory changes recorded?
- [ ] Are resolved plot threads pruned to prevent cognitive bloat in future sessions?
- [ ] Does the Next Session Bootstrap Prompt contain all necessary context to resume drafting without asking clarifying questions?
- [ ] Is the document free of unnecessary conversational chatter and formatted in clean, parseable Markdown?
- [ ] Does `## 6. Timeline Tracker` match `## 4. Timeline & Chronology` in `story-bible.md`?

## Anti-Patterns & Prohibited AI Tropes

- **The Amnesiac Sign-Off**: Ending a writing session without updating `story-state.md`, leaving the next session completely blind to the work done.
- **The Infinite Accumulator**: Appending every single past scene description into `story-state.md` until the file becomes 50,000 words long, defeating the entire purpose of context-window optimization.
- **The Vague Bootstrap Prompt**: Generating a resume prompt like *"Let's continue writing the novel soon!"* instead of providing exact chapter, scene, POV, and immediate beat instructions.
- **Desynchronized Inventories**: Forgetting to update character assets after an item is stolen or destroyed in the scene.
- **The Hallucinated Word Count**: Leaving word counts blank or guessing wild numbers without verifying actual draft progress.

## Concrete Examples (Before vs. After Craft Application)

### Example 1: Updating Story State After a High-Stakes Vault Breach Scene

**Before (Vague, Informal, Inactionable):**
> I've saved your notes. In our session today, we wrote Chapter 7 where Kira broke into the vault. She got hurt a little bit, but she found the obsidian dagger. Next time, we can write Chapter 8 where she tries to escape. Good job writing today!

**After (Precision Structured State & Authoritative Bootstrap):**
> Updated `/story-state.md` with session deltas:
> 
> ```markdown
> # Novel Project State: The Iron Meridian
>
> **Last Updated:** 2026-11-01 16:45 UTC  
> **Target Publishing Format:** Webnovel (1,500w/ch)  
> **Current Active Chapter:** Chapter 8: The Gilded Leash  
> **Current Active Scene:** Scene 1: South Courtyard Extraction  
> **POV Character (this chapter):** Kira Vance  
> **Word Count (approximate):** 24,800 words  
>
> ## 1. Quick Narrative Summary
> Inquisitor Thorne framed Kira's guild for the southern arsenal theft. To clear her name, Kira breached the subterranean vault beneath the Glass Pavilion, expecting treasury bonds. Instead, she discovered her comatose brother in stasis and recovered the Obsidian Dagger of Voros.
>
> ## 2. Active Plot Threads & Stakes
> ### Main Plot
> - **Current Status:** Kira is on the southern glass terrace with the dagger; the alarm is silent but live.
> - **Protagonist's Immediate Goal:** Evacuate the Glass Pavilion before the perimeter cordon seals at 00:30.
> - **Primary Obstacle:** Captain Brandt's hounds, and a numb right hand.
> - **Stakes:** Immediate execution.
> ### Subplots
> - **Subplot A, Brandt:** active. He believes Kira is a loyal imperial scout; she must escape unseen or his career and life are forfeit.
> ### Unresolved Questions / Open Loops
> - [ ] Who paid the stasis fees for Kira's brother? (Signet ring with a cracked emerald.)
>
> ## 3. Character State Snapshot
> | Character | Current Location | Physical State | Emotional State | Key Knowledge |
> |-----------|-----------------|----------------|-----------------|---------------|
> | Kira Vance | Southern glass terrace | Second-degree frostbite, right thumb and palm (-2 Dexterity, right hand) | Controlled panic | Knows her brother is alive; does not know who pays for the stasis |
> | Capt. Brandt | Main gate | Unhurt | Suspicious | Knows the vault was breached; does not know by whom |
>
> ## 4. Session Checkpoint & Recent Decisions
> ### Session 2026-11-01
> - Kira handled the dagger bare-handed (frostbite); acquired *The Talon of Voros* (hidden in her left boot-heel); spent 2 smoke pellets, 1 grappling cartridge left.
> - Canonized: thermal siphoning rules of obsidian relics; stasis pods require imperial ether-batteries.
> ### Pending Decisions (for next session)
> - [ ] Does Kira tell Brandt about her brother?
>
> ## 5. Next Session Bootstrap Prompt
> > **Resume Prompt:** We are currently writing **The Iron Meridian**, Chapter 8, Scene 1. The POV character is Kira Vance, who is on the southern glass terrace in heavy rain. In the previous scene, Kira secured the Obsidian Dagger of Voros from the subterranean vault, suffered frostbite on her right hand, and triggered the silent alarm. The immediate next beat is: Kira navigating the grease-slick roof gutters toward the stable wall with a numb right hand. Refer to `story-state.md` for full continuity context and `story-bible.md` for character/world reference. Continue from Beat 1.
>
> ## 6. Timeline Tracker
> | Chapter | Scene | Timeline (In-Story) | Key Event | POV |
> |---------|-------|-------------------|-----------|-----|
> | Ch 7 | Sc 3 | Year 942, Day 4, 00:00 | Vault breach; dagger recovered | Kira Vance |
> | Ch 8 | Sc 1 | Year 942, Day 4, 00:15 | South courtyard extraction begins | Kira Vance |
> ```

## Session State Hook

When executing this skill:
1. Always write changes directly to `story-state.md` in the author's novel project root.
2. Confirm that the file has been successfully saved to disk.
3. Present the Next Session Bootstrap Prompt as the final output of the interaction.
