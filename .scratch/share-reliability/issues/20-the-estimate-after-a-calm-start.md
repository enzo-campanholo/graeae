# The estimate after a calm start

Type: task
Status: ready-for-agent
Blocked by: none
Map: ../map.md

## Question

Does Chrome's upload estimate get stuck low when a share starts calm and then fills with motion, as CS2's menu and then its match did on 28 November? And which change within 12 Mbps lets it reach 12 Mbps quickly once the motion starts? An agent works this out alone, on this server, with `scripts/real-media/`, changing nothing in graeae's code.

This is the first half of [A watcher freezes on a real game](17-a-watcher-freezes-on-a-real-game.md), cause 1. The estimate's logic is the same with OpenH264 in software as with a hardware encoder, so this server can show it. Only the hardware encoder's overshoot, and a real game, need MONSTRAO.

Earlier runs here started in motion. [Measure the upload estimate from this server](11-measure-upload-estimate.md) had the estimate at 19.9 Mbps within 60 to 90 s, and it held through a calm document after that. No run has started calm.

## Agent Brief

**Category:** bug
**Summary:** measure the estimate and the watcher's freezes when a Chromium screen share starts calm and turns to motion, as graeae sends it today and with fix A and fix B; answer with the change that lifts it, or why none does.

**Current behavior (what is expected):**
While the picture is calm, the encoder sends a few Mbps and the estimate settles at about 1.5 times that. graeae's answer has no maximum bitrate, so Chrome caps its probes at 5 Mbps. `contentHint = "motion"` turns off the probing Chrome would do while sending little. When motion starts, growth is slow: +8% a second at best, about 45 kbps a second after a fall (`docs/research/upload-estimate.md`). On 28 November, CS2 on MONSTRAO sat at 5.8 Mbps for 20 minutes of menu, and reached 11.5 Mbps at most in the match.

**Desired behavior (what the answer gives):**
A table per setting, and the setting that brings the estimate to 12 Mbps soonest after motion starts, with no padding or freezes at the watcher that the share does not have today. Or, if none does, why. The answer says what this server could not show, for ticket 17's MONSTRAO run.

**The runs.** Two throwaway members on `graeae-test`: Probe S shares a 1920x1080 window of `content.html`, and Probe W watches it. Both are read every 250 ms through the harness's `eval`. Each run starts on a new media connection and is 2 minutes calm, then 3 minutes of `game`.

- **The calm picture should be like a game's menu**: mostly still, with a little motion, so that the encoder sends 1 to 4 Mbps. `document` sends almost nothing, which is calmer than CS2's menu. Add a `menu` kind to `content.html` if none fits, and say what it sends.
- **Settings**, three starts each:
  1. as today;
  2. `--max-bitrate 12000`;
  3. `--max-bitrate 20000`;
  4. `--content-hint ""` (none);
  5. `--content-hint detail`;
  6. the best maximum with the best hint.
- `--chromium-arg=--webrtc-event-logging=<dir>` on at least one start of settings 1 and 6.

**Record, per start:**
- the estimate, sent and target at the end of the calm part;
- the seconds from the motion's start until the estimate first reaches 12 Mbps, and until sent first reaches 11;
- every fall, with what the event log says it came from;
- `limitedBy` and frames per second sent over the first 60 s of motion;
- at Probe W: freezes, freeze seconds, frames received against decoded, padding received, packets lost and `pli`;
- the key frames sent, and whether each came with a freeze at Probe W: OpenH264's own cadence, if it has one, and how long a key frame's freeze lasts at the calm part's estimate against at 12 Mbps.

**Acceptance criteria:**
- [ ] Every setting has three starts, recorded as above, with a table per setting in the answer.
- [ ] The readings and any event logs are saved under `.logs/` (gitignored) and named in the answer.
- [ ] The answer names the best setting, or says that none helps, with the reason. It also says what this server could not show, for ticket 17.
- [ ] Cleaned up as `docs/agents/issue-tracker.md` says: members removed, processes stopped, scratch branches gone.

**Out of scope:**
- Any change to graeae's code. A fix is decided in ticket 17, after the MONSTRAO run if it is still needed.
- Forcing falls with `tc netem`: ticket 11 did that already.
- Two qualities, the start bitrate (fix C), and any rise above 12 Mbps in what a watcher receives.
