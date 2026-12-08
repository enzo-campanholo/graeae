# 01: Persona 4 Golden visual references, Design Bible, and prototype

**What to build:** Establish the single source of truth for graeae's fresh Persona 4 Golden visual direction before any app code is touched. Research and gather authentic Persona 4 Golden UI references (pause/main menu, system/config menu, party/status/battle HUD, dialogue/choice boxes, Midnight Channel / television static / SMPTE color bars / loading screens, and menu icons/cursors) into a gitignored local reference folder so copyrighted game images are never committed. Distill those references into a written Persona 4 Design Bible and a standalone interactive HTML/CSS visual prototype covering key graeae surfaces (room bar + stage, owner pause menu, "You" config screen, and a confirm dialogue box), disregarding the older Midnight Broadcast sketch.

Spec: [Solution](../spec.md#solution), [Fresh Persona 4 Golden visual direction](../spec.md#fresh-persona-4-golden-visual-direction-phase-0-before-coding), [Dual-model visual judge gate](../spec.md#visual-performance-dual-judge-visual-gate-and-human-in-the-loop-harnesses-non-test-checks).

Blocked by: None (can start immediately)

Status: resolved

- [x] A gitignored local reference folder holds real Persona 4 Golden UI screenshots covering pause menu, config/system menu, party HUD/bars, dialogue/choice boxes, Midnight Channel/TV static/color bars/loading, and icons/cursors, with git status confirming none of those images are tracked
- [x] A written Persona 4 Design Bible ([`design-bible/`](../design-bible/README.md)) documents exact color tokens, SMPTE color-bar values, the 8-color Investigation Team member accent palette, open-licensed (SIL OFL) font pairings, skew/clip-path/shadow geometry recipes, CRT transition timings, surface-by-surface mappings for every graeae surface, and briefs for all 30 custom Persona 4 icons
- [x] No commercial Fontworks fonts, ripped sprites, character portraits, or official game logos are bundled or specified for shipping
- [x] A standalone HTML/CSS prototype renders key graeae surfaces (room with bar & stage, Owner pause-menu overlay, "You" config overlay, and confirm dialogue) in authentic Persona 4 Golden style at both 1920x953 and 1366x768
- [x] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of the prototype alongside the P4G reference screenshots and Design Bible and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`)
- [x] Owner reviews and approves the prototype direction before downstream visual implementation begins

## Comments

### Visual gate: deadlocked after 4 fix rounds (owner breaks the tie)

| Round | GPT-6.2 Sol (authenticity / craft) | Opus 5.5 (authenticity / craft) |
|---|---|---|
| 1 | 8.2 / 8.0 | 7 / 7 |
| 2 | 8.8 / 8.5 | 8 / 8 |
| 3 | 9.2 / 8.9 | 9 / 8 |
| 4 | 9.2 / 8.9 | 9 / 9 |
| 5 | 9 / 8.5 | 9 / 9 |

Fix rounds: 480c28f, bc9a089, 9013395, 7ce79a6. Screenshots, contact sheets, wipe strips and both
verdicts per round live outside the repo in `~/.t3/persona4-work/01/round-N/`; the references are in
the gitignored `.references/persona4/` of the main checkout.

GPT's two craft defects left at round 5: the empty stage counts three live shares but offers two
individual picks (the prototype's sample data, not a rule), and an absent member's olive name on
yellow is about 4.39:1, under 4.5:1. Both are carried as notes for the tickets that build those
surfaces (06 and 07). Opus's five optional polish notes are in its round-5 verdict.

Left for the owner: approve the direction (the last criterion) and break the gate's tie.

### Owner approval (2026-12-07)

The owner approved the direction and broke the gate's tie in its favour, with GPT's two round-5 defects
carried to tickets 06 and 07.
