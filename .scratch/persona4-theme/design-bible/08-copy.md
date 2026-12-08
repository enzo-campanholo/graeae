# 8. Copy notes (ticket 05)

Persona 4 copy is an opt-in overlay; the default copy and `GLOSSARY.md` stay untouched. The prototype uses:

| Baseline | P4 en | P4 pt-BR |
|---|---|---|
| Here | Party | Equipe |
| Share screen | Broadcast screen | Transmitir tela |
| Share webcam | Broadcast webcam | Transmitir webcam |
| Screen live / Webcam live | On air | No ar |
| No one is sharing yet. (no shares) | No signal yet. | Sem sinal ainda. |
| Pick one to watch (n shares live) | n shares on air | n transmissões no ar |
| Starting | Tuning signal… | Sintonizando… |
| Rooms (list title) | Channels | Canais |
| Budget used up (stamp) | OFF AIR (visual stamp, `aria-hidden`) | — |
| Budget past 80% / 95% (stamps) | CAUTION · 80% / WARNING · 95% (visual stamps, `aria-hidden`) | — |

Stamps (`CH-01`, `ON AIR`, `OFF AIR`, `CAUTION · 80%`, `WARNING · 95%`, `TV`, and on the pages outside a room `INVITE`, `SYSTEM`, `STANDBY`, `NO SIGNAL`, `CH-00` and the list's `CH 01` tiles) are decorative and `aria-hidden`. Accessible names keep the baseline meaning.

"No signal yet." is only true when nobody shares; with shares live the empty stage counts them instead. In pt-BR every visible string is localized, including meta lines (device counts, "há 3 dias", "faltam 6 dias", amounts as "US$ 0,00" and "1.000 GB").

In pt-BR the room says it one way: past the table, every other visible line about a share (the empty stage's hints, the hand-over offer, the bar's notes, the budget's statement, the screen notice) says "transmitir", "transmissão" and "no ar", never "compartilhar" or "ao vivo". Accessible names keep the catalog's words. These television words stay inside the Persona 4 rewordings ([ADR 0007](../../../docs/adr/0007-persona4-copy-may-use-tv-words.md)).
