# Critique: decided, do not raise

The owner ruled on these on 2026-11-18, in a grilling before the second critique pass (ticket 32). Each one stays as built. Drop any finding that asks to change one of them. Each line gives the call, then the reason it stays.

## Ticket 28's taste calls

- **A short last row of tiles centred under the rows above.** A short row centred under packed rows reads as one group of pictures; the stage is not a table, so column alignment gives way.
- **"Screen live" resting as a secondary (raised, muted, not dimmed), like "Webcam live".** A live share is a state, not an action. Both live states rest alike, and "one filled button per surface" means at most one, so a room with none is fine.
- **The owner page's content column (`--owner`, 1000px since ticket 34) centred in its panel.** The owner page reads as a centred settings column, like the plain pages and Linear's preferences. Reconfirmed in ticket 36, shown beside a column by the navigation and one that fills the panel. (Whether the member panel's weight balances the list at 1920 is still open to critique.)

## The stage's tiles

- **Every tile is a 16:9 frame, with the picture letterboxed inside (`object-contain`), not sized to the picture's own shape.** Even frames keep the grid calm and still, and a picture limited by height loses nothing to the letterbox. A portrait window or a 4:3 webcam with bars is intended.

## Earlier tickets' choices

- **06: a reconnecting member gets a dim "· reconnecting" and a breathing avatar, with no colour.** Reconnecting is someone else's state, not a warning to you. Grey words and a slow breath say it without alarm.
- **08: the Rooms section shows addresses without the scheme.** The shown address drops the scheme to stay one quiet line; the copy button copies it whole.
- **08: a new room gives access to the owner alone.** A new room is private until the owner grants it, and the line under "Create room" says so.
- **09: a member unticked from their only room stays a member with no room.** Removal from graeae is only ever chosen, never a side effect of a tick.
- **09: the removal modal for an absent member leaves out "within about 2 seconds".** Nothing is cut off, so no time is promised.
- **09: the confirm's Remove rests in the stop tint, unlike Stop and Forget.** The tint marks the one action that can't be undone, in a dialog that exists for it. Cancel holds the focus.
- **14: "Webcams" and "Everything" replace the stage rather than add to it.** A shortcut lands on a known stage, not a sum.
- **14: clicking a name that shares nothing follows that member and empties the stage.** Following is about a person. The empty stage says what will show.
- **14: clicking the followed name again does not unfollow.** The name only ever goes somewhere. "Nothing", another name or an icon ends following.
- **14: the column table (1; 2 up to four; 3 up to six; 4 beyond) stays as the spec fixes it.** The spec fixes the table, and the 1080p promise is measured against it.
- **16: the volume is kept per member on the device, and mute is forgotten with the watch.** A volume is a standing taste. A mute belongs to the moment, and a kept one would silence a share without a word.
- **16: "Hear only" is an action, not a mode.** Nothing is turned down by itself, and the same button undoes it.
- **16: a muted share's caption reads "screen · muted".** The sound's state reads from the caption at rest.
- **16: a webcam's caption stays "webcam", with no "· video only".** Webcams never carry sound, so nothing needs saying.
- **18: a dismissed note comes back only after it goes away by itself and later holds again.** It returns only as a new occurrence, so it never nags.
- **18: notes are grey, not amber, and there are none in the rail.** Notes block nothing, and amber means a warning. They live under the previews, which the rail does not have.
- **24: viewers click again once watching is allowed.** A raised budget never restarts watching by itself, so an idle tab spends nothing.
- **24: the owner's 80% usage strip sits in the room.** It is the one owner-only thing in the room, because a surprise bill is what the product promises never to cause.
- **40: the watch shortcuts are three icons in the "Here" heading, named only by their tooltips.** The owner chose them over words on 2026-11-19, knowing the cost: they take no row, sit over the share icons they act on, and the lit one says what the stage holds. If too many people find them unclear, ticket 40's option E (one slim "Watch Webcams / Everything / Nothing" track under your own row, lit the same way) is the agreed replacement, not a new round.
- **41: Share screen shows its S only in its tooltip, not in the button.** The owner chose this on 2026-11-19 over a key slot at the button's edge and an underlined s. The key inside pushed the label off centre beside "Share webcam", and no slot fits in the 147px button. The tooltip still shows the key, so keyed actions show their keys.
- **42: the empty stage offers sharing as large choices, beside the bar's own share buttons, and with shares live a large choice per share.** The owner chose this on 2026-11-19 over the stage's own shape (a frame where each share would sit) and a lobby of cards by person, knowing the cost: the stage repeats the bar's share buttons and share icons in a larger form. Someone sharing nothing is probably about to share, so the offer sits where they look. The choices are raised, not filled, so the bar's Share screen stays the room's one filled button, and the screen notice or hand-over offer a choice asks opens under it, where the click was.
- **43: the room's name heads the bar under a row of its own for the tools, at the headline step.** The owner chose this on 2026-11-19 over a path ("Rooms / The den") and a switcher of rooms, since most members have one room and nobody needs to switch between rooms fast. The cost: the people start 32px lower (64px under a two-line name), and the tools' row is sparse, with nothing between its two ends (most of all for a member with one room, and on the owner page, whose house stands alone). If the gap still reads as odd once used, a shorter tools row (on the room and the owner page alike) is the next thing to try, not a new round.

## The room on a phone (23 December 2026)

Ticket 74. Desktop is what graeae is designed for first; these are for the room under 40rem or under a finger.

- **Under 40rem the stage comes first, and there is no rail.** The picture is what someone opens the room on a phone for. Starting with the rail instead was one line of code, but it leaves the picture 294px wide rather than 350, and its names show only in tooltips, which a finger does not open.
- **The keyboard still reaches the bar first there, though the stage is above it.** Turning a phone crosses 40rem, and a picture moved in the document restarts, so the stage moves by CSS alone. "Skip to the stage" covers the difference.
- **A tile's controls are hidden until a tap.** On two small pictures side by side they covered a sixth of each. The tap that shows them never presses one.
- **On a small picture a finger gets Focus, Fullscreen and Stop alone.** The sound and the quality choice come with Focus.
- **Nothing says why "Share screen" is missing where the browser cannot capture a screen.** It is not a fault, and nothing the member can mend.
- **Fullscreen on an iPhone fills the window, not the screen.** The iPhone's own video player (`webkitEnterFullscreen`) would fill the screen, but one project reports a black picture from it with live video, and nobody here would see it happen.
- **Nothing checks for "iPhone" or "Android".** Layout follows the window, touch follows the pointer, and each ability is asked of the browser. A check by name would already be wrong for screen capture since iOS 27.
- **An upright camera sits between bars.** Every tile stays 16:9, as above.
- **The promise for phones stays at best effort.** Nobody has yet watched on a phone where the logs could show how it went.

## The dino game (22 December 2026)

- **Chromium's dinosaur game sits on the empty stage, behind "Surprise me" and Space.** The owner asked for it, and for the real game rather than a copy. It takes the whole stage, chosen over a strip under the choices and a tile.
- **Its night turns the whole stage to the other theme, to white in dark mode too.** The owner chose to let the flip happen. It is the game's own, it lasts 12 seconds of play, and only someone who got to 700 points sees it.
- **Its keys are drawn as keys, one of them inside a row.** The owner turned down two lines of text ("Or press Space for a surprise", "Space to jump…") for keys that belong to the design. The row starts its label at the left, so ticket 41's reason against a key in a button does not hold there.
- **A share going live does not interrupt a run.** The bar already shows it, and the stage offers it at game over.
- **Its leaderboard is in the game's own pixel lettering, over the game** (24 December 2026). The owner turned down a list in the app's type beside the keys: it did not fit, and the words by the name were noise. They chose this from four rounds of pictures, though it breaks the rule of two typefaces, because it is read with the game's own score and "GAME OVER". Nothing else in the app may use it.
