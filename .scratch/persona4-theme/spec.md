# Persona 4 Theme

Status: ready-for-agent
Tickets: [issues/](issues/), numbered in dependency order

## Problem Statement

graeae's default visual identity ("The Grey Ones") is deliberately quiet and monochrome, offering Dark, Light, and Match system appearances. Some members want an expressive, high-energy alternative that transforms their own browser into the bold, unmistakable aesthetic of Persona 4 Golden — its menus, typography, icons, television-broadcast geometry, color bars, party framing, and CRT transitions — without altering the experience for other members in the same instance or breaking graeae's Svelte, shadcn-svelte, and Bits UI foundation.

At the same time, any Persona 4 theme for a public open-source project must avoid shipping copyrighted commercial game assets (fonts, sprites, logos, or ripped audio), must keep watched shares undistorted and legible during long desktop watch parties, and must stay isolated enough that default graeae remains untouched and maintainability does not suffer.

## Solution

Add **Persona 4** as a fourth Appearance option (`Dark`, `Light`, `Match system`, `Persona 4`) selectable on the "You" page and in the avatar quick menu, stored per device and applied before first paint with no visual flash.

When a member chooses Persona 4, the entire app transforms into an authentic Persona 4 Golden–inspired world built fresh from real Persona 4 Golden UI references (disregarding the earlier Midnight Broadcast sketch):

- **Visual world:** Warm canary yellow, stark ink black, crisp white, SMPTE television color bars, diagonal ribbons, hard offset shadows, skewed active highlights, and subtle television scanline/halftone textures on chrome and empty backgrounds (never obscuring watched shares).
- **Menus and motion:** Authentic Persona 4 menu framing across the room bar, folded rail, stage, "You" overlay, owner overlay, avatar menu, confirm dialogs, and floating foot panels, paired with crisp CRT television static wipes on key transitions (such as opening overlays, switching owner sections, and entering rooms) that fully respect reduced motion.
- **Typography, icons, and marks:** Legally safe open-licensed fonts matching Persona 4's Japanese-grotesk UI text, heavy condensed oblique menu headers, and broadcast tabular readouts; a complete custom Persona 4 SVG icon set replacing all existing UI icons while the theme is active; and Persona 4 visual variants for the brand mark, loading slot, and member avatars (including deterministic Investigation Team–inspired per-member accent colors for present members, desaturated for absent members).
- **Subtle P4-flavored copy:** Theme-aware localized copy overrides in both English and Brazilian Portuguese (such as "Channels", "On Air / Off Air", "No signal yet.", "Broadcast screen", "Party") plus purely visual broadcast stamps, while keeping default Dark/Light copy completely unchanged.
- **Prototype-gated Web Audio SFX:** Synthesized Persona 4–style menu sound effects (zero audio files) are explicitly gated behind a throwaway prototype so the owner can listen and judge quality before deciding whether SFX enters implementation.

All of this layers cleanly onto graeae's existing Svelte 5, Tailwind CSS, shadcn-svelte, and Bits UI primitives without duplicating business logic, component state, or accessibility behavior.

## User Stories

### Appearance selection and persistence

1. As a member, I want to pick "Persona 4" as a fourth option under Appearance on the "You" page, so that I can turn the whole app into the Persona 4 theme independently of Dark, Light, or Match system.
2. As a member, I want to pick "Persona 4" from the avatar menu in the room bar, the folded rail, and the list of rooms, so that I can switch themes immediately without leaving the room or interrupting what I am watching.
3. As a member, I want my Persona 4 theme choice remembered on this device across reloads and visits, so that I do not have to re-select it every time I open graeae.
4. As a member, I want the Persona 4 theme applied before the first paint when loading any page, so that I never see a flash of the default dark or light theme.
5. As a member, I want switching from Persona 4 back to Dark, Light, or Match system to immediately restore default colors, geometry, icons, typography, marks, and copy, so that toggling out leaves no visual or textual artifacts behind.
6. As a member, I want my theme choice to affect only my own device, so that every member in an instance can freely choose between The Grey Ones and Persona 4.
7. As a member using Dark, Light, or Match system, I want zero visual, behavioral, or performance changes when Persona 4 is not selected, so that the default minimalist interface stays completely intact.

### Aesthetic, typography, and icons

8. As a member using Persona 4, I want the palette to feel unmistakably like Persona 4 Golden — warm canary yellow, stark ink black, crisp white, and SMPTE television color-bar accents — so that the app feels like playing the game rather than a generic dark theme with yellow paint.
9. As a member using Persona 4, I want UI text rendered in an authentic Japanese-grotesk typeface paired with heavy condensed oblique headers and broadcast-style tabular/digital hints, so that typography immediately evokes Persona 4 Golden while remaining completely open-licensed.
10. As a member using Persona 4, I want every icon across the app replaced with a cohesive custom Persona 4–styled graphic icon, so that no generic thin line icons break the illusion.
11. As a member using Persona 4, I want custom icons to honor every interactive state (hovered, pressed, watching, reconnecting, destructive, disabled), so that iconography stays as clear and scannable as the default set.
12. As a member using Persona 4, I want the graeae mark and loading animation replaced with a Persona 4 television/broadcast motif while preserving the loading hold-back behavior, so that page loads and arriving shares feel native to the theme without flashing on fast transitions.
13. As a member using Persona 4, I want the browser tab favicon to reflect the active Persona 4 motif when feasible, so that even the browser tab fits the theme.
14. As a member using Persona 4, I want subtle CRT scanline, halftone, and television color-bar motifs on backgrounds and structural borders without ever overlaying them on live video pictures, so that the television atmosphere never degrades picture clarity.

### Room, bar, rail, and party roster

15. As a member in a room using Persona 4, I want the bar header to feature a bold slanted Persona 4 broadcast banner for the room's name alongside styled navigation and avatar controls, so that entering a room feels like tuning into a channel.
16. As a member in a room using Persona 4, I want each present member's row styled like a Persona 4 party card with a deterministic accent color from a curated Investigation Team–inspired palette, so that the sidebar immediately feels like a Persona 4 party roster.
17. As a member in a room using Persona 4, I want my deterministic member accent color to stay consistent across reloads and views on my device, so that each friend is recognizable at a glance.
18. As a member in a room using Persona 4, I want the member I follow highlighted with a bold slanted yellow selection slash and clear watching indicator, so that it is unmistakable who I am following.
19. As a member in a room using Persona 4, I want each live share icon on a member's row to clearly distinguish unwatched, watched, and reconnecting states in the Persona 4 palette, so that picking individual shares remains effortless.
20. As a member in a room using Persona 4, I want members who are not present styled in desaturated monochrome/static-grey styling, so that present and absent members remain cleanly separated just like active vs. inactive party frames.
21. As a member in a room using Persona 4, I want the watch shortcuts (watch every webcam, watch everything, watch nothing) and the share buttons at the foot of the bar styled as bold angled Persona 4 command controls that fit cleanly inside the bar width in both English and Brazilian Portuguese without overlapping.
22. As a member in a room using Persona 4, I want my own share previews, watcher lists, audio mute switch, stop control, and sharer notes styled in Persona 4 framing while keeping the preview video undistorted, so that managing my shares stays legible at both 1080p and smaller laptop heights.
23. As a member in a room using Persona 4, I want the folded rail to preserve the Persona 4 party-badge aesthetic, member accent colors, watching/sharing indicators, compact share buttons, and avatar menu, so that collapsing the bar does not break the theme.
24. As a member in a room using Persona 4, I want the first-time screen notice and hand-over offer panels styled like Persona 4 dialogue/prompt boxes whether opened in the bar, beside the rail, or on the empty stage, so that pre-share confirmations feel straight out of the game.

### Stage and watched shares

25. As a member watching shares in Persona 4 mode, I want the stage framed like a Midnight Channel broadcast wall while keeping every watched 16:9 picture strictly unskewed and undistorted, so that games and webcams look crisp.
26. As a member watching shares in Persona 4 mode, I want a single 16:9 share on a maximized 1080p window to stay height-limited (preserving graeae's 1080p stage sizing promise), so that the Persona 4 chrome never shrinks my friend's game.
27. As a member watching shares in Persona 4 mode, I want each watched tile to carry an angled Persona 4 nameplate ribbon beneath the picture showing the member's name, share kind, audio/muted/video-only status, and lower-quality tag cleanly, so that tiles feel like live TV feeds.
28. As a member watching shares in Persona 4 mode, I want the hover/focus controls on a tile (volume, mute, hear only, quality choice, focus/back to grid, fullscreen, stop watching) and the "Click for sound" prompt styled as sharp Persona 4 broadcast overlays, so that every control remains legible over bright or dark video.
29. As a member watching shares in Persona 4 mode, I want focused-tile mode and the thumbnail strip beneath it to remain smoothly scrollable and clearly interactive, so that switching focus works identically to default mode.
30. As a member on an empty stage in Persona 4 mode, I want the standby screen (whether no one is sharing, shares are live to pick from, following an idle member, or usage budget is used up) styled like an untuned Midnight Channel screen with bold slanted P4 choice cards, so that the room feels alive even before I watch anything.
31. As a member in a room using Persona 4, I want the reconnecting pill and the usage budget warning strip at the top of the stage styled as unmistakable broadcast alerts using reserved warning and signal styling, so that critical status stays immediately noticeable.

### Menus, overlays, and dialogs

32. As a member using Persona 4, I want the "You" overlay styled like Persona 4's System/Config menu — slanted section headers, crisp active blocks on segmented controls, framed device rows, and angled invite-link panels — so that changing settings feels like navigating the game's config screen.
33. As an owner using Persona 4, I want the Owner overlay styled like Persona 4's Pause Menu, with slanted stacked navigation items on the left that pop forward with a yellow selection wipe and cursor indicator, and a framed content screen with a bold header and tilted inspector panel on the right, so that administering the instance feels straight out of Persona 4.
34. As an owner using Persona 4, I want the Usage meter in the navigation and the full Usage statement (projected bar, today tick, statement rows, usage budget and reset day controls) styled with Persona 4's bold beveled HUD-bar aesthetic while preserving exact warning (80%) and stop (95%) color semantics, so that cost and usage stay clear at a glance.
35. As an owner using Persona 4, I want confirmation modals (member removal and raising the usage budget) styled like Persona 4 choice/dialogue boxes with clear focus on Cancel and unmistakable destructive styling on Remove, so that high-stakes confirmations stay safe and thematic.
36. As a member using Persona 4, I want the avatar dropdown menu and tooltips styled as crisp Persona 4 command popups that never get clipped by skewed ancestors or broken stacking contexts, so that quick navigation and keyboard-shortcut hints always render reliably.

### Plain pages and entry surfaces

37. As a member with access to multiple rooms using Persona 4, I want the list of rooms styled like a Persona 4 channel directory with slanted hovered rows, live share counts, and present member names, so that picking a room feels cohesive with the room itself.
38. As a member opening an invite link or landing on the "Nothing here" or setup page while Persona 4 is stored on this device, I want centered pages framed with the Persona 4 broadcast mark, bold slanted primary action button, and television standby aesthetic, so that no route breaks the visual theme.

### Motion, CRT transitions, and accessibility

39. As a member using Persona 4, I want snappy Persona 4–style menu choreography (diagonal slide/snap entrances, staggered list reveals, sliding yellow selection wipes) when opening menus and switching sections, so that interactions feel tactile and alive.
40. As a member using Persona 4, I want a brief CRT television static wipe / channel-switch transition when opening overlays ("You", "Owner"), switching owner sections, or entering a room, so that moving between screens feels like changing channels on the Midnight Channel.
41. As a member with reduced motion enabled in my operating system, I want all Persona 4 menu animations, hover wipes, and CRT static transitions disabled or reduced to instant state changes, so that the theme stays comfortable and accessible.
42. As a member navigating by keyboard or screen reader in Persona 4 mode, I want all ARIA roles, accessible names, radio-group arrow-key navigation, focus rings, Escape handling, and keyboard shortcuts (`[`, `S`) to work identically to default mode, so that visual flair never degrades accessibility.

### Subtle P4-flavored copy and localization

43. As a member using Persona 4 in English, I want subtle Persona 4–flavored UI copy (such as "Channels", "On Air" / "Off Air", "No signal yet.", "Broadcast screen", "Tuning signal…", "Party") paired with purely visual broadcast stamps, so that the language reinforces the television aesthetic while staying immediately intuitive.
44. As a member using Persona 4 in Brazilian Portuguese, I want matching, natural Subtle P4-flavored copy in `pt-BR`, so that Portuguese-speaking friends get the exact same Persona 4 experience.
45. As a member switching language while Persona 4 is active (or switching themes while `pt-BR` is active), I want copy and formatting to update live in one step, so that Appearance and Language compose cleanly.

### Web Audio SFX (prototype-gated)

46. As the owner, I want synthesized Web Audio Persona 4 menu sound effects prototyped in isolation first before deciding whether to include them, so that we only ship menu audio if it genuinely sounds good and enhances the experience.
47. As a member using Persona 4 (if Web Audio SFX passes prototyping), I want menu sound effects generated purely via the Web Audio API with zero external or copyrighted audio files and controlled by a per-device toggle inside "You" (shown only while Persona 4 is active), so that I can turn menu audio off whenever it competes with watched shares or Discord voice.

### Reference research and visual quality

48. As a contributor or agent implementing the Persona 4 theme, I want a researched Persona 4 Golden reference set (kept gitignored) distilled into a written Persona 4 Design Bible and interactive visual prototype before implementation begins, so that every surface and icon matches authentic Persona 4 Golden rather than drifting into generic styling or Persona 5.

## Implementation Decisions

### Theme state, boot, and CSS architecture

- **Fourth Appearance option:** Extend the theme store's union type to include the Persona 4 appearance alongside Dark, Light, and Match system. Both the "You" segmented control and the avatar dropdown menu automatically offer all four options from the shared list.
- **No-flash pre-paint boot:** Update the pre-paint inline boot script so that a stored Persona 4 choice applies a dedicated root attribute (such as `data-theme="persona4"`) on the document element before first paint, without adding `.dark` (the codebase has zero `dark:` utility usages, avoiding specificity conflicts; Persona 4 sets `color-scheme: dark` directly in its token block).
- **Tailwind v4 custom variant and isolated theme module:** Register a dedicated Tailwind custom variant for Persona 4 alongside the existing dark variant, and house all Persona 4 stylesheets, tokens, motion rules, and icon assets inside a dedicated Persona 4 theme module so default Grey Ones styles stay untouched.
- **Tokenized geometry and display typography:** Back radius utilities and scoped component border-radii with overridable CSS variables, and introduce a `--font-display` token (defaulting to the body sans font in default themes, overridden to the Persona 4 display typeface under Persona 4).
- **Semantic `data-slot` skinning over existing components:** Preserve Svelte 5, shadcn-svelte, and Bits UI primitives as the single implementation of all interactive behavior, ARIA attributes, portals, and focus management. Add lightweight `data-slot` attributes to graeae's structural app shells (bar, bar header, rail, person row, stage, stage tile, stage choice, overlay panel, avatar menu, owner navigation, inspector, usage meter, confirm dialog, foot panel, budget strip, segmented controls) and style them from the Persona 4 theme stylesheet.
- **Protecting video, portals, and 1080p stage geometry:**
  - Never apply `transform: skew(...)` directly to video containers or to ancestors of fixed overlays/portals; apply slants via `::before`/`::after` pseudo-elements or `clip-path` polygons so shared video frames stay rectangular and undistorted and Bits UI portals are never clipped.
  - Preserve the bar width and caption height budgets (or adjust tokens deliberately within the 1080p height-limited single-share invariant) so watched shares never lose size on a maximized 1080p window.
  - Honor `prefers-reduced-motion: reduce` on every Persona 4 animation, hover wipe, and CRT transition.

### Fresh Persona 4 Golden visual direction (Phase 0 before coding)

- **Start fresh:** Disregard the existing Midnight Broadcast reference sketch; base the new theme directly on authentic **Persona 4 Golden** visual language (warmer canary yellow, 2008 Japanese pop-magazine + analog TV broadcast energy, SMPTE color bars, curved/skewed pause menus, beveled HUD meters, speech-style confirmation boxes, CRT static transitions).
- **Phase 0 research & design bible (agent-led, deferred until work begins):**
  - Gather Persona 4 Golden UI reference screenshots (pause/main menu, system/config menu, party/status/battle HUD, dialogue/choice boxes, Midnight Channel / TV static / loading screens, icons/cursors) into a **gitignored** local reference directory so copyrighted game screenshots are never committed to the public repository.
  - Distill the references into a written Persona 4 Design Bible documenting exact color tokens, SMPTE color-bar values, the 8-color Investigation Team member accent palette, typography scale, skew/clip-path geometry recipes, CRT transition timings, surface-by-surface mappings, and briefs for all 30 custom icons.
  - Produce a standalone HTML/CSS visual prototype of key surfaces for owner review before splitting into implementation tickets.

### Fonts and licensing compliance

- **No commercial game assets:** Because graeae is a public `0BSD` repository, do not commit or ship Fontworks commercial fonts (`FOT-Skip`, `FOT-Chiaro`), Atlus sprites/logos, or game audio files.
- **Open-licensed font stack (SIL OFL, self-hosted):** Pair an authentic Japanese-grotesk body/UI font (such as `M PLUS 1p` or `Zen Kaku Gothic New`) with a heavy condensed oblique display face (such as `Barlow Condensed` or `Oswald`/`Archivo Black`) and a broadcast/digital face (such as `Chakra Petch` or `Share Tech Mono`) for keyboard hints, resolution tags, and tabular readouts.

### Swappable icon, mark, and avatar layer

- **Centralized typed icon wrapper:** Introduce a single typed `Icon` component wrapping the app's 30 unique icon names. In default themes it renders the existing Lucide icons with identical props and strokes; in Persona 4 mode it renders custom Persona 4–styled inline SVG icons using `currentColor` so every hover, watching, warning, and destructive color state works automatically.
- **Theme-aware brand and member visuals:**
  - Give the brand mark and loading slot Persona 4 television/broadcast variants inside the existing components so loading hold-back timing and `role="status"` announcements remain unchanged.
  - Give the avatar component a Persona 4 party-badge variant that computes a deterministic accent color per member from a curated 8-color Investigation Team palette (desaturated when the member is not present), while keeping yellow for follow/selection and reserved signal styling for watching.
  - Optionally update the document favicon dynamically when toggling Persona 4.

### CRT transitions and ambient backdrop

- **Non-blocking CRT static wipes:** Implement channel-switch static/scanline wipes as short (~200–250ms), pointer-events-none, CSS/SVG overlay effects triggered on overlay open, owner section swap, and room entry. They must never delay rendering, block interaction, or trigger loading-state flashes under the performance harness.
- **Optional lightweight ambient layer:** Mount any subtle Persona 4 atmospheric backdrop (such as geometric television accents on empty/centered surfaces) conditionally only while Persona 4 is active so default mode pays zero DOM cost.

### Subtle P4-flavored copy and i18n (respecting ADR 0006)

- **Layered over typed TypeScript message catalogs:** Follow ADR 0006's typed `Messages` architecture with zero new i18n dependencies. Provide sparse, strongly typed Persona 4 override maps for both `en` and `pt-BR` merged over the active locale's baseline catalog when Persona 4 is selected, so `t()` transparently returns Subtle P4 copy in Persona 4 mode and baseline copy in Dark, Light, and Match system.
- **Purely decorative broadcast stamps:** Pair subtle copy overrides with `aria-hidden` broadcast stamps (such as `ON AIR`, `CH-01`, `TV`, `SYSTEM`) where appropriate so accessibility trees remain clean and concise.
- **Zero impact on server data:** Server-stored room names and member display names remain untouched.

### Web Audio SFX (prototype-gated)

- **Prototype first:** Before adding any SFX code to the app, build a throwaway interactive Web Audio prototype covering core cues (menu hover/focus tick, confirm snap/chime, cancel/back swipe, CRT static channel pop) so the owner can audition them and decide go/no-go.
- **If approved:** Implement purely via the browser's Web Audio API (no audio files), gated behind a per-device toggle inside "You" that is only shown when Persona 4 is active, keeping volume subtle and non-intrusive alongside watched shares.

### Parallel execution plan

- Respect the machine's memory rules (CLAUDE.md, "Working in the repo") by organizing work into sequential waves with disjoint ownership:
  - **Phase 0:** Reference gathering (gitignored), Persona 4 Design Bible, visual HTML prototype, and throwaway Web Audio SFX prototype.
  - **Wave 1 (Foundation):** Theme store, pre-paint boot, Appearance option in "You" and avatar menu, Subtle P4 i18n override layer (`en` and `pt-BR`), tokenized radii/display font, `data-slot` hooks, and typed `Icon` wrapper migrating all 30 icons.
  - **Wave 2 (2 parallel tracks):** (A) Persona 4 tokens, fonts, primitive skinning, overlays/dialogs, and motion/CRT wipes; (B) All 30 custom Persona 4 SVG icons plus Persona 4 variants for mark, loading, and member avatars with deterministic party accents.
  - **Wave 3 (2 parallel tracks):** (A) Room bar, rail, person rows, share controls, own shares, stage, tiles, empty stage, budget strip, and foot panels; (B) Plain pages (rooms list), "You" overlay, Owner overlay (navigation, all four sections, inspector, usage meter), invite, setup, and "nothing here".
  - **Wave 4 (Verification & polish):** Capture harness extension, visual critique pass across 1080p and 1366×768, browser journey tests, performance check, and (only if approved in Phase 0) optional Web Audio SFX integration.

## Testing Decisions

A good test here drives graeae the way a member or owner does through the browser or public module interface and asserts only on external behavior: what renders, what changes on interaction, what persists across reload, and whether layout invariants hold. Tests should not assert on internal CSS class names, internal icon paths, or private store implementation details so the styling and theme internals can be refined freely.

No new testing seams are required; all verification uses graeae's existing seams:

### Primary seam: Existing Seam 2 (Browser journeys in Chromium on fake media)

Prior art: the existing browser journeys for the "You" page / avatar menu and for language switching and layout geometry.

Covered here:
- Selecting "Persona 4" from both the avatar menu and the "You" overlay applies the theme immediately, reflects the checked state in both controls, persists across reload without flashing Dark or Light, and cleanly restores Dark, Light, or Match system when switched back.
- Subtle P4-flavored copy appears live in both English and Brazilian Portuguese while Persona 4 is active, composes cleanly with language switching, and reverts to baseline copy outside Persona 4 (leaving all existing Dark/Light browser journeys passing untouched).
- End-to-end usability and geometry in Persona 4 mode: room bar and rail collapse, following members and toggling shares, watching/focusing shares on the stage with undistorted 16:9 picture aspect ratios and intact 1080p sizing, non-overlapping controls in both `en` and `pt-BR`, opening and closing "You" and "Owner" overlays via Escape, backdrop click, close button, and browser Back, switching owner sections, and confirming destructive dialogs.
- Reduced motion (`prefers-reduced-motion: reduce`) leaves transitions and CRT wipes non-blocking and instantaneous.
- If Web Audio SFX passes prototyping and ships: the menu-sound toggle appears in "You" only while Persona 4 is active and persists per device.

### Supporting seam: Existing Vitest unit seam

Prior art: the existing message catalog and locale unit tests.

Covered here:
- Persona 4 message catalog overrides in both `en` and `pt-BR` format cleanly for parameterized and pluralized messages without breaking baseline catalogs.
- Deterministic per-member Persona 4 accent color assignment produces stable, valid palette selections for any member identifier/name.

### Visual, performance, dual-judge visual gate, and human-in-the-loop harnesses (non-test checks)

Prior art: the existing screenshot capture harness and navigation performance harness.

- **Dual-model visual judge gate (required on all visual tickets):** Every visual implementation slice (the visual prototype, themed primitives, custom icon set and brand/avatar variants, room bar and rail, stage and tiles, menus/overlays/CRT transitions, plain and entry pages, and the final full-app pass) must pass two independent read-only visual judges run in parallel via delegation: **GPT 6.2 Sol (high)** and **Opus 5.5 (high)**.
  - **What judges review:** Real rendered Playwright screenshots (at both `1920x953` and `1366x768`, covering hovered, focused, active, and open menu states) side by side with the gitignored Persona 4 Golden reference screenshots and the [Persona 4 Design Bible](design-bible/README.md). Never score from CSS/source code alone. For the icon slice, judges review an icon contact sheet across interactive states; for CRT static wipes and animations, judges review a multi-frame capture strip (start, mid-wipe, settled) alongside motion timing rules.
  - **Scoring rubric:** Each judge scores two explicit 0–10 axes:
    1. **Persona 4 Golden authenticity (0–10):** fidelity to authentic Persona 4 Golden palette, typography, menu framing, icon feel, SMPTE television motifs, and motion (explicitly rejecting generic black-and-yellow or Persona 5–in–yellow drift).
    2. **UI craft and usability (0–10):** legibility, contrast, alignment, undistorted 16:9 shares, `en` and `pt-BR` label fit, and clarity at both desktop sizes.
  - **Pass bar and loop:** The implementing agent cannot close or advance a visual ticket until **both** judges score **at least 9/10 on both axes**. Any score below 9 must cite concrete, actionable visual defects tied to specific screenshot regions. After fixing defects, the builder re-captures screenshots and starts fresh judge delegations.
  - **Deadlock circuit breaker:** If the judges still do not both reach 9/10 after **4 fix rounds** (for example, conflicting taste preferences), the builder stops, sets `Status: ready-for-human`, and presents the latest screenshots with both judges' notes so the owner breaks the tie.
  - **Playbook:** [gate.md](gate.md) holds the evidence checklist, the judge and fix briefs, and the rules for running a round.
- **Visual capture:** Extend the capture harness so it can shoot every surface and state in Persona 4 mode at both `1920x953` and `1366x768` alongside Dark and Light, generating contact sheets for review against the [Persona 4 Design Bible](design-bible/README.md).
- **Performance check:** Run the move-timing harness with Persona 4 active to confirm CRT channel-switch wipes and overlays never cause loading-state flashes (`< 300ms`) or navigation regressions.
- **SFX prototype gate:** Manual listening evaluation of the throwaway Web Audio SFX prototype by the owner before deciding whether SFX is built into the app.

## Out of Scope

- Shipping copyrighted Atlus / Fontworks assets: commercial fonts (`FOT-Skip`, `FOT-Chiaro`), ripped game sprites, character portraits, official logos, or game audio files, or committing game reference screenshots to the public git repository.
- Any backend, Worker, Durable Object, SQLite schema, or WebSocket protocol changes (theme preference stays strictly per device in browser storage). The one deliberate exception is the member's own id on `Me` and the list's `you`, additive, for party colours keyed by identity ([ADR 0008](../../docs/adr/0008-me-carries-the-members-id-for-persona4.md)).
- A separate "Persona 4 Light" variant or mixing Persona 4 geometry with Dark/Light modes.
- Reusing or polishing the earlier Midnight Broadcast reference sketch.
- Shipping Web Audio SFX without first passing the throwaway prototype evaluation.
- Mobile or phone layouts (graeae remains desktop-only).
- Changing the visual appearance, copy, or behavior of the default Grey Ones themes (Dark, Light, Match system).

## Further Notes

- **Deferred execution:** No implementation, reference fetching, or prototyping was performed during this planning session. The next session should begin with **Phase 0**: the agent independently researches Persona 4 Golden UI references into a gitignored local folder, writes the Persona 4 Design Bible, builds a standalone visual prototype, and builds a throwaway Web Audio SFX prototype for the owner to audition.
- **Glossary vs. P4 copy:** Default graeae strictly enforces `GLOSSARY.md` terms in UI copy. The Subtle P4-flavored copy is explicitly scoped to the opt-in Persona 4 appearance only, while domain documentation, code identifiers, and default Dark/Light UI copy continue to follow `GLOSSARY.md` strictly.
- **Memory:** the parallel waves run within the memory rules in CLAUDE.md ("Working in the repo"): one heavy job, and one agent doing heavy work, at a time.
