# 08: Persona 4 menus, overlays, Owner & You screens, and CRT channel-switch transitions

**What to build:** Transform graeae's overlays, menus, confirmation modals, and screen transitions into authentic Persona 4 Golden menus and channel switches: the Owner overlay as P4's iconic Pause Menu (slanted stacked navigation with yellow selection wipe and cursor marker, framed content panel, tilted inspector, beveled P4 usage meter and monthly statement), the "You" overlay as P4's System/Config menu, portal-safe P4 avatar menu and confirmation dialogue boxes, and fast non-blocking CRT television static wipes & menu choreography across overlay opens, owner section swaps, and room entry.

Spec: [Menus, overlays, and dialogs](../spec.md#menus-overlays-and-dialogs), [Motion, CRT transitions, and accessibility](../spec.md#motion-crt-transitions-and-accessibility), [CRT transitions and ambient backdrop](../spec.md#crt-transitions-and-ambient-backdrop).

Blocked by: 03, 04

Status: ready-for-agent

- [ ] Owner overlay renders as a Persona 4 Pause Menu: slanted stacked navigation links with yellow selection wipe and active indicator, beveled P4 usage meter at the foot, framed content panel, bold header banner, tilted inspector panel, and Persona 4 styling across all four sections (People, Invites, Rooms, Usage statement and settings) preserving 80% warning and 95% stop semantics
- [ ] "You" overlay renders as a Persona 4 System/Config menu: angled section headers, bold segmented controls (Appearance and Language), framed device rows with inline forget confirmation, and styled device-invite link card
- [ ] Avatar dropdown menu and tooltips render as sharp Persona 4 command popups with zero clipping or stacking-context bugs from skewed ancestors
- [ ] Confirmation modals (member removal and raising the usage budget) render as Persona 4 choice/dialogue boxes with focus safely on Cancel and clear destructive styling on Remove
- [ ] Snappy Persona 4 menu choreography (diagonal slide/snap entrances, staggered list reveals, sliding yellow hover wipes) and brief (~200–250ms) non-blocking CRT television static wipes play on overlay open, owner section swap, and room entry without blocking input or triggering loading-state flashes
- [ ] Under `prefers-reduced-motion: reduce`, all Persona 4 menu animations, hover wipes, and CRT static transitions reduce cleanly to instant state changes
- [ ] Escape, backdrop click, close button, browser Back, and focus return continue to work identically across overlays and dialogs
- [ ] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of Owner (all 4 sections + inspector), "You", avatar menu, confirm dialog, and a multi-frame capture strip of the CRT static wipe (start / mid-wipe / settled) at 1920x953 and 1366x768 alongside the P4G references and the Design Bible ([§7, Overlays](../design-bible/07-overlays.md), [§5](../design-bible/05-motion.md)) and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`); run it by [the gate playbook](../gate.md)

## Comments

**From ticket 03's visual gate (Opus, round 3, non-blocking).** The avatar menu's orange offset currently runs over the "Not here" / "Ausentes" heading below the party: in `persona4-work/03/round-3/appearance--menu-*` (1366 and 1920), "Not h…" / "Ause…" sits at about y 320–335 under the menu's bottom keyline and offset. The Bible ([§7, Avatar menu](../design-bible/07-overlays.md)) says the offset ends clear of that heading. The prototype clears it because its party rows are 42px and its heading is taller, so it may resolve once ticket 06 rebuilds the bar's rows; check it in this ticket's shots either way.

**From ticket 07's visual gate (Opus, round 5, non-blocking).** The tooltip "Quality of Bia's screen" shows under the keyboard-focused quality chip in `persona4-work/07/round-5/room--sample-hover-quality-keyboard.persona4.*`; Opus left its styling to this ticket. The quality chip's own menu (an ink plate keyed in white, yellow cursor bar, chartreuse diamond on the chosen value) is a stage control, [Bible §7 Stage](../design-bible/07-stage.md)'s Hover controls; keep the shared menu styling from changing it unless it moves to this ticket's recipe on purpose. Two notes on that menu went to ticket 10.
