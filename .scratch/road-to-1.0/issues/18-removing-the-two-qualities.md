# 18: Removing the two qualities

Type: task
Status: ready-for-agent (after 1.0)
Blocked by: none

From [The media work put off from 0.1](../../../docs/research/put-off-media-work.md), which lists every file, test, message and spec line it touches.
`TWO_QUALITIES` is simulcast, which froze watchers and which no form of a second quality would use. After
1.0, since it is a wide change that no member would notice.

## Done when

- [ ] The switch and everything only it reaches are gone, the quality choice in the interface included. The
      two database columns stay; there is no migration.
- [ ] The instance keeps sending `qualities: []` for one release, for tabs left open over the update.
- [ ] `pnpm test`, `pnpm typecheck` and `pnpm lint` pass, and a share and a watch are checked on Cloudflare.
