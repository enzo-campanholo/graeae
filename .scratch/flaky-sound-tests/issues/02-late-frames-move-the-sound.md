# 02: Late frames move the sound when it need not move

Type: task
Status: needs-triage
Blocked by: none

A watched screen share's sound is steered to just after its picture by the picture's own statistic (`soundAfterPicture`, `soundDelay` in `src/app/lib/media/watch-delay.ts`). When frames arrive late that statistic goes wrong, and the sound follows it though the picture has hardly moved. It happens on a busy machine, and should happen in a game's scene cuts. Found by the [diagnosis](../diagnosis.md) behind ticket 01, which changed nothing in the steering. Labels are those of `docs/research/README.md`; the measurements are the diagnosis's, on Linux, Chromium 159, in the loopback.

## Cause

graeae's steering, over a statistic of Chromium's. `jitterBufferDelay` counts from a frame's arrival [source: `video_stream_buffer_controller.cc`], so a late frame is held less and still shown nearly on time. In the worst loaded second frames came 49 ms late, the held time fell 29 ms, and they were shown 9 ms late [measured]. The steering reads that as a sound that has fallen behind, and brings it sooner.

## What a member hears

- **On a machine busy with 8 spinning processes:** the sound was 3 to 52 ms after the picture as shown, against 37 to 51 idle and an aim of 35. At worst it came 32 ms sooner than the aim, for a second or two. It was stretched or squeezed by 23 ms in a second at most, with no gaps [measured, two runs].
- **In a game:** unknown. One CS2 match had 46 episodes of frames over 100 ms late in 300 s (`docs/evidence/windows-2026-11-29.md`), and each should bend the reading the same way [inferred]. No recording has both.
- **With the picture at 250, where graeae keeps it, the model** (`test/steered-watch.ts`) puts the sound 9 ms sooner than its aim at most, however late the frames [inferred: a model]. The sound comes down to its lowest bound, 200, and Chromium leaves a buffer alone up to about 27 ms over its target. So it stops short of the bound.
- **After a gap in the sound, that protection goes** [inferred: a model; no recording has a gap]. A buffer that ran empty fills from below, and stops at the target itself. With the target already at 200 and every second late, the sound then stays 34 ms sooner than its aim until a second on time takes it up. With late seconds only now and then it was back within 15 ms in 5 s. To see it, set `buffer = 60` at second 20 in the model.
- **With the picture at 400** the same happens with no gap, as the sound climbs there from 250: 32 ms sooner. Only `real-media`'s `delay` moves the picture.

By ticket 69's figures the aim lands level with a video file or up to 36 ms after it, so 34 sooner is up to 34 ms early. Early sound is detectable from about 45 ms (BT.1359, for speech), so most people would not notice [inferred].

## Options

| | What it would do | Risk |
|---|---|---|
| Leave it | Nothing. The bounds hold it in every run and in the model | The sound goes on moving by tens of ms in a busy second |
| Take no reading from a second whose picture reading jumps from the last few, as is already done for a stretching sound | The likely shape. With the picture's statistic held steady, loaded runs kept the sound 30 to 49 ms after where the picture was due, against 13 to 58: the most it could gain [measured] | A picture that stays late is followed slowly or never; the sound can be held at a wrong place |
| Raise the lowest bound (`SOUND_UNDER_MOST_MS`, 50) | Less early at worst, after a gap too | Steered on real runs it settled 24–41 under, so much under 50 binds in ordinary use and leaves the sound late |
| Time the picture by when frames are shown (`requestVideoFrameCallback`) | Reads what the member sees | Runs for every frame, only while a tab draws the video; its times against the sound's are unmeasured |

Any change is ticket 69's tuning again: it needs `scripts/real-media/sync-69.ts` on a deployed instance, with late frames, which it has never had.

## To decide

- [ ] Whether it is worth changing before anyone has heard it.
- [ ] If so, first a recording of a real game with both the late frames and the sound's target.
