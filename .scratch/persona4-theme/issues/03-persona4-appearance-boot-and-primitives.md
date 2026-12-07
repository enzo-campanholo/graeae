# 03: Persona 4 Appearance option, pre-paint boot, and themed UI primitives

**What to build:** Deliver the end-to-end walking skeleton for the Persona 4 theme so a member can switch into Persona 4 from either the "You" overlay or the avatar menu and immediately see the app shift into the Persona 4 token system, open-licensed font stack, and sharp/angled shadcn-svelte/Bits UI primitives — persisted per device with zero flash on reload, and leaving Dark, Light, and Match system completely untouched.

Spec: [Appearance selection and persistence](../spec.md#appearance-selection-and-persistence), [Theme state, boot, and CSS architecture](../spec.md#theme-state-boot-and-css-architecture), [Fonts and licensing compliance](../spec.md#fonts-and-licensing-compliance).

Blocked by: 01

Status: ready-for-agent

- [ ] "Persona 4" appears as the fourth option under Appearance on both the "You" page segmented control and the avatar dropdown menu, with labels in both English and Brazilian Portuguese
- [ ] Selecting "Persona 4" updates the document root immediately, persists on this device, and applies before first paint on reload with no flash of Dark or Light
- [ ] Switching back to Dark, Light, or Match system immediately restores default colors, radii, fonts, and primitives with zero visual bleed
- [ ] Radii and display typography are tokenized so Persona 4 overrides them in one dedicated theme module without modifying default Grey Ones rendering
- [ ] Self-hosted SIL OFL Persona 4 fonts from the Design Bible are bundled and active under Persona 4 only
- [ ] Core shadcn-svelte and Bits UI primitives (buttons across all variants/sizes, inputs, checkboxes, tooltips, keyboard hints) are skinned in authentic Persona 4 styling via semantic slot selectors without breaking focus rings, disabled states, or portal rendering
- [ ] Seam 2 browser journey tests verify selecting Persona 4 from both the avatar menu and "You", reload persistence, and clean restoration to Dark/Light/Match system; all existing tests, typecheck, and lint pass
- [ ] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of the themed primitives and Appearance controls alongside the P4G references and Design Bible and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`)
