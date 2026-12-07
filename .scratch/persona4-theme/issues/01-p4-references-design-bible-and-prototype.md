# 01: Persona 4 Golden visual references, Design Bible, and prototype

**What to build:** Establish the single source of truth for graeae's fresh Persona 4 Golden visual direction before any app code is touched. Research and gather authentic Persona 4 Golden UI references (pause/main menu, system/config menu, party/status/battle HUD, dialogue/choice boxes, Midnight Channel / television static / SMPTE color bars / loading screens, and menu icons/cursors) into a gitignored local reference folder so copyrighted game images are never committed. Distill those references into a written Persona 4 Design Bible and a standalone interactive HTML/CSS visual prototype covering key graeae surfaces (room bar + stage, owner pause menu, "You" config screen, and a confirm dialogue box), disregarding the older Midnight Broadcast sketch.

Spec: [Solution](../spec.md#solution), [Fresh Persona 4 Golden visual direction](../spec.md#fresh-persona-4-golden-visual-direction-phase-0-before-coding), [Dual-model visual judge gate](../spec.md#visual-performance-dual-judge-visual-gate-and-human-in-the-loop-harnesses-non-test-checks).

Blocked by: None (can start immediately)

Status: ready-for-agent

- [ ] A gitignored local reference folder holds real Persona 4 Golden UI screenshots covering pause menu, config/system menu, party HUD/bars, dialogue/choice boxes, Midnight Channel/TV static/color bars/loading, and icons/cursors, with git status confirming none of those images are tracked
- [ ] A written Persona 4 Design Bible documents exact color tokens, SMPTE color-bar values, the 8-color Investigation Team member accent palette, open-licensed (SIL OFL) font pairings, skew/clip-path/shadow geometry recipes, CRT transition timings, surface-by-surface mappings for every graeae surface, and briefs for all 30 custom Persona 4 icons
- [ ] No commercial Fontworks fonts, ripped sprites, character portraits, or official game logos are bundled or specified for shipping
- [ ] A standalone HTML/CSS prototype renders key graeae surfaces (room with bar & stage, Owner pause-menu overlay, "You" config overlay, and confirm dialogue) in authentic Persona 4 Golden style at both 1920x953 and 1366x768
- [ ] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of the prototype alongside the P4G reference screenshots and Design Bible and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`)
- [ ] Owner reviews and approves the prototype direction before downstream visual implementation begins
