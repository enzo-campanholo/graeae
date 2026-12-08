# 3. Type

The app self-hosts these fonts under `src/app/themes/persona4/fonts/`, with an OFL notice and only the latin and latin-ext subsets plus the glyphs pt-BR needs. The prototype loads them from Google Fonts.

| Role | Face (OFL) | Weights | Stands in for |
|---|---|---|---|
| Menu labels, big titles, avatar initials | **M PLUS Rounded 1c** | 800, 900 | P4G's rounded heavy menu lettering (R01, R11) |
| Ribbons, headings, buttons, stamps, tabs | **Barlow Condensed** | 600–800, italic 700/800 | The condensed oblique HUD lettering (R21, R25) |
| Body and UI text | **M PLUS 1p** | 500, 700, 800 | The Japanese grotesk UI text (R05, R16) |
| Key caps, tags, numbers, resolution | **Chakra Petch** | 500–700 | The broadcast/digital readouts (R21, R44) |

The token is `--font-display` (the default is the body sans), overridden to M PLUS Rounded 1c.

**Scale at 1920×953:**

| Use | Style |
|---|---|
| Selected nav label (it is the Owner page's title; the sheet repeats no title) | 66 (62 in pt-BR, so "Pessoas" stays on the warm centre), 900, outlined, nudged 6px right (R01's "Skill" is about 1.8× "Item") |
| Nav labels | 40, in fixed 70px slots |
| You title | 96, on the foot band |
| Party heading | 30/1, 900, outlined, title case |
| Choice-card name (empty stage) | 24, 900 |
| You row labels and tabs | M PLUS Rounded 800, 21 and 30, title case; row descriptions M PLUS 1p 14; segments and the name field 17 |
| You help line | M PLUS Rounded 800, 24, `--p4-help` |
| Room ribbon | Barlow 27, 800 italic |
| Headings | Barlow 18–19, 800 italic, uppercase, +0.04em |
| Body | M PLUS 1p 15/1.35 |
| Row names | 15–17, 700 |
| Tags and keys | Chakra 12–13, 600, +0.06em, uppercase |

Nothing reads below 12px: secondary lines are 13px, Chakra scales and tags 12px.

At 768px height (`@media (max-height: 800px)`), the titles drop about 15–20%: selected 54 (51 in pt-BR), nav labels 32 (in 58px slots), You title 78; You's tabs 24, row labels 18, segments 15, help line 20.

**Outline recipe** (the white-edged labels; checked in Chromium):

```css
.out {
  color: var(--p4-ink);                 /* or --p4-violet for You */
  -webkit-text-stroke: .15em #fff;
  paint-order: stroke fill;             /* stroke sits under the fill: no thinning */
  filter: drop-shadow(.05em .06em 0 rgb(22 22 22 / .35));
}
```

Use the outline only from 26px up. Below that, use plain ink.

**Copy:** uppercase only on Barlow and Chakra. Names keep their own case and are never transformed.
