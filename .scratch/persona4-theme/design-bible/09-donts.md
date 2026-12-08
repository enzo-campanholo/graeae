# 9. Don'ts

- Don't skew, rotate, filter or overlay a `<video>` or its box, or tint its letterbox.
- Don't put `transform`, `filter`, `perspective` or `contain` on an ancestor of a portal trigger or a fixed layer. Pseudo-elements only.
- Don't use the outline lettering under 26px, or set body text in the display or condensed face.
- Don't use yellow as a party colour or as a "watching" signal.
- Don't use more than one rotated plate per screen. The pause band stays vertical.
- Don't let animation gate interaction. The wipe is `pointer-events: none` and the content underneath is live at once.
- **Don't draw the cursor on hover.** The ▶ triangle, the chevron cursor and the filled selection plate mark the keyboard cursor and the current item only (`:focus-visible`, `aria-current`, `aria-selected`). Pointer hover is lighter: an underline, a tint in the item's own colour, a lift or a whitened plate. A screen never shows two cursors.
- Don't put hover controls, tags or static over a watched picture; they live in the caption row.
- Don't show two Esc prompts at once.
- Don't add any Atlus asset, any traced shape, any character name in UI or samples (the prototype uses Bea, Cal, Dee…), or the game's logo.
- Don't let Persona 5 in: no red-black ransom collage, no hard 15° tilts on text.
