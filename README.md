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
- [Looking after an instance](#looking-after-an-instance)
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
- A shared game window carries only that game's audio, even with its launcher running beside it. This was checked once, with one game and launcher on Windows Chrome.
- Hardware encoding at 1080p60 has been proven on two recent NVIDIA graphics cards only. The effect of sharing on a game is unmeasured on a weaker machine.
- **The 144 Hz caveat:** on Windows, a sharer whose monitor runs at 144 Hz gets 48 fps instead of 60, until Chrome's fix for it ships. graeae notices and tells the sharer; setting the monitor to 120 Hz gives 60.
- On mobile data, one 1080p60 screen share can use about 5.4 GB an hour, sent or watched (12 Mbps).
- No voice or text chat, no recording.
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

From an empty Cloudflare account to a working instance takes about half an hour. Everything you choose later (rooms, invites, the usage budget, the reset day) is set in the app; the only configuration is five secrets.

There are two ways, and both give the same instance: [in your browser](#in-your-browser), with nothing to install, or [on the command line](#on-the-command-line).

### In your browser

You need:

- a Cloudflare account with a card;
- a [GitHub](https://github.com/signup) account, free. (Cloudflare takes a GitLab account too, but graeae has not been tried with one.) Cloudflare puts a small repository in it, which holds the script that deploys graeae and none of your secrets;
- a password manager, or another safe place for one long secret.

#### 1. Get the media values

Sign up at [dash.cloudflare.com](https://dash.cloudflare.com) if you have no account. Keep the four values you copy here at hand for the next step.

1. **Add a card and turn on Realtime.** Open **Realtime** in the dashboard. Cloudflare asks for a card before Realtime can be used.
2. **Create a media server application.** Go to [**Realtime › Serverless SFU**](https://dash.cloudflare.com/?to=/:account/realtime/sfu) and create an application. Copy its **App ID** and **App Secret**.
3. **Create a relay key.** Go to [**Realtime › TURN**](https://dash.cloudflare.com/?to=/:account/realtime/turn) and create a TURN key. Copy its **Turn Token ID** and **API Token**.

Copy the App Secret and the API Token before you leave their pages: they may not be shown again.

#### 2. Press the button

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/enzo-campanholo/graeae/tree/main/deploy)

1. Sign in to Cloudflare. If it asks, link your GitHub account and install its app there: it needs access to the repository it makes, to build from it. graeae was tried with the app given **All repositories**, which lets it into every repository you have; **Only select repositories** has not been tried. **If you then land on a list called "Select a repository", pick nothing: come back here and press the button again.**
2. The form is headed **Set up your application**. Under **Project name**, type a name for your instance, in lowercase letters and numbers. It names the Worker and the repository, and becomes part of your instance's address: `https://<name>.<your subdomain>.workers.dev`.
3. Fill in the five secrets, and leave the rest of the form as it is. Each field says where its value comes from. For `SETUP_SECRET`, have your password manager make **64 letters and numbers, with no symbols**, and **keep it there**: it is your way back in after losing every device.
4. Press **Deploy**, and wait for the build to finish, about a minute and a half. It fetches graeae's newest release and deploys it.

**If the Worker's page says "Hello World"**, or the new repository holds only two files, Cloudflare did not copy everything, which it does not tell you. In a week of public repositories, about 6% ended this way. Delete the Worker and the repository, and press the button again.

**If it fails over an expired GitHub token**, which can happen when Cloudflare was linked to your GitHub before, open [your installed GitHub apps](https://github.com/settings/installations), uninstall Cloudflare's app, and press the button again, installing the app when it asks. If other projects of yours build from GitHub on Cloudflare, check afterwards that they still do: uninstalling the app may disconnect them.

If a build fails, the last lines of its log say which step failed. To try again, start another as under [Updating](#updating): Cloudflare does not let you retry the very first one. A warning in the log about "Missing required secrets" is harmless.

#### 3. Set it up

Open your instance's address, from the Worker's page. It asks for the setup secret: paste it and press **Set up**. That browser becomes the owner's first device, the first room is made, and you land in it. Do this right away: until you do, anyone who finds the address can see that a graeae instance is waiting to be set up, though not get in without the secret.

If Cloudflare refuses a media value, or one is missing, the page names it and says where to fix it. A media server application you have just created can take a minute to work: wait, then press **Check again**.

#### 4. Set the reset day

Open the gear in the room's bar, then **Usage**. Set **Reset day** to the day your Cloudflare billing period starts (in the dashboard, Manage Account › Billing › Billable Usage shows the current billing period). The usage budget then runs over the same month as the bill. Raise the usage budget here too if you choose to pay for more than 1,000 GB.

#### 5. Invite people

On the owner page, under **Invites**: type a display name, tick the rooms, and press **Create and copy link**. Paste the link to that person, in Discord for example. An invite works once, for 7 days; it is only used up when they press the button on its page, so a chat app's link preview cannot spend it.

### On the command line

You need [Node.js](https://nodejs.org) 24, [pnpm](https://pnpm.io) 12 (`corepack enable pnpm` sets it up from Node.js), [git](https://git-scm.com), and a Cloudflare account with a card.

#### 1. In the Cloudflare dashboard

[Get the media values](#1-get-the-media-values), as in the browser, and keep them for the secrets file.

#### 2. Clone and install

Check out the newest release, which is the newest tag. Its entry in [CHANGELOG.md](CHANGELOG.md) says whether it needs anything by hand.

```sh
git clone https://github.com/enzo-campanholo/graeae.git
cd graeae
git checkout "$(git describe --tags --abbrev=0 origin/HEAD)"
pnpm install --frozen-lockfile
```

#### 3. Fill in the secrets file

```sh
cp .secrets.example .secrets
```

`.secrets` is ignored by git. Fill in all five values:

| Secret | What it is |
|---|---|
| `SETUP_SECRET` | Makes a browser the owner's device. At least 32 characters; generate one with the command below. |
| `SFU_APP_ID` | The media server application's App ID |
| `SFU_APP_SECRET` | The media server application's App Secret |
| `TURN_KEY_ID` | The relay key's Turn Token ID |
| `TURN_KEY_TOKEN` | The relay key's API Token |

Generate the setup secret with:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

**Keep a copy of the setup secret in your password manager.** It is the owner's way back in after losing every device, and you are about to delete the file that holds it.

#### 4. Deploy

```sh
pnpm exec wrangler login
pnpm run deploy
```

`wrangler login` opens a browser to sign in to Cloudflare once. `pnpm run deploy` builds graeae, uploads it with the five secrets, and prints the instance's address, `https://graeae.<your subdomain>.workers.dev`. A deploy with any secret missing fails and names it. A line left blank in `.secrets` is refused before anything is uploaded.

While it builds, a deploy prints a warning that the five secrets are missing and should be added to `.dev.vars`. Ignore it: the build checks for the secrets used to run graeae on your own computer, not the ones on the Worker. Only an error from the upload, after the build, means a secret is really missing.

Always deploy with `pnpm run deploy`. Do not run `wrangler deploy` yourself: it uploads whatever build is lying in `dist/`, and after the tests that is a build with no real media in it.

**Then delete `.secrets`.** The Worker keeps the secrets, and later deploys without the file leave them as they are. A secrets file left on disk is one more place for them to leak from.

```sh
rm .secrets
```

To run a second instance on the same Cloudflare account, give it its own name every time you deploy it, updates and secret changes included: `pnpm run deploy --name <other name>`. Its address is `https://<other name>.<your subdomain>.workers.dev`. A deploy without the name goes to the `graeae` Worker.

The instance keeps 3 days of logs (7 from 1 December 2026), for debugging, in your Cloudflare account's Workers Logs: what each page and the instance did, with members' display names but never a secret, an IP address or anything shared.

#### 5. Set it up

Open the address the deploy printed and [set it up](#3-set-it-up). You can also paste the secret into the address, as `https://graeae.<your subdomain>.workers.dev/setup#<your setup secret>`: the part after `#` never leaves your browser in an address.

If the page names a secret that is missing or refused, change it in the dashboard, or put it in a new `.secrets` and deploy again: [Rotating a secret](#rotating-a-secret) has the steps for both.

Then [set the reset day](#4-set-the-reset-day) and [invite people](#5-invite-people).

### Optional: a custom hostname

graeae runs on its `workers.dev` address; you need no domain. To add your own hostname, your domain must be on Cloudflare. In the dashboard, go to **Workers & Pages**, pick your Worker, then **Settings › Domains & Routes › Add › Custom Domain**, type the hostname, and select **Add Custom Domain**. Cloudflare makes its DNS record. Do not add it to `wrangler.jsonc`: the repo's config names no routes, so nobody edits a tracked file. Later deploys leave the hostname in place.

The `workers.dev` address keeps working beside it. Browsers are remembered per address, so a device remembered on one address is a stranger on the other. Add the hostname before you invite anyone. If people are already in, open the setup address on the new hostname, then let each member back in from the owner page there (**People**, pick the member, **Let back in**) and send them the new link.

## Updating

Nothing updates by itself. Read the release's entry in [CHANGELOG.md](CHANGELOG.md) first: a release that needs a step by hand says so there. Members, rooms and secrets are kept either way.

**In your browser**, if you deployed with the button:

1. On github.com, open the repository the button made, then its `README.md`, and press the pencil (**Edit this file**).
2. Change anything, such as the date at "Last updated by hand".
3. Press **Commit changes**, and commit to the `main` branch.

That starts a build, which fetches the newest release and deploys it, in about a minute and a half. To follow it, open [**Workers & Pages**](https://dash.cloudflare.com/?to=/:account/workers-and-pages) in the Cloudflare dashboard, pick your Worker, then **Deployments** and **View build history**.

Once an edit has started a build, there is a shortcut for the next update: open the latest build there and press **Retry build**. Cloudflare refuses it on the very first build, the one the button started, and keeps builds for 90 days. An edit always works.

**On the command line:**

```sh
git fetch --tags
git checkout "$(git describe --tags --abbrev=0 origin/HEAD)"
pnpm install --frozen-lockfile
pnpm run deploy
```

You need no secrets file; the Worker keeps its secrets. For a second instance, add `--name <other name>` to the deploy.

You can update while people are watching. Cloudflare holds the new release back for up to 5 minutes while a room is busy, so pages already open can keep showing the old one until then. When the switch comes, open pages reconnect in under a second, and what people share and watch carries on.

Changes to stored data are applied by the instance itself, the first time it starts after the deploy. Members, devices, rooms and settings are kept. **Going back to an older release is not supported** once a newer one has run: changes to stored data only go forward, and an older release is not made to read data a newer one has changed.

## Looking after an instance

### Getting back in as the owner

If you lose every device, or one is stolen, open `/setup#<your setup secret>` on your instance's address, in any browser. (Once there is an owner, `/setup` alone says "Nothing here".) That browser becomes an owner device and every other owner device is forgotten, so a thief is locked out too. Members' devices are not touched.

If you have lost the setup secret as well, set a new one (below) and use that.

### Rotating a secret

**In your browser:** in the Cloudflare dashboard, open [**Workers & Pages**](https://dash.cloudflare.com/?to=/:account/workers-and-pages), pick your Worker, then **Settings › Variables and Secrets**. For each secret you are changing, press **Rotate** and paste the new value: Cloudflare never shows the old one. Then press **Deploy**. Never write a secret in the repository the button made.

**On the command line**, write a `.secrets` that holds only the lines you are changing, deploy, and delete the file again:

```sh
cp .secrets.example .secrets   # then delete every line you are not changing
pnpm run deploy
rm .secrets
```

Secrets left out of the file keep their values on the Worker. For a second instance, add `--name <other name>` to the deploy.

- **`SETUP_SECRET`**: make a new one with your password manager (64 letters and numbers, no symbols), or with the command under [step 3](#3-fill-in-the-secrets-file). The old one stops working at once. Owner devices stay remembered.
- **`SFU_APP_ID` and `SFU_APP_SECRET`**: create a new media server application under Realtime › Serverless SFU, deploy both of its values together, then delete the old application. Do this when nobody has a room open: shares and watching on the old application end when it goes.
- **`TURN_KEY_ID` and `TURN_KEY_TOKEN`**: create a new TURN key under Realtime, TURN, deploy both of its values together, then delete the old key. Open tabs get a credential from the new key at their next renewal, within 11 hours, or sooner if they reconnect.

### Emergency stop for relay abuse

graeae cannot see relay traffic, and a removed member's browser may hold a relay credential for up to 12 hours. If the relay figures in the dashboard climb with nobody watching, replace the relay key: create a new one, deploy it as under [Rotating a secret](#rotating-a-secret), and delete the old one. **It is unverified whether deleting the key ends the credentials already issued from it.** Each one expires 12 hours after it was issued in any case.

### Deleting an instance

**In your browser:** in the Cloudflare dashboard, open [**Workers & Pages**](https://dash.cloudflare.com/?to=/:account/workers-and-pages), pick your Worker, then **Settings**, and delete it from there. Then delete the repository the button made.

**On the command line:**

```sh
pnpm exec wrangler delete
```

The command deletes the `graeae` Worker (add `--name <other name>` for a second instance). Cloudflare describes it as deleting the Worker and all its associated resources: the instance's address, and the Durable Object that holds its members, devices, rooms and usage. It also removes a custom hostname, if you added one, and its DNS record. It may warn that it could not check for Container applications; graeae deploys none, so ignore it.

Either way, then delete the media server application and the TURN key in the dashboard.

### No backup

There is no export and no backup. If an instance's stored data is lost, open its address and set it up again: that makes a fresh owner and first room. Then recreate the other rooms and invite everyone again. Room addresses change, so share the new links.

## Licence and no support

graeae is released under the [0BSD licence](LICENSE): do anything you like with it. It comes with **no warranty** of any kind, and **no promise of support**. Issues and pull requests are open, but they may go unanswered. You run your instance, and answer for its bill, yourself.

One part is not graeae's: the dinosaur game on the empty stage is Chromium's, Copyright The Chromium Authors, under the [BSD 3-clause licence](src/app/lib/dino/chromium/LICENSE.txt) in its folder. Keep that notice with it if you pass graeae on.

Changes from release to release are in [CHANGELOG.md](CHANGELOG.md).

## Working on graeae

Development notes for contributors are in [CLAUDE.md](CLAUDE.md), the terms the code uses in [GLOSSARY.md](GLOSSARY.md), and the decisions behind it in [docs/adr](docs/adr). In short:

- `pnpm dev:fake-media` runs the whole app locally on fake media, with the five secrets in a git-ignored `.dev.vars` (any values; a setup secret of 32 characters or more). `pnpm dev` runs it on the real media server, so sharing needs real secrets there.
- `pnpm test` builds a test version and runs every test on the fakes; nothing automated talks to Cloudflare. `pnpm typecheck` and `pnpm lint` check the rest.
