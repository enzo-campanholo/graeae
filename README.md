<a href="https://0rwx.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/NamtaoProductions/0rwx.com/108078203f642cdfc03fdfdc98a0cdc1561e8fa3/static/AI-X-dark.svg">
    <img align="right" src="https://raw.githubusercontent.com/NamtaoProductions/0rwx.com/108078203f642cdfc03fdfdc98a0cdc1561e8fa3/static/AI-X-light.svg" width="40" height="40" alt="AI:X (Execute)">
  </picture>
</a>
<img src="assets/icon.svg" width="64" height="64" alt="">

# graeae

[Português (Brasil)](README.pt-BR.md)

A private, self-hosted web app for a small group of friends to share screens and webcams alongside Discord.

I built graeae to get around Discord's screen-sharing ban in Brazil. Even if sharing returns behind account verification, graeae lets friends share screens and webcams without handing over documents or a face scan.

graeae is meant to run beside Discord, not replace it. Discord keeps the voice and text chat; graeae never touches a microphone. It is free software under the [0BSD licence](LICENSE), easy to deploy to your own Cloudflare account, and shares screens at higher quality than Discord.

![A graeae room with two shared screens and a webcam on the stage, and the room's members on the left](assets/screenshots/room.png)

![Focusing one shared screen while the other watched shares sit in a strip below it](assets/screenshots/room-focus.png)

## What it does

- **Higher quality than Discord.** Screen shares run at 1080p60 in hardware H.264 up to 12 Mbps, with the shared tab or application's sound. Webcams run at 720p30.
- **Watch more than one share at once.** Several friends can share screens and webcams at the same time. Each member picks which shares to watch, sets each share's volume on its own, or focuses one share while the rest sit in a strip below it.
- **No accounts, no logins, nothing to install.** Friends open a single-use invite link in their browser and are remembered as a device for 400 days from their last visit. Chat link previews do not use up the invite.
- **Permanent rooms.** Rooms stay open with fixed addresses and keep working when the owner is not around.
- **Private and self-hosted.** One person, the **owner**, deploys an **instance** to their own Cloudflare account in about half an hour, with five secrets and no server to maintain. Every share goes through Cloudflare's media server in that account. Strangers who open any address see only "Nothing here".
- **Expected cost: $0.** It runs on Cloudflare's free Workers plan plus 1,000 GB a month of included media traffic. graeae counts what members watch and stops all watching when the monthly usage budget runs out.
- **English and Brazilian Portuguese**, plus dark and light themes.

---

- [Cost](#cost)
- [Limits](#limits)
- [Platforms](#platforms)
- [Deploying](#deploying)
- [Updating](#updating)
- [Licence and no support](#licence-and-no-support)
- [Working on graeae](#working-on-graeae)

## Cost

- **Expected cost: $0.** The instance runs on Cloudflare's free Workers plan, and Cloudflare's media server and relay include 1,000 GB a month.
- **Cloudflare requires a card on file** before it turns on Realtime, the product that holds the media server and the relay.
- **The media server and the relay share the 1,000 GB.** Past it, Cloudflare charges $0.05 per GB, billed to the card automatically. Only what Cloudflare sends out counts; what members send in is free.
- **The usage budget defaults to 1,000 GB**, matching Cloudflare's included allowance. The owner sets it on the owner page, under Usage, with its dollar cost shown beside it. When usage reaches it, all watching stops until the month resets or you raise it. Shares stay live. Browsers report what they receive once a minute, so the count, its warnings and the stop run up to a minute behind.
- **The usage budget bounds what members watch, not the whole bill.** Relay traffic graeae never sees, such as a removed device using an unexpired relay credential, is not counted. **Set a budget alert in Cloudflare.** In the dashboard, go to Manage Account › Billing › Billable Usage and select **Create budget alert**. It emails you once a billing period when the account's usage-based spend passes the figure you set. It does not stop anything.
- **The usage count reads a little above Cloudflare's.** graeae counts the bytes each browser reports receiving. On a real 2 GB session the browsers' totals read 7.9% above Cloudflare's own figure, since browsers count packet overhead that Cloudflare leaves out. Watching through the relay is counted twice. Cloudflare says it bills relayed media once, so that reads well above the bill, but one session on the relay showed Cloudflare's media server sending more than the browser received, and Cloudflare's billing shows the media server and the relay as one figure, so it cannot tell which of the two it charges. The doubling stays: it errs high, the safe side for a budget.

What the 1,000 GB buys, by the estimate graeae was designed to: 30 hours a month with one screen and one webcam live, each watched by three people, comes to about 550 GB. A heavy night of four screens and four webcams, each watched by three, uses about 73 GB an hour.

## Limits

- Designed for a group of about 4 to 6, with at most 8 members present in one room at once. Access lists and the number of rooms are not limited.
- Four screens live at once at 1080p60 is the aim, but the load on a viewer's machine of decoding three or four game shares has not been measured.
- Plan on at least 20 Mbps of upload to share a screen at 1080p60. The browser adapts to a weaker connection; graeae does not switch the share to 720p or warn about low upload speed.
- Plan on about 15 Mbps of download for each 1080p60 screen share you watch. A slower connection freezes the picture instead of lowering its quality.
- A shared game window carries only that game's audio, even with its launcher running beside it. This was checked once, with one game and launcher on Windows Chrome.
- Hardware encoding at 1080p60 has been proven on two recent NVIDIA graphics cards only. The effect of sharing on a game is unmeasured on a weaker machine.
- **The 144 Hz caveat:** on Windows, a sharer whose monitor runs at 144 Hz gets 48 fps instead of 60, until Chrome's fix for it ships. graeae notices and tells the sharer; setting the monitor to 120 Hz gives 60.
- On mobile data, one 1080p60 screen share can use about 5.4 GB an hour, sent or watched (12 Mbps).
- No voice or text chat, no recording.
- No export and no backup of an instance's data.
- The instance runs on Cloudflare's free plan, as one Durable Object. A busy evening uses a small part of its daily allowances (about 11% of the rows written for ten tabs over eight hours). A second instance on the same account shares those allowances.

## Platforms

Three levels. **Supported**: the targets hold, and a failure is a bug. **Limited**: it works, with named gaps that are not bugs. **Best effort**: never blocked, never tested on the real thing, no fix promised.

| Platform | Level | Watching | Sharing |
|---|---|---|---|
| Windows 11, current stable Chrome, Helium or Brave | Supported | Everything, with screen audio | Screen at 1080p60, webcam at 720p30, screen audio |
| Windows 11, current stable Firefox | Limited | Everything, with screen audio | Webcam. Screen is video only, with no quality promise; sending a screen share on Windows has not been verified |
| Windows 11, current stable Zen | Limited | Everything, with screen audio | Webcam. Screen sharing is video only and may send no picture; use Chromium to share a screen |
| Linux, current stable Chromium | Limited | Everything, with screen audio | A tab with its audio; a window or whole screen as video only; a webcam. No quality promise |
| Phones | Best effort | Whatever the browser can do | The webcam. The screen only where the browser can capture one |
| Everything else | Best effort, untested | Whatever the browser can do | Whatever the browser can do |

"Everything else" is untested: macOS in any browser, Vivaldi, Edge, Opera and other Chromium browsers, Firefox and Zen off Windows, Windows 10, and tablets. The room has a layout for phones, tested only in a desktop browser that imitates one. graeae never checks the operating system and never blocks a browser. The 144 Hz caveat under [Limits](#limits) applies to the Supported level.

## Deploying

From an empty Cloudflare account to a working instance takes about half an hour, all in your browser. You need a Cloudflare account with a card, a free [GitHub](https://github.com/signup) account and a password manager.

**First time? Follow the [full guide](INSTALL.md).** It explains each step and what to do when one fails. In short:

1. In the Cloudflare dashboard, turn on **Realtime**. Create a [media server application](https://dash.cloudflare.com/?to=/:account/realtime/sfu) and a [TURN key](https://dash.cloudflare.com/?to=/:account/realtime/turn), and copy the two values each one gives you.
2. Press the button below. Fill in the form with those four values and a setup secret: 64 letters and numbers, kept in your password manager. If it cannot make one that long, [Bitwarden's free generator](https://bitwarden.com/password-generator/) can. graeae refuses one under 32 characters.
3. When the build ends, open your instance's address, paste the setup secret and type the name your friends will see.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/enzo-campanholo/graeae/tree/main/deploy)

You can also deploy [on the command line](INSTALL.md#on-the-command-line).

## Updating

Nothing updates by itself. The guide has the steps for:

- [hearing about new releases](INSTALL.md#6-hear-about-new-releases)
- [updating to a new release](INSTALL.md#updating)
- [getting back in as the owner](INSTALL.md#getting-back-in-as-the-owner)
- [changing a secret](INSTALL.md#rotating-a-secret)
- [deleting an instance](INSTALL.md#deleting-an-instance)

## Licence and no support

graeae is released under the [0BSD licence](LICENSE): do anything you like with it. It comes with **no warranty** of any kind, and **no promise of support**. Issues and pull requests are open, but they may go unanswered. You run your instance, and answer for its bill, yourself.

One part is not graeae's: the dinosaur game on the empty stage is Chromium's, Copyright The Chromium Authors, under the [BSD 3-clause licence](src/app/lib/dino/chromium/LICENSE.txt) in its folder. Keep that notice with it if you pass graeae on.

Changes from release to release are in [CHANGELOG.md](CHANGELOG.md).

## Working on graeae

Development notes for contributors are in [CLAUDE.md](CLAUDE.md), the terms the code uses in [GLOSSARY.md](GLOSSARY.md), and the decisions behind it in [docs/adr](docs/adr). In short:

- `pnpm dev:fake-media` runs the whole app locally on fake media, with the five secrets in a git-ignored `.dev.vars` (any values; a setup secret of 32 characters or more). `pnpm dev` runs it on the real media server, so sharing needs real secrets there.
- `pnpm test` builds a test version and runs every test on the fakes; nothing automated talks to Cloudflare. `pnpm typecheck` and `pnpm lint` check the rest.
