# 10: Persona 4 visual capture, end-to-end verification, and polish

**What to build:** Extend the screenshot capture harness to capture Persona 4 across every surface and state at both 1920x953 and 1366x768, perform a holistic visual polish pass across the full contact sheet, complete end-to-end Seam 2 browser journeys verifying Persona 4 in both English and Brazilian Portuguese (including layout geometry, undistorted 16:9 tiles, overlays, reduced motion, and zero regressions to Dark/Light), and confirm typecheck, lint, full test suite, and navigation performance checks all pass cleanly.

Spec: [Testing Decisions](../spec.md#testing-decisions).

Blocked by: 05, 06, 07, 08, 09

Status: ready-for-agent

- [ ] Screenshot capture harness supports capturing Persona 4 across every surface and state at both 1920x953 and 1366x768 with a generated contact sheet
- [ ] Comprehensive Seam 2 browser journeys verify Persona 4 end-to-end in both English and Brazilian Portuguese: switching from avatar menu and "You", reload persistence with no flash, live bilingual copy switching, room bar & rail collapse, watching/focusing shares with undistorted 16:9 aspect ratio and non-overlapping controls, overlays & dialogs, reduced motion, and clean return to Dark/Light/Match system
- [ ] Navigation performance check (`pnpm perf`) passes with Persona 4 active (no loading-state flashes or regressions from CRT wipes or overlays)
- [ ] `pnpm typecheck`, `pnpm lint`, and `pnpm test` all pass with zero regressions in default Dark/Light journeys
- [ ] Holistic dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review the full-app Persona 4 contact sheet across all surfaces at 1920x953 and 1366x768 alongside the P4G references and the Design Bible ([every section](../design-bible/README.md)) and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`); run it by [the gate playbook](../gate.md)
