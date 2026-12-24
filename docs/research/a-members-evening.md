# A member's evening

Researched 2026-12-24, on the built app on the fakes at `1380c6f9` (`feat/road-to-1.0`), in headless
Chromium 159.
[Ticket](../../.scratch/road-to-1.0/issues/02-a-members-evening.md).

## Summary

The ordinary evening is short and clear: one press from the invite to the room, one to watch, one to share
a webcam. What gets in the way is around the edges: a film in fullscreen, a share that ends, and a share
that cannot start.

| # | What gets in a member's way | Size | Verdict |
| --- | --- | --- | --- |
| 1 | The controls never leave the picture: in fullscreen, or after any press on them with the mouse | S | **before 1.0** |
| 2 | "Your webcam share didn't start. Try again." whatever the reason, when trying again cannot help | S | **before 1.0** |
| 3 | With the bar folded, a share that fails to start says nothing at all | S | **before 1.0** |
| 4 | When the share you watch ends, the stage says "No one is sharing yet." | S | **before 1.0** |
| 5 | A friend who opens their old invite link again reaches a dead end, though they are a member | S | **before 1.0** |
| 6 | A watch that fails leaves the stage without a word | S | after |

| Old note | Ruling |
| --- | --- |
| 32: a sign in the rail that a note waits | leave the notes; finding 3 covers what matters |
| 32: a time on "reconnecting" | leave |
| 32: Esc from focus back to the grid | after |
| 32: keys for Share webcam and Watch everything/nothing | leave |
| 32: the bar once the usage budget is used up | after |
| 32: a date on the used-up stage | after |
| 32: the names of the bar's buttons | after |
| 33: kept data; asking ahead | leave |
| 33: no waterfalls | after |
| 74: a button for the back camera | after, as part of choosing a camera |

What a friend would miss, in order: changing what you share without ending it, choosing the camera, and a
share that floats over a game. All three come after 1.0.

Every fix is **[inferred]** from the code: none was tried. How often each thing happens is **[inferred]** too.

## 1. The controls never leave the picture

**In fullscreen.** A watch party puts the film in fullscreen and lets go of the mouse. The pointer is
always over a picture that fills the screen, so the pill of controls stays in its top right corner for the
whole film, and nothing hides the pointer. Everyone who uses fullscreen with a mouse meets it, every time.
**[measured]**: 10 seconds after the last movement the pill's opacity was 1 and the picture's `cursor` was
`auto`. A headless browser draws no pointer, so I did not see the pointer itself.

**In the grid.** Press mute once with the mouse and move away, back to the game on the other monitor. The
pill stays over the corner of the picture until you click somewhere else in graeae. **[measured]**: opacity
0 before the press, 1 five seconds after it with the pointer in the bar.

**Cause.** `StageTile.svelte:310` shows the controls while the picture is hovered, with no time limit;
`:306` shows them on `:focus-within`, which a mouse press satisfies too. The touch rules beside them
already do both right: they hide after 3 seconds, and only `:focus-visible` holds them. **[source]**

**Smallest change.** In fullscreen, hide the pill and the pointer after 3 seconds without movement, and
bring both back on a movement or a key. Never hide the pill while the keyboard's focus is in it or the
volume is held. For a mouse in the grid, use `:has(:focus-visible)` as touch does.

With it, ignore `S` and `[` while a picture is fullscreen. The first time on a device, `S` opens the
screen notice behind the film, where nobody sees it **[measured]**.

**Files.** `StageTile.svelte`, `Room.svelte:410`, `DESIGN.md` (Stage Tile); `test/browser/stage.spec.ts`.
**Size** S. **Risk:** low. **Verdict: before 1.0.** It is on the picture, in the scene the app is for.

## 2. "Try again" when that cannot help

**The scene.** A friend presses Share webcam and said no to the browser once, has no camera plugged in,
or has another program holding it. graeae says "Your webcam share didn't start. Try again." for all three.
Pressing again gives the same line. They have to work out by themselves that it is the browser, the
camera or the other program. Likely on a member's first evening.

**How known.** Chromium gives a name to each: `NotAllowedError` when the member says no and
`NotFoundError` with no camera **[measured]**, `NotReadableError` when the system or another page keeps
the camera ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia#exceptions))
**[doc]**. `room-client.svelte.ts:320` catches them all, logs the error and keeps only the kind of share
**[source]**. The fake webcam cannot fail, so I saw the line for a screen share and not for a webcam.

**Smallest change.** Keep the reason beside `failed` and give each its own words, in both catalogs:

- refused: "Your browser blocks the camera here. Allow it in the address bar, then share again."
- none: "No camera found. Plug one in, then share again."
- held: "The camera didn't start. Close whatever else is using it, then share again."
- anything else, and every other failure of a share: today's line.

**Files.** `room-client.svelte.ts`, `Room.svelte:667`, `en.ts`, `pt-BR.ts`, `types.ts`; the fake client
needs a webcam that can refuse, and a journey each. **Size** S. **Risk:** low. **Verdict: before 1.0.**

## 3. A folded bar says nothing when a share fails

**The scene.** A member keeps the bar folded to give the picture its room, presses Share webcam or Share
screen on the rail, and it fails. The button goes back to rest. No line, no note, and nothing for a screen
reader either. Opening the bar shows the line that was there all along. **[measured]**

Two neighbours with the same cause:

- "Now sharing from your other device." is not shown on the rail either **[measured]**. The share just goes.
- Pressed on the empty stage, a failure is said at the foot of the bar, about 900px from the press at
  1920x953 **[measured]**, though the notice before the picker opens under the press.

**Cause.** `Room.svelte:666` and `:667` draw both lines in the bar's `actions`, which the rail does not
have (`:548`). **[source]**

**Smallest change.** Draw the failure and the hand-over line beside the rail, where `FootPanel` already
puts the screen notice (`place="rail"`), and draw a failure of a press on the stage under the stage's
choices. The quality notes stay out of the rail, as decided. **Files.** `Room.svelte`, `FootPanel.svelte`
or a small sibling, `DESIGN.md`; `test/browser/shares.spec.ts`. **Size** S. **Risk:** low.
**Verdict: before 1.0**, with 2: a better line helps nobody who cannot see it.

## 4. "No one is sharing yet", after an hour of watching

**The scene.** Bia stops, changes window, closes the lid or loses her connection. For whoever watched her
from her icon or with "Watch everything", fullscreen closes and the stage reads "No one is sharing yet.
Share your screen or webcam…". The name of who was sharing is gone and "yet" is untrue, so people ask on
Discord whether graeae broke. Every evening, more than once. **[measured]** for a stop, a closed window, a
lost connection and a removed sharer. If she shares again it reads "You're not watching anything yet."
**[measured]**. Whoever clicked her name is told properly: "Bia isn't sharing anything now." **[measured]**

**Smallest change.** Remember in the tab the last share that left the stage without the viewer letting it
go. While the stage is empty its heading is then "Bia's screen share ended." The line and the choices
under it stay. It clears at the viewer's next choice. "Ended" fits a stop and a dropped connection alike,
and the bar already shows whether Bia is still here.

In the same place, "Only you are sharing." is followed by "Share your screen or webcam, and whoever is
here can watch it." even with both live **[measured]**. With both live, say "Whoever is here can watch."

**Files.** `Room.svelte`, `StageEmpty.svelte:86`, both catalogs, `DESIGN.md` (The Empty Stage). Four
journeys expect the old words: `watching`, `shares`, `stage` and `people.spec.ts`. **Size** S. **Risk:**
low. **Verdict: before 1.0.**

**A question for the owner.** The spec decides that viewers are not carried over when a sharer comes back
after a dropped connection, "since for them the share ended". So a laptop that sleeps for 30 seconds in
the middle of a film leaves everyone a click from the picture that has already come back **[measured]**.
Carrying them over for a minute or two, as a hand-over does, would remove that click. I propose nothing.

## 5. The old invite link

**The scene.** The next evening a friend looks for graeae, and the only link they have is the invite in
Discord. They press it, on the browser it let in: "Nothing here. If someone sent you a link, ask them for
a new one." There is no link on the page **[measured]**. They ask the owner for an invite they do not need, and a
new invite makes a second member. Once or twice for each friend.

**Smallest change.** The spec wants one plain page for every refused address, and it can stay so. Add the
same line for everyone: "Been here before? Go to graeae", linked to `/`. A member lands in their room. A
stranger gets the same page again and learns nothing. Leave it out at `/` itself. **Files.**
`NothingHere.svelte`, both catalogs, `DESIGN.md`; `test/browser/nothing-here.spec.ts` holds the page's
exact words. **Size** S. **Risk:** low. **Verdict: before 1.0.**

## 6. A watch that fails

**The scene.** The media server refuses a watch. The picture's place appears and goes, and the stage says
"You're not watching anything yet." With no answer at all, the loading mark was still turning when I
stopped at 15 seconds, and nothing had been said. **[measured]**, with the answer changed or dropped on its way.

**Smallest change.** Finding 4's heading, with "Bia's screen didn't open. Try again." **Files.** As 4,
and `room-client.svelte.ts:570`. **Size** S. **Verdict: after.** It takes a failure at Cloudflare, and
[what can still break](what-can-still-break.md), finding 1, removes the ways graeae causes it.

## The old notes

**Ticket 32**

- **A sign in the rail that a note waits: leave.** The owner decided there are no notes in the rail (18),
  and what they say (48 fps, software encoding, video only) blocks nothing. Finding 3 is the part that
  leaves a member stuck.
- **A time on "reconnecting": leave.** The mark comes after 10 seconds of silence and the member is gone
  at 30, so it lasts about 20 seconds. In two runs the share left the stage 26 and 29 seconds after the cut **[measured]**.
- **Esc from focus back to the grid: after, S.** Esc does nothing there today **[measured]**. One click
  on the focused picture does the same, so nobody is stuck. Esc must still leave fullscreen first.
- **Keys for Share webcam and Watch everything/nothing: leave.** Each is one click already. A single key
  that puts your face live by accident costs more than it saves.
- **The bar once the usage budget is used up: after, S.** The icons and shortcuts still look ready, and a
  press does nothing **[measured]**. The stage beside them gives the reason, on a rare night. Turn them off
  (`aria-disabled`) while it lasts.
- **A date on the used-up stage: after, S.** "Until the month resets" leaves out the one thing a member
  would ask. The room does not receive the date, so it must go into the socket's usage state.
- **The names of the bar's buttons: after, S.** A row is still named "Leo", a pressed or unpressed
  button, where the rail says "Follow Leo" **[measured]**. The words exist (`room.bar.follow`). The journeys
  that find rows by name change with it.

**Ticket 33.** `GRAEAE_PERF_RTT=60 pnpm perf`, three times, and once at 0. The machine was busy with other
agents (load 3.6 to 7.7 on 8 cores where I noted it), so the times may be high. **[measured]**

| Move | Three runs at 60ms | At 0ms |
| --- | --- | --- |
| Between the owner's sections | 62–155ms | 69–116ms |
| The room to "You" | 142–145ms | 93ms |
| The room to the owner page | 256–264ms | 154ms |
| The list to a room | 231–605ms, flashed once | 105–247ms |
| A new tab on the room | 394–470ms | 298ms |
| A new tab on `/owner` | 542–737ms, flashed 3 of 3 | 469ms |
| A new tab on `/you` | 427–509ms, flashed 3 of 3 | 460ms |

All 20 moves were clean at 0ms. At 60ms the command failed each time, with 3 or 4 of the 20 moves flashing;
ticket 33 had none at 60ms. Setup to the room flashed twice, and the list to the owner page once. I cannot tell the machine's load from a real slowdown **[unverified]**: run it once on a
quiet machine before 1.0.

- **Kept data: leave.** Inside a room, moves take under 270ms at 60ms. The list is slower, and members make
  few moves: they sit in a room.
- **No waterfalls: after, S.** `/owner` in a new tab asks who you are before it asks for its list
  (`Owner.svelte:68`) **[source]**. It flashed every time, and it is the owner's alone.
- **Asking ahead: leave.** It saves part of a round trip on moves that are already short.

**Ticket 74**

- **A button for the back camera: after**, as part of choosing a camera, below.

## What a friend would miss

1. **Changing what you share. M, after 1.0, first in line.** *The watch party: the next film is in another
   window.* Today it is Stop, Share, and the picker. Everyone who watched from the icon or "Watch everything"
   drops out of fullscreen and must press again, and focus and mute are lost **[measured]**. A shared tab is spared: Chrome shows
   "Share this tab instead" unless a page asks it not to, and graeae does not
   ([Chromium source](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/third_party/blink/renderer/modules/mediastream/user_media_request.cc),
   `surfaceSwitching`) **[source]**. A "Change" beside Stop could reuse the hand-over, which already puts
   a new share live and moves its viewers. It is refused within one tab today (`shares.ts:713`)
   **[source]**. After, because for a moment two screens are encoded at once, and that needs a real
   Windows machine with a game to judge.
2. **Choosing the camera. M, after.** *A quick look at a friend's webcam.* graeae takes whichever camera
   the browser gives, and offers no other: a phone's front one, or a virtual one on a desktop. A switch
   on your own webcam's unit, only when there is more than one, would serve both. On a desktop the
   browser's own camera setting is a way round it **[inferred]**.
3. **A share that floats over a game. M, after.** *Someone in a game watches a friend's webcam, on one
   monitor.* A picture-in-picture button on a tile. Whether it stays over a game in exclusive fullscreen
   is **[unverified]**, and that decides whether it is worth building.

I found no fourth worth naming. Notifications when someone goes live are what a friend would ask for
next, and the spec puts them out of scope.

## Looked at and found sound

**[measured]** in the run, unless said otherwise.

- **Arriving.** From the link to the room in 2 seconds and one press. The first screen share asks once;
  later ones go straight to the picker. A picker closed without a choice says nothing, rightly.
- **Three shares, one turned down.** Mute reads in the caption. A share that starts later waits in the bar.
- **Dropping out.** The picture stays while the sharer reconnects, and their share starts again by itself.
- **Reloading.** A reload empties the stage and ends your own shares, as the spec decides; one press watches again.
- **The usage budget** at 80% (the owner alone), 95% and used up: the words are right, and shares stay live.
- **Being removed.** "Nothing here" in under 0.1 seconds.
- **Two rooms and two tabs.** The list is live, and the hand-over offer is clear.
- **"You", the light theme, Portuguese and the phone.** Nothing cut, wrong or out of place in the shots I
  looked at.

## Not checked

- Real pictures, sound, capture prompts and pickers. The fakes have none, and no Windows machine was used.
- A real phone. An emulated one only.
- A camera held by another program. This machine has no camera.
- The pointer in fullscreen on a real screen.

## How to repeat it

Three Playwright scripts, kept out of the repo, start `vite preview` on the fake-media build with an empty
instance and drive it as `test/browser/app.ts` does. Copies, the screenshots and the four timing runs are
in `.review/evening/`, on this machine only. Run one with
`bash scripts/shell.sh "bash scripts/heavy.sh 'node .review/evening/one.mjs'"`.

- **1:** watch a screen, press Fullscreen, wait 10 seconds and read `.controls`' opacity; in the grid,
  press Mute, move to the bar and read it again.
- **2:** call `getUserMedia({ video: true })` with no camera, then with
  `--use-fake-device-for-media-stream` and no permission.
- **3:** fold the bar and make `graeaeFakeMedia.picker` a getter that throws `NotReadableError`.
- **4:** watch from the icon, then press Stop on the sharer's page, call `graeaeFakeMedia.endScreen()`, or
  cut the sharer's socket.
- **5:** open an invite again in the browser that used it.
- **6:** answer the page's `watch` with `pull-refused`, or not at all, through `routeWebSocket`.
