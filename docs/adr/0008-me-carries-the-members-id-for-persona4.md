# The member's own id reaches the front end, for Persona 4's party colours

Status: accepted (2026-12-08).

The Persona 4 spec rules out any backend or protocol change (`.scratch/persona4-theme/spec.md`, §Out of Scope: the theme stays a per-device choice in browser storage). One change was made all the same. Persona 4 gives every member a party colour (`partyAccent` in `src/app/lib/party.ts`), and a room's people already carry each member's id. Outside a room, though, the front end knew its own member only by name. To key the colour by name would mean that a rename changes the colour, and that the avatar outside a room disagrees with the same member's row inside one.

So the member's own id now travels with the rest of their identity. `Me` (the answer to `POST /api/me/name`, and through `MeAnswer` to `GET /api/me`) carries `id`, and so does the list socket's `you` (on connect and after a rename). The colour is keyed by identity everywhere, and a rename never changes it.

The field is additive. No schema, migration or new endpoint goes with it, and an older tab that ignores it works as before. It is the one deliberate exception to the spec's "no backend or protocol changes". Dark, Light and Follow system read the field nowhere.

## Considered options

- **Key the colour by display name.** Rejected: a rename would recolour the member, and two tabs that disagree on the name for a moment would disagree on the colour.
- **Look the id up from a room's people.** Rejected: the list and the owner page have no room, and the avatar would go uncoloured until one opened.

## Consequences

- `src/shared/api.ts` and the list socket's `you` message have `id`. The Seam 1 tests match these answers with `toMatchObject`, leaving `id` out, so they do not pin a value they cannot know.
- Any further backend or protocol change for an appearance needs its own decision. This one sets no precedent.
