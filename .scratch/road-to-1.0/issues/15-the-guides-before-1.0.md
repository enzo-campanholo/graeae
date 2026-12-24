# 15: The guides, before a newcomer walks through them

Type: task
Status: ready-for-agent
Blocked by: 14

The words in findings 1 to 6 of [The first impression](../../../docs/research/the-first-impression.md). Docs only.
`good-writing` for both languages; the Portuguese is written, not translated word by word.

## Done when, in English and Portuguese

- [x] A newcomer can make the setup secret in the browser: a page that makes one is linked in the guide, the
      README and the button's form (`deploy/package.json`), and what is refused (under 32) is said.
- [x] The guide's setup step says to look at the address before sharing it, and how to change the subdomain.
- [x] It says to rename "First room" before inviting anyone, and that the owner's name is asked at setup (14).
- [x] After "Invite people", and under "Updating", it says how to have GitHub tell you about releases (Watch ›
      Custom › Releases). `deploy/README.md` says it too, and points to `INSTALL.md`.
- [x] The out-of-date sentences on logs and on deleting a TURN key are right, each checked against
      Cloudflare's own page today.
- [x] "Rotating a secret" says how to check that the new one works.
- [x] The README's Limits give the download a watcher needs beside the upload a sharer needs (about 15 Mbps for
      each 1080p60 share, [measured](../../../docs/research/put-off-media-work.md): a link just short of the
      share's rate freezes the picture).
- [x] Every link resolves, and the anchors other files point at still exist.

## Comments

**2026-12-24, built in `c370b85e`.** Every statement about Cloudflare, GitHub and Bitwarden was read on their own
pages the same day, and all 101 relative links and anchors resolve. Two corrections beyond the ticket: a TURN
key is deleted the day after its replacement is deployed, once the old credentials have run out, and a changed
setup secret can take up to 5 minutes to arrive while a room is open. `docs/logs.md` says 7 days too.

Not tried for real: changing a subdomain, rotating a secret, and the dashboard's screens. For the owner to
read before publishing: the subdomain sentence, Bitwarden recommended by name, "deleting the old key can cut
off whoever is using the relay" [inferred], and the README's freezing sentence, whose 15 Mbps is the 12 Mbps cap
and some room [inferred].
