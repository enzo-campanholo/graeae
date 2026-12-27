# Installing graeae

[Português (Brasil)](INSTALL.pt-BR.md)

How to deploy your own graeae, update it and look after it. What graeae does, what it costs and where it runs are in the [README](README.md).

- [In your browser](#in-your-browser)
- [On the command line](#on-the-command-line)
- [Optional: a custom hostname](#optional-a-custom-hostname)
- [Updating](#updating)
- [Looking after an instance](#looking-after-an-instance)

From an empty Cloudflare account to a working instance takes about half an hour. Everything you choose later (rooms, invites, the usage budget, the reset day) is set in the app; the only configuration is five secrets.

There are two ways, and both give the same instance: [in your browser](#in-your-browser), with nothing to install, or [on the command line](#on-the-command-line).

## In your browser

You need:

- a Cloudflare account with a card;
- a [GitHub](https://github.com/signup) account, free. (Cloudflare takes a GitLab account too, but graeae has not been tried with one.) Cloudflare puts a small repository in it, which holds the script that deploys graeae and none of your secrets;
- a password manager, or another safe place for one long secret.

### 1. Get the media values

Sign up at [dash.cloudflare.com](https://dash.cloudflare.com) if you have no account. Keep the four values you copy here at hand for the next step.

1. **Add a card and turn on Realtime.** Open **Realtime** in the dashboard. Cloudflare asks for a card before Realtime can be used.
2. **Create a media server application.** Go to [**Realtime › Serverless SFU**](https://dash.cloudflare.com/?to=/:account/realtime/sfu) and create an application. Copy its **App ID** and **App Secret**.
3. **Create a relay key.** Go to [**Realtime › TURN**](https://dash.cloudflare.com/?to=/:account/realtime/turn) and create a TURN key. Copy its **Turn Token ID** and **API Token**.

Copy the App Secret and the API Token before you leave their pages: they may not be shown again.

### 2. Press the button

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/enzo-campanholo/graeae/tree/main/deploy)

1. Sign in to Cloudflare. If it asks, link your GitHub account and install its app there: it needs access to the repository it makes, to build from it. graeae was tried with the app given **All repositories**, which lets it into every repository you have; **Only select repositories** has not been tried. **If you then land on a list called "Select a repository", pick nothing: come back here and press the button again.**
2. The form is headed **Set up your application**. Under **Project name**, type a name for your instance, in lowercase letters and numbers. It names the Worker and the repository, and becomes part of your instance's address: `https://<name>.<your subdomain>.workers.dev`.
3. Fill in the five secrets, and leave the rest of the form as it is. Each field says where its value comes from. For `SETUP_SECRET`, make **64 letters and numbers, with no symbols**, and **keep it in your password manager**: it is your way back in after losing every device. If your password manager cannot make one that long, use [Bitwarden's free generator](https://bitwarden.com/password-generator/): set 64 characters, leave the box for symbols (`!@#$%^&*`) empty, and press **Copy password**. The form takes a shorter one, but graeae then refuses to be set up with anything under 32 characters.
4. Press **Deploy**, and wait for the build to finish, about a minute and a half. It fetches graeae's newest release and deploys it.

**If the Worker's page says "Hello World"**, or the new repository holds only two files, Cloudflare did not copy everything, which it does not tell you. In a week of public repositories, about 6% ended this way. Delete the Worker and the repository, and press the button again.

**If it fails over an expired GitHub token**, which can happen when Cloudflare was linked to your GitHub before, open [your installed GitHub apps](https://github.com/settings/installations), uninstall Cloudflare's app, and press the button again, installing the app when it asks. If other projects of yours build from GitHub on Cloudflare, check afterwards that they still do: uninstalling the app may disconnect them.

If a build fails, the last lines of its log say which step failed. To try again, start another as under [Updating](#updating): Cloudflare does not let you retry the very first one. A warning in the log about "Missing required secrets" is harmless.

### 3. Set it up

Open your instance's address, from the Worker's page, and **look at it before you share it**. It is `https://<name>.<your subdomain>.workers.dev`, and everyone you invite sees it. If the subdomain shows something you would rather keep to yourself, such as your name, change it now: in the Cloudflare dashboard, open [**Workers & Pages**](https://dash.cloudflare.com/?to=/:account/workers-and-pages) and press **Change** next to **Your subdomain**. This changes the address of every Worker in your account. Do it before you invite anyone: browsers are remembered per address, so a later change makes everyone a stranger, you included.

The page asks for the setup secret and your display name. Paste the secret, type the name everyone in your rooms will see, and press **Set up**. If you leave the name empty, it is "Owner"; you can change it later on the You page. That browser becomes the owner's first device, the first room is made, and you land in it. Do this right away: until you do, anyone who finds the address can see that a graeae instance is waiting to be set up, though not get in without the secret.

If Cloudflare refuses a media value, or one is missing, the page names it and says where to fix it. A media server application you have just created can take a minute to work: wait, then press **Check again**.

### 4. Set the reset day

Open the gear in the room's bar, then **Usage**. Set **Reset day** to the day your Cloudflare billing period starts (in the dashboard, Manage Account › Billing › Billable Usage shows the current billing period). The usage budget then runs over the same month as the bill. Raise the usage budget here too if you choose to pay for more than 1,000 GB.

### 5. Invite people

First, rename the room: until you do, your friends land in "First room". On the owner page, under **Rooms**, pick it and press the pencil (**Rename**).

Then, under **Invites**: type a display name, tick the rooms, and press **Create and copy link**. Paste the link to that person, in Discord for example. An invite works once, for 7 days; it is only used up when they press the button on its page, so a chat app's link preview cannot spend it.

### 6. Hear about new releases

graeae does not update itself, and it does not tell you when a new release is out. GitHub can. Sign in to GitHub, open [graeae's page](https://github.com/enzo-campanholo/graeae), press **Watch** near the top right, choose **Custom** and select **Releases**. To get these notices by email, check that email is on in your [GitHub notification settings](https://github.com/settings/notifications).

## On the command line

You need [Node.js](https://nodejs.org) 24, [pnpm](https://pnpm.io) 12 (`corepack enable pnpm` sets it up from Node.js), [git](https://git-scm.com), and a Cloudflare account with a card.

### 1. In the Cloudflare dashboard

[Get the media values](#1-get-the-media-values), as in the browser, and keep them for the secrets file.

### 2. Clone and install

Check out the newest release, which is the newest tag. Its entry in [CHANGELOG.md](CHANGELOG.md) says whether it needs anything by hand.

```sh
git clone https://github.com/enzo-campanholo/graeae.git
cd graeae
git checkout "$(git describe --tags --abbrev=0 origin/HEAD)"
pnpm install --frozen-lockfile
```

### 3. Fill in the secrets file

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

### 4. Deploy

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

The instance writes logs, for debugging, to your Cloudflare account's Workers Logs, which keeps them for up to 7 days: what each page and the instance did, with members' display names but never a secret, an IP address or anything shared.

### 5. Set it up

Open the address the deploy printed and [set it up](#3-set-it-up). You can also paste the secret into the address, as `https://graeae.<your subdomain>.workers.dev/setup#<your setup secret>`: the part after `#` never leaves your browser in an address. This way does not ask for your display name, so you are "Owner" until you change it on the You page.

If the page names a secret that is missing or refused, change it in the dashboard, or put it in a new `.secrets` and deploy again: [Rotating a secret](#rotating-a-secret) has the steps for both.

Then [set the reset day](#4-set-the-reset-day), [invite people](#5-invite-people) and [have GitHub tell you about new releases](#6-hear-about-new-releases).

## Optional: a custom hostname

graeae runs on its `workers.dev` address; you need no domain. To add your own hostname, your domain must be on Cloudflare. In the dashboard, go to **Workers & Pages**, pick your Worker, then **Settings › Domains & Routes › Add › Custom Domain**, type the hostname, and select **Add Custom Domain**. Cloudflare makes its DNS record. Do not add it to `wrangler.jsonc`: the repo's config names no routes, so nobody edits a tracked file. Later deploys leave the hostname in place.

The `workers.dev` address keeps working beside it. Browsers are remembered per address, so a device remembered on one address is a stranger on the other. Add the hostname before you invite anyone. If people are already in, open the setup address on the new hostname, then let each member back in from the owner page there (**People**, pick the member, **Let back in**) and send them the new link.

## Updating

Nothing updates by itself. To hear about a new release, [have GitHub tell you](#6-hear-about-new-releases): on graeae's page, **Watch › Custom › Releases**.

The release your instance runs is named at the foot of the owner page's navigation. Press it to see all releases, the newest first. If no release is named there, yours is v0.1.3 or older.

Before you update, read the release's entry in [CHANGELOG.md](CHANGELOG.md): a release that needs a step by hand says so there. Members, rooms and secrets are kept either way.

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

If you lose every device, or one is stolen, open `/setup#<your setup secret>` on your instance's address, in any browser. (Once there is an owner, `/setup` alone says "Nothing here".) That browser becomes an owner device and every other owner device is forgotten, so a thief is no longer the owner. If a device was stolen, look at **Invites** and **People** on the owner page next: whoever had it may have made an invite for themselves, and that still works. Cancel or remove what you don't recognise. Members' devices are not touched.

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

- **`SETUP_SECRET`**: make a new one as [the button's form](#2-press-the-button) needs it (64 letters and numbers, no symbols), or with the command under [step 3](#3-fill-in-the-secrets-file). The old one stops working when the new one reaches your instance. Owner devices stay remembered.
- **`SFU_APP_ID` and `SFU_APP_SECRET`**: create a new media server application under Realtime › Serverless SFU, deploy both of its values together, check them as below, then delete the old application. Do this when nobody has a room open: shares and watching on the old application end when it goes.
- **`TURN_KEY_ID` and `TURN_KEY_TOKEN`**: create a new TURN key under Realtime › TURN, deploy both of its values together, and check them as below. Delete the old key the next day. Open tabs get a credential from the new key at their next renewal, within 11 hours, or sooner if they reconnect. Until then, deleting the old key can cut off whoever is using the relay.

**Then check that the new value works.** It can take up to 5 minutes to reach an instance with a room open, so wait that long first.

- **The setup secret:** open `/setup#<the new secret>` on your instance's address. If it lets you in, it works. If it says "Nothing here", the Worker holds a different value, or one under 32 characters: rotate it again.
- **The other four:** open a room, or reload it if it is open, and press **Share webcam**. If your webcam goes live, all four work. If the page says the share didn't start, open `/setup#<your setup secret>`: it names the values Cloudflare refuses.

Opening `/setup#…` also forgets your other devices. To bring one back, use **Add a device** on the You page.

### Emergency stop for relay abuse

graeae cannot see relay traffic, and a removed member's browser may hold a relay credential for up to 12 hours. If the relay figures in the dashboard climb with nobody watching, replace the relay key: create a new one, deploy it as under [Rotating a secret](#rotating-a-secret), and delete the old one at once, without waiting for the next day. Cloudflare then refuses the credentials issued from the old key, but [not immediately](https://developers.cloudflare.com/realtime/turn/generate-credentials/): its relays may accept one until they check that its key still exists. Each one expires 12 hours after it was issued in any case.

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
