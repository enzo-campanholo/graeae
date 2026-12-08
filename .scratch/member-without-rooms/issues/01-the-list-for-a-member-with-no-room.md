# 01: The list of rooms for a member with no room

Status: needs-triage
Blocked by: none

**What was seen:** the owner can take a member's access away room by room in Owner → People (`revoke` in `src/instance/people.ts`), down to none. Removal already has copy for that case ("They have no room to lose."). That member stays signed in. When they open graeae, `src/app/pages/Rooms.svelte` gets an empty list and, in Dark, Light and Match system, shows the "Rooms" heading over nothing: no line saying why, and nothing to do. **[source]** read at `d0a93e7`.

It cannot happen to the owner: the owner has access to every room, rooms cannot be deleted, and setup always makes "First room". **[source]**

**Found by** ticket 09 of the Persona 4 theme (`.scratch/persona4-theme/issues/09-persona4-plain-and-entry-pages.md`, `## Not yet known`). Under Persona 4 the same page shows one dead channel, "No channels yet" (`rooms.none`, baseline "No rooms yet"). The default appearances were left unchanged there, because that spec promises not to change them. The owner agreed to this follow-up on 2026-12-08.

**What to build:** in every appearance, the empty list tells the member that they have no access to any room and that the owner gives it, in GLOSSARY.md's terms (Access, Owner), in en and pt-BR. "No rooms yet" fits poorly, since the member is not waiting on rooms to be made. The Persona 4 line ("No channels yet") should be re-read alongside it.

- [ ] A member whose last access the owner takes away sees, on the list of rooms, a line saying they have access to no room, in Dark, Light, Match system and Persona 4, in en and pt-BR
- [ ] A Seam 2 journey: the owner revokes the member's only room; the member's list shows the line; granting a room back takes them into it
- [ ] The copy follows GLOSSARY.md
