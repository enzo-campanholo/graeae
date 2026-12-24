# 29: Two qualities as two tracks

**What to build:** A Chromium screen share goes out again at 1080p60 and at 720p60, so a viewer on a weak link can drop to 720p alone, and each viewer gets back the "Auto", "1080p" and "720p" choice and the "720p" mark. This time the two qualities are two tracks of one quality each, not simulcast.

**Why:** ticket 17 built two qualities as simulcast and switched them off after the owner's check on Cloudflare (`TWO_QUALITIES` in `src/shared/encoding.ts`; see ticket 17's comments). Both encodes stayed on the hardware encoder, but a viewer on the 720p quality of an H.264 share froze for about half the time, in Chromium and Firefox alike. The webrtc-internals dumps showed the sharer sending 720p steadily while the viewer received packets but no frames, with nothing lost, until a fresh key frame came. Small packets in bursts suggest the media server's padding while it probes for bandwidth to move the viewer up; H.264 receivers lose frames to it and VP8 ones do not. It happened at Auto and at a fixed 720p, with and without `ridNotAvailable`. 1080p, the top quality, never froze: the media server has nothing above it to probe for. A track of one quality has nothing above it either.

Spec: [Encoding and quality](../spec.md#encoding-and-quality). User stories 41 to 43.

UI: the choice and the mark are built (ticket 17) and stay, tested, behind the switch.

Blocked by: 17

Status: wontfix

- [ ] A Chromium screen share publishes two tracks, 1080p60 at 12 Mbps and 720p60 at 4 Mbps, each H.264 baseline on the hardware encoder; a viewer pulls one
- [ ] A viewer's choice of "1080p" or "720p" moves their pull to the other track mid-watch, with the shortest freeze the media server allows
- [ ] "Auto" is graeae's: the viewer's page reads its own statistics and asks for 720p while its link cannot carry 1080p, and for 1080p again once it can; the rule is pure and tested
- [ ] A sharer's weak upload stops the 1080p track first, and every viewer on it moves to 720p
- [ ] The usage count counts each viewer at the track they pull
- [ ] Proven on Cloudflare by the owner: no freezes on either track over a few minutes, read from a webrtc-internals dump

## Comments

**Open questions for triage.**

- Whether per-viewer quality is worth a second track at all. With one quality, a viewer on a weak link pulls the share down for nobody but freezes themselves; the media server cannot step them down.
- Whether the media server pads a track of one quality too. Ticket 17 saw no freezes on the 1080p quality of a simulcast share, which suggests not, but nobody has tried two separate tracks.
- How long a move from one track to the other freezes the picture, against simulcast's switch.
- The ticket 17 switch: whether the instance keeps the simulcast path (`setQuality` with a preferred rid) for anything, or this ticket replaces it.

**2026-11-20: triage for the 0.1 release.** Not in 0.1. Two qualities are switched off (`TWO_QUALITIES`), and the spec, README and CHANGELOG already describe one 1080p60 quality per Chromium screen share, so 0.1 loses nothing it promises. After the release, this starts with an experiment on Cloudflare that answers the open questions above (does the media server pad a track of one quality, and how long does a move between tracks freeze) before anything is built. An agent can run that experiment with two Chromium members on `graeae-test`; only the last check, no freezes on a real game share, needs the owner.

**2026-11-23: H.264 high (build ticket 54).** A Chromium screen share at one quality now offers H.264 high (`6400xx`, any level) when the sharer's browser encodes it in hardware, and baseline otherwise; with two qualities it still offers baseline (`encodingPlan` in `src/shared/encoding.ts`). Bringing two qualities back has to retest high: on simulcast the media server answered it with VP8 (ticket 17). Sent as two tracks of one quality each, high may be possible again, which would keep the better picture with a choice.

**2026-12-24: not to be built as written.** Tried on Cloudflare: a 720p track of its own would work (on a 6 Mbit link, 1,177 of 1,178 frames and no freeze, and the media server does not pad a track of one quality). But every sharer would pay about 4 Mbps of upload for a watcher that two evenings of logs never show. A watcher's weak link gets a line of its own words instead, [A watcher whose connection is too slow](../../road-to-1.0/issues/16-a-watcher-whose-connection-is-too-slow.md), and the switched-off simulcast code goes, [Removing the two qualities](../../road-to-1.0/issues/18-removing-the-two-qualities.md). A track sent only while someone needs it is the form to come back to if weak watchers turn up. Evidence: [The media work put off from 0.1](../../../docs/research/put-off-media-work.md). Decided by the orchestrator of the road to 1.0; the owner's to reopen.
