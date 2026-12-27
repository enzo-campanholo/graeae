# Changelog

Each release is a git tag, newest first. To update, follow [Updating](INSTALL.md#updating) in the install guide.

A release that needs something done by hand, beyond checking out its tag and running `pnpm run deploy`, starts its entry with a **Manual step** line saying exactly what to do and when. Read every entry between your release and the new one: a manual step in a release you skip still applies.

Changes to stored data are applied by the instance itself and need no manual step. Going back to an older release is not supported.

## Unreleased

- Each room has a leaderboard of the dinosaur game. At the end of a run it shows the best run of each member with access to the room, in the game's own pixel lettering; a new best of yours flashes, and reaches everyone in the room at once. It starts empty: the high score a browser has kept so far is not on it.
- graeae can be deployed from the browser alone, with a "Deploy to Cloudflare" button in the [README](README.md#deploying), and updated by editing a file on github.com. The command line works as before.
- The full steps to deploy, update and look after an instance moved from the README to [INSTALL.md](INSTALL.md).
- A connection that drops in the second after you press Share or Watch no longer leaves you needing a reload:
  - A share that said "didn't start" starts when you press again. It used to say "Starting…" for ever.
  - A share the others saw as live while nothing was being sent ends once your page is back, and you can start it again. It used to say it was live from another tab, which was the same one.
  - A share you watch no longer stays black, and the next one you pick plays. The page fetches your pictures again on a new connection, which takes a second or two. The same goes for when Cloudflare's media server fails at that moment.
- When Cloudflare's media server fails to close a share, or takes long over it, you can share again at once. A member you remove meanwhile is still cut off at once, and someone who left is not shown as here again after an update.
- A member removed while sharing has their camera and screen capture turned off at once. Before, the room stopped receiving them, but the member's browser kept capturing until they closed the tab. The same goes for a room you leave just as a share starts.
- Forgetting a device also ends the "Add a device" links its member has not used yet. So does letting them back in, and so does the setup secret for the owner's. Before, a link kept from a lost or stolen browser could sign it back in for up to 10 minutes. A link made afterwards works.
- A request far larger than any the app sends is refused without being read. Before, a stranger could make the instance hold all of one in memory, which might have restarted the room for everyone.
- "Nothing here" links to graeae. If you open the invite you joined with, one press takes you to your room, and you don't need a new invite.
- A new instance asks its owner for a display name with the setup secret, so friends don't meet someone called "Owner". Left empty, or set up with `/setup#<secret>`, it is "Owner" as before, and the You page changes it. Getting back in with the secret renames nobody.
- The owner page names the release your instance runs, at the foot of its navigation, and links to graeae's releases, where the newest is first. graeae itself asks GitHub nothing.
- Where a secret needs fixing, the setup page now says to press Rotate, as Cloudflare's dashboard does.
- In fullscreen, the controls and the pointer leave the picture after 3 seconds without a movement, and come back with a movement or a key. Beside a game, pressing Mute with the mouse no longer leaves the controls over the picture until you click somewhere else.
- When your webcam doesn't start, graeae says why: the browser isn't allowed to use it, there is none, or another program may be using it. A system that refuses the browser the camera or the screen is named too. Before, all of them said "Try again", as closing the browser's question without an answer still does.
- While your webcam is live you can switch cameras, if you have more than one: a button beside Stop takes the other one, lists them by name when there are more, and on a phone goes between front and back. Whoever is watching keeps watching. graeae remembers your choice on that device, and says so when that camera isn't connected and another one starts in its place.
- You can change what your live screen share shows without stopping it, say to the window with the next film: the two arrows beside Stop open the browser's picker again. Whoever is watching stays in fullscreen, focus and mute, and the sound follows what you pick. A share that started without sound still can't send any later, and says so.
- When the last share you watch ends, the stage says whose it was: "Bia's screen share ended." It used to say "No one is sharing yet." A share that doesn't open, or brings no picture within 15 seconds of its turn, is named too, to pick again. With your screen and webcam both live, the stage no longer asks you to share.
- With the bar folded, a share that didn't start is said beside the rail, and one you started from the empty stage is said right under its button. "Now sharing from your other device." shows there too. Before, a folded bar said nothing.
- `Esc` goes from a focused share back to all of them. It still leaves fullscreen first, and closes a panel or a menu before that.
- When the month's usage budget runs out, the stage says which day watching comes back. The bar's icons that would watch something are dimmed until then. They used to look ready and do nothing.
- A screen reader reads a name in the bar as "Follow Bia", so it says what pressing it does.
- `S` and `[` do nothing while a picture is fullscreen. `S` could open the notice before the picker behind the film, where nobody saw it.
- The [install guide](INSTALL.md) says how to make the setup secret in the browser, how to change your instance's address before you share it, how to have GitHub tell you about new releases, and how to check a secret you changed. After changing the TURN key, delete the old one the next day, not at once.
- A page opened just after a deploy gets its styles and scripts. While a new version was spreading, one could load without them until it was reloaded.

No manual step.

## v0.1.3 (2026-12-23)

The room on a phone, and a setup page that asks for the secret. The instance's stored data is as in v0.1.2.

- `pnpm run deploy` works on Windows with pnpm set up by `corepack enable pnpm`, as the README says to. It used to stop before building, with no reason given or with a `TypeError`. A program the deploy cannot start is now named, with its error code.
- The room has a phone layout. It is best effort, tested in an emulated phone only.
  - In a window under 640px wide the stage is at the top and stays in view while the people scroll under it. There is no folded bar there.
  - On a touch screen a tap on a picture shows its controls, and they hide again by themselves. Everything in the room is big enough for a finger.
  - "Share screen" is offered only where the browser can capture a screen, and the volume slider only where a page can set the volume.
  - Fullscreen works on an iPhone, from Safari 17 on, by filling the window with the picture. An older one has no button for it.
  - The screen stays on while you watch or share on a touch screen.
- A webcam held upright, as a phone's is, is sent at 720x1280. It used to go out 405 wide.
- A new instance asks for its setup secret. Until it has an owner, every address leads to `/setup`, with one field for the secret, so there is no address to put together by hand. A wrong secret says so, and so does an instance whose own secret is missing or too short. `/setup#<secret>` still works, and once there is an owner a refused address says "Nothing here", as before.
- Setup checks the media server's and the relay's secrets with Cloudflare and names a pair it refuses, with where to fix it and a "Check again" button. It waits about 3 seconds for the answer, then goes on. Before, a wrong one showed only as shares that never start.
- Spaces around a pasted setup secret are ignored.

No manual step.

## v0.1.2 (2026-12-22)

A game for the empty stage. Only the pages change: the instance and its stored data are as in v0.1.1.

- "Surprise me" on the empty stage, or Space, opens Chromium's dinosaur game in the choices' place, with its sounds, its night and your highest score kept in the browser.
  - A share that goes live leaves the run alone, and is offered once it is over.
  - Esc closes it. Space opens it only while the one-key shortcuts on the You page are on.
  - Its code loads when it is first opened, so the room opens as quickly as before.
  - The game is under Chromium's BSD 3-clause licence, which ships beside it. The rest of graeae stays 0BSD.
- Dependencies are updated, which clears two security advisories in the tools that build and test graeae.

No manual step.

## v0.1.1 (2026-12-14)

A pass over the whole interface, with the same features. Only the pages change: the instance and its stored data are as in v0.1.0.

- Colours hold WCAG 2.2 AA contrast in both themes, with a stronger set when the system asks for more contrast, and Windows High Contrast draws every control's edge. Fields and unticked boxes show their edge.
- Every word, in English and Brazilian Portuguese, was rewritten. Errors carry an icon and say what to do next, and forms say what they need instead of keeping their button off.
- A type scale in rem, so text follows the browser's size. Long names wrap or shorten cleanly, numbers line up, and addresses and codes are set in mono.
- Keyboard and screen readers: every control has a name, the focus ring is always visible, dialogs take and give back the focus, and changes in the room are announced. The room's one-key shortcuts can be turned off on the You page.
- Motion has exact timings. Under reduced motion nothing moves or grows, and what arrives only fades in.
- Narrow windows, and 400% zoom, reflow instead of squeezing: the bar goes above the stage, and the owner page's navigation above its section.
- Three pieces are redrawn:
  - The empty stage's choices are rows like the bar's.
  - The list of rooms sits on one panel, each room's live count beside its name.
  - Each of your shares at the bar's foot is one unit with its preview, who is watching, Stop and its notes, ruled off from each other. The bar's share button gives way to the share once it is live.
- A watched share icon, and the watch choice in use, sit on a plain pill with no outline. Watching shows by how much lighter (dark) or darker (light) the icon is, not by colour alone, and the outline comes back only under more contrast. Light's watched icon is a deep petrol, and dark's cyan is a step brighter, in the favicon too.

No manual step.

## v0.1.0 (2026-12-04)

The first release.

- One instance per Cloudflare account, on the free plan, configured by five secrets and the setup secret's address.
- Permanent rooms, single-use invites, and devices remembered for 400 days from their last visit.
- Screen shares at 1080p60 in hardware H.264 with screen audio, and webcam shares at 720p30, through Cloudflare's media server with the relay offered.
- The owner page: people and their access, invites, rooms, and usage with the usage budget, its warnings and its stop.
- English and Brazilian Portuguese, following the browser's language, with a choice on the You page.
- 3 days of logs in the owner's Workers Logs, from the instance and from every page, for debugging.

No manual step: this is a first deploy, so follow [Deploying](README.md#deploying).
