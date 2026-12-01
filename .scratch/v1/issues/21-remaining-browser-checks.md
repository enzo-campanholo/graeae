# Remaining browser checks

Type: task
Status: resolved
Map: ../map.md

## Release follow-up

[Build ticket 65](../../v1-build/issues/65-the-release-checks-on-windows.md) covered Brave, Zen and the launcher stand-in on `graeae-test`. The README and build spec now reflect Brave's pass and Zen's screen-sharing gap. Two qualities stay off because of freezes (build ticket 17). The short-lived relay check passed (build ticket 25); the build spec documents the current sending and receiving renewal paths separately. No prototype rerun is needed for release.

- [x] Check application audio with a real launcher-started game known to be making sound. The stand-in isolated the application's sound, but the real game tried by the agent gave no audible sample. Until this check is recorded, the README leaves real-game audio unverified.

## Question

Does ~~Vivaldi and~~ Brave on Windows 11 ~~each~~ share at 1080p60 with hardware H.264 at its default settings, and does single-application audio work in it and for a game started through a launcher? And does Zen on Windows 11 hold the Firefox row? (Vivaldi dropped and Zen added on 2026-11-20, the owner's decision: see the comment below.)

[Quality proof](13-quality-proof.md) left these untested, at the owner's request. The owner can do it alone with the prototype still deployed as the Worker `graeae-quality-proof` (how to read its log is in Quality proof's handoff comment):

- In ~~Vivaldi, then~~ Brave: share the game's window with audio on, codec "H.264 main/high (hardware)", monitor at 120 Hz, "Frame rate" 120, for 2 minutes with the game moving. Watch it from another browser and listen.
- In any supported browser: share the window of a game started through a launcher that stays running beside it, and say whether the viewer hears only the game.
- In Zen, at the Firefox level (added 2026-11-20): watch a Chrome member's screen share with its audio; share a webcam; share a screen, and check the viewer sees it as video only.

A browser that fails drops from Supported to Limited in [Platform promises](09-platform-promises.md) with its gap named; an audio failure adds a caveat to the spec. A Zen failure names a gap on Zen in the Firefox row. None reopens a decision. When done, ask the owner to run `./run.sh delete`.

This does not block the spec: until it is done the spec marks Brave "Supported, not yet verified" and Zen "not yet verified" in the Firefox row.

## Added by Quality adaptation

[Quality adaptation](22-quality-adaptation.md) decided that a Chromium screen share is sent at two qualities (1080p60 at 12 Mbps and 720p60 at 4 Mbps), on condition that this check passes. The owner does it alone, in the same sitting.

Does Chrome on Windows keep both qualities on the hardware encoder, with the game's frame rate unchanged?

- First the prototype page needs a two-quality option. It does not have one yet: a session adds it on the branch `prototype/quality-proof`, logging the encoder named for each quality in the `send` rows, and the owner runs `./run.sh`.
- Then, in a supported Chromium browser with the monitor at 120 Hz: note the game's fps, share the game's window with two qualities on for 2 minutes with the game moving, and note the fps again. Watch it from another browser.
- Pass: both qualities name a hardware encoder, the 1080p quality holds about 60 fps at about 12 Mbps, the 720p quality holds about 60 fps, and the game's fps does not fall.
- Fail: either quality is software encoded, or the game's fps falls. The spec then says one 1080p60 stream at 12 Mbps for every Chromium screen share, as set out in Quality adaptation's answer.

This proves the point on the owner's RTX 5070 Ti only. Until it is done the spec marks two qualities "decided, not yet verified".

## Added by Relay and credential life

[Relay and credential life](23-relay-and-credential-life.md) set a 12-hour relay credential, renewed at 11 hours by a connection restart for a tab on the relay. Two things it rests on are unmeasured. The prototype page first needs two additions on the branch `prototype/quality-proof`: a credential life the tester can set (1 to 2 minutes), and a "Restart with fresh credential" button on a watch tile.

- Watch a moving share with "Force relay" on and a 2-minute credential, and do nothing. Does the picture stop after expiry, and how long after?
- Same again, but press "Restart with fresh credential" before expiry. Does the picture carry on without a visible blip, and does it survive the old credential's expiry?

If the restart fails or blips badly, the spec says a tab on the relay reconnects once at 11 hours. If expiry does not cut a relay in use, the spec notes it; nothing changes. Neither reopens a decision.

## Comments

**2026-11-20: Vivaldi dropped, Zen added, by the owner's decision for 0.1.0.** Vivaldi is now best effort, untested, so its 1080p60 check is struck above; Brave and the launcher-started game stay. Zen is built on Firefox and joins the Windows Firefox row, marked "not yet verified" until its check passes: watching a Chrome screen share with its audio, sharing a webcam, and a screen share its viewer sees as video only. `scripts/owner-checks.sh` runs all of these on graeae-test rather than the prototype, with Brave as the second member on Windows where Vivaldi was (ids `brave-1080p60`, `launcher-audio`, `zen-watch`, `zen-webcam`, `zen-screen`).

**2026-11-24: run by an agent on MONSTRAO**, on `graeae-test` at `063611c` (`docs/evidence/windows-2026-11-24.md`, through [build ticket 65](../../v1-build/issues/65-the-release-checks-on-windows.md)).
- **Brave 1.100.58 (Chromium 158), at 1080p60: pass.** It shared a game window in hardware (`D3D12VideoEncodeAccelerator`) as H.264 high (`64001f`) at 59.9 fps and 11.2 Mbps, with Application Audio. The watcher got 60 fps, no freezes, and the tone. Brave can lose "not yet verified" in the platform table.
- **A launcher-started application: pass on a stand-in.** A launcher playing 330 Hz started a Chrome app window playing 660 Hz. Sharing that window carried 660 Hz only; 330 Hz stayed at the noise floor whether the launcher played or was muted. One real Steam game (Persona 5 Royal, untouched) gave a live Application Audio track that read 0.0000 for 25 s: the game may simply have been silent. No caveat is needed from the stand-in; the real game is unsettled.
- **Zen 1.24.3b (Gecko 160): watching and webcam pass, screen fails.** `zen-watch`: 59.9 fps, no freezes, the tone heard. `zen-webcam`: H.264 `42001f`, 26.8 fps at the watcher. `zen-screen`: Zen captured the window and published, but its VP9 sender encoded no frames, and the media server refused every pull with `empty_track_error`. The full readings are in build ticket 65's comment. By this ticket's rule, that names a gap on Zen in the Firefox row, unless it is graeae's or Firefox's on Windows, which nobody has checked.

**2026-11-30: resolved with the owner's run** (`scripts/owner-checks.sh`, results in [Owner's verification](25-owners-verification.md#owners-results)). On 2026-11-27 the owner shared a launcher-started game's window from Windows Chrome on `graeae-test`, with the launcher still running. The viewer heard only the game: `launcher-audio` passes. The README's Limits no longer call real-game audio unverified. The owner noted some hitches and blockiness on the viewer's side only. They are in graeae-test's logs and became [A watcher freezes on a real game](../../share-reliability/issues/17-a-watcher-freezes-on-a-real-game.md) and [The upload estimate on a real game](../../share-reliability/issues/18-the-upload-estimate-on-a-real-game.md), both resolved. The other checks here stand as build ticket 65 left them. An owner rerun of Zen's screen share is optional. Left for the owner: delete the prototype with `./run.sh delete` in the worktree `~/.t3/worktrees/graeae/prototype-quality-proof`. It still runs as the Worker `graeae-quality-proof`.
