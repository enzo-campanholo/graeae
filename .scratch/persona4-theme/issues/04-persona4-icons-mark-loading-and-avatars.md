# 04: Swappable Persona 4 icons, broadcast mark, loading slot, and party-accent avatars

**What to build:** Replace all 30 app icons through a single typed icon wrapper that keeps the exact existing Lucide icons in default modes and renders a cohesive custom Persona 4 SVG icon set when Persona 4 is active. Alongside the icon set, deliver the Persona 4 television/broadcast brand mark and loading animation (preserving hold-back timing), dynamic Persona 4 favicon, and Persona 4 party-badge member avatars carrying deterministic colors from the Design Bible's 8-color Investigation Team palette for present members (desaturated for absent members).

Spec: [Aesthetic, typography, and icons](../spec.md#aesthetic-typography-and-icons), [Swappable icon, mark, and avatar layer](../spec.md#swappable-icon-mark-and-avatar-layer).

Blocked by: 01, 03

Status: ready-for-agent

- [ ] All 30 unique UI icons across the app render through a single typed icon wrapper, preserving existing Lucide icons identically in Dark, Light, and Match system
- [ ] In Persona 4 mode, all 30 icons render custom Persona 4–styled SVG graphics that follow `currentColor` and clearly express hover, pressed, watching, reconnecting, warning, destructive, and disabled states
- [ ] The brand mark and loading slot render a Persona 4 television/broadcast motif in Persona 4 mode while keeping loading hold-back timing, `role="status"`, and reduced-motion compliance intact
- [ ] The browser tab favicon updates to reflect the Persona 4 motif while Persona 4 is active and restores cleanly outside Persona 4
- [ ] Member avatars in Persona 4 mode render as Persona 4 party badges with a deterministic accent color from the curated 8-color Investigation Team palette for present members, a clear watching/follow indicator, and desaturated static-grey styling for absent members
- [ ] Vitest unit tests verify deterministic per-member accent assignment across member identifiers/names; typecheck, lint, and existing tests pass
- [ ] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review a rendered contact sheet of all 30 custom P4 icons, mark/loading states, and present/followed/reconnecting/absent avatars alongside the P4G references and Design Bible and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`)
