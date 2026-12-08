# 09: Persona 4 plain and entry pages (Rooms list, Invite, Setup, Nothing here)

**What to build:** Complete the Persona 4 transformation across every remaining route so a member never hits an unthemed page: turn the multi-room list into a Persona 4 channel directory with slanted hovered rows and live share counts, and give the invite join page, setup page, and "Nothing here" page cohesive Midnight Channel television standby framing with an optional lightweight Persona 4 ambient backdrop mounted only while Persona 4 is active.

Spec: [Plain pages and entry surfaces](../spec.md#plain-pages-and-entry-surfaces), [CRT transitions and ambient backdrop](../spec.md#crt-transitions-and-ambient-backdrop).

Blocked by: 03, 04

Status: ready-for-agent

- [ ] Rooms list renders as a Persona 4 channel directory with broadcast header, slanted hovered room rows, clear present-member lists, and bold live-share count tags
- [ ] Invite page renders with the Persona 4 broadcast mark, prominent slanted primary "Join as …" action button, and cohesive Midnight Channel standby framing
- [ ] "Nothing here" and Setup (missing secrets) pages render in cohesive Persona 4 standby/signal-loss framing so every route matches the theme
- [ ] Any Persona 4 ambient backdrop mounts conditionally only when Persona 4 is active, adding zero DOM overhead in Dark, Light, or Match system
- [ ] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of the Rooms list, Invite, Setup, and "Nothing here" pages at 1920x953 and 1366x768 alongside the P4G references and the Design Bible ([§7, Pages and marks](../design-bible/07-pages-and-marks.md)) and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`); run it by [the gate playbook](../gate.md)
