# Deploying without a terminal: Cloudflare's button, updates, and creating the media credentials

Researched 2026-12-23 against Cloudflare's docs, wrangler 4.176.0 (the installed version), `cf`
1.3.0, other projects' public issues and repos, and graeae at `35bfd06`. The owner began a trial of the
button the same day, on the branch `deploy-button-trial`: what it has shown so far is in section 1,
"What the trial showed". Its build had not finished when this was written.

## Summary

| Question | Answer |
|---|---|
| Can the button deploy graeae? | Yes by the docs: a public repo, Durable Objects and a form for secrets are all supported [doc]. The form accepts graeae's `deploy/` folder [measured]; whether its build deploys is [unverified] |
| Can the button's copy of graeae be updated? | Not well. It is one commit with no shared history, so there is no "Sync fork" and no plain merge, and an update workflow does not reliably arrive with it [doc of other projects] |
| Is there a way round that? | Yes: point the button at a small folder whose deploy script fetches graeae's newest release. An update is then "Retry build" in the dashboard. The script half works [measured]; the dashboard half is [unverified] |
| Does it need a GitHub account? | Yes, or GitLab [doc] |
| Which steps stay by hand? | The Cloudflare account, the card, turning on Realtime, and copying four media values |
| Could the four values be made for the owner? | Yes, through Cloudflare's API, but only with a token that can manage every Realtime app and key in the account [doc] |

## 1. What the button does

- It copies the repo, or one subdirectory of it, into the deployer's GitHub or GitLab, creates the
  Worker, then builds and deploys with Workers Builds. The subdirectory "must be fully isolated" and
  becomes the root of the new repo ([deploy buttons][buttons]) [doc].
- **The form.** Secrets come from `.dev.vars.example`; the text beside each comes from
  `cloudflare.bindings.<NAME>.description` in `package.json`, where links and code work
  [doc]. One of Cloudflare's own templates leaves the example values blank
  ([workers-builds-notifications-template][blank]) [source].
- **Commands** are filled in from `package.json`'s `build` and `deploy` scripts [doc].
- **Secrets are there before the first build.** One detailed report has the Worker created with a
  placeholder, then a "Secret Change" deployment seconds later ([developer-platform#31][31])
  [doc]. So `deploy.mjs`, which asks the Worker for its secrets, and `secrets.required`,
  which refuses a Worker that does not exist, should both pass [inferred].
- **The Worker's name.** Builds sets `WRANGLER_CI_OVERRIDE_NAME` to the name chosen in the form
  ([troubleshooting][trouble]) [doc]. `deploy.mjs` reads only `--name` and `wrangler.jsonc`
  (`targetName`, line 70), so without `--name` it would check the secrets of `graeae` whatever the
  Worker is called [source].
- **The build machine** has Node 24.22.1, 8 GB, 20 minutes a build and 3,000 free minutes a month,
  and takes pnpm's version from `packageManager` ([image][image], [limits][limits]) [doc].
- **The build token** can edit the account's Workers, KV and R2, and the routes of its zones
  ([configuration][config]) [doc]. `wrangler login` on the command line grants more.

**What the trial showed** (2026-12-23, the owner's screenshots and account) [measured]:

- The button takes a branch and a folder in its address (`…/tree/<branch>/deploy`), and the form
  accepts a `wrangler.jsonc` with no Durable Object.
- With no GitHub account linked yet, it first asks to link one, then lands on Cloudflare's general
  "Select a repository" list, not on the form. Picking nothing and opening the button's address again
  shows the form.
- The form is headed "Set up your application". It has "Git account"; "Create private Git repository",
  ticked in the screenshot (whether by default is not known); one "Project name", with no separate name
  for the Worker or the repo, and a lowercase letter or number at each end; the five fields, each with
  its description, bold text and working links; "Build command", empty; "Deploy command",
  `npm run deploy`; "Preview command", `npx wrangler preview`; "Enable Preview builds", on; "Protect
  with Cloudflare Access", off; "Advanced settings"; and a "Deploy" button.

**It sometimes fails without saying so.** The new repo gets only a README and the wrangler file, and
the Worker stays on "Hello World" ([developer-platform#31][31], open, last updated 2026-08-17) [doc].
The failed runs leave a commit called `Uploading template.`, the good ones `source repo import`.
GitHub's commit search from 2026-12-16 to 2026-12-23 counts 181 and 2,671: about 6% [measured]. It
sees public repos only and matches on the message alone, so take it as a rough size.

## 2. Updating what the button made

The copy is not a fork. What others found:

- **vauly** and **ownsync**: the copy had no `.github/workflows`, so their "Update" workflow did not
  exist for the people who needed it ([vauly#124][vauly], [ownsync#3][ownsync]) [doc].
- **TabLodge**: a copy made from a subdirectory did have the workflow ([TabLodge#393][tab393]) [doc].
  Of 30 random button-made public repos, 1 had a workflow; the sample does not say how many of the
  originals had one [measured]. Nothing should depend on it.
- **tiddlywiki-cloudflare** removed its button: "a few minutes saved once against a harder update
  for everyone, every time" ([#129][tiddly]) [doc].

Three ways to update, compared:

| Way | One update is | Against it |
|---|---|---|
| A fork, connected to Workers Builds by hand | "Sync fork" on GitHub | No form, so more steps the first time. Follows `main`, not releases |
| The button on the whole repo, with an update workflow | "Run workflow" on GitHub | The workflow may not arrive; histories must be joined by a script |
| **The button on a folder that fetches the newest release** | "Retry build" in Cloudflare | The folder's own script is never updated, so it must stay tiny |

The third was tried on this machine with v0.1.2, dummy secrets and `--dry-run`: pick the newest `v*`
tag with `git ls-remote`, clone it at depth 1, `pnpm install --frozen-lockfile`, `pnpm run deploy
--name <other> --dry-run`. It built and bound all five secrets [measured]. No change to a published
release was needed.

What can start a build again:

- **Retry build**, in the Worker's build history, uses the build settings of the moment
  ([troubleshooting][trouble], [configuration][config]) [doc]. Builds are kept 90 days
  ([limits][limits]) [doc], so an older instance may have none to retry [inferred].
- **Any commit** to the copy's production branch, such as an edit made on github.com [doc].
- **A Deploy Hook**: a URL that builds on a POST with no login, so it is itself a secret
  ([deploy hooks][hooks]) [doc]. A browser's address bar cannot send a POST.

## 3. The media values

- The dashboard pages have fixed links: `https://dash.cloudflare.com/?to=/:account/realtime/sfu` and
  `https://dash.cloudflare.com/?to=/:account/realtime/turn` ([SFU][sfu], [TURN][turn]) [doc].
- **By API**: `POST /accounts/{id}/realtime/sfu_apps` and a call for TURN keys, with a token holding
  "Realtime" or "Realtime Admin" ([SFU][sfu], [TURN][turn]) [doc]. `npx cf realtime sfu apps create`
  and `npx cf realtime turn keys create` do the same [doc]. A link can pre-fill the page that
  makes a token, but the docs list no short key for Realtime ([templates][tokens]) [doc].
- Whether these calls work before Realtime has been turned on with a card: [unverified].
- **Wrong values can be told apart from right ones.** Made-up values got a 404 from the SFU
  (`appId … does not exist`), and from TURN a 404 (`cannot find specified key`) or a 401 (`invalid
  bearer token`) [measured]. The SFU's answer adds that a new app "may take up to 60 seconds" to be
  known, so a 404 right after creating one is not proof of a mistake.

## 4. What a fresh instance shows today

- Every address, `/` included, says "Nothing here" until someone opens `/setup#<secret>`
  (`Setup.svelte`, `NothingHere.svelte`) [source]. Cloudflare's own link to the Worker leads there.
- A mistyped setup secret, and one under 32 characters, say "Nothing here" too
  (`setup-secret.ts`) [source].
- `/setup#…` is decoded with `decodeURIComponent`, so a secret holding a `%` can arrive changed or
  be refused [source]. Password managers put symbols in by default.
- A missing media secret is named at setup; a wrong one is not, and shows only as shares that do not
  start [source].

## Seen on the way

The README calls it unverified whether deleting a TURN key ends the credentials it issued. Cloudflare
now says relays reject them "once they check that the key is still active", and that this is "not an
immediate cutoff" ([TURN][turn]) [doc].

[buttons]: https://developers.cloudflare.com/workers/platform/deploy-buttons/
[blank]: https://github.com/cloudflare/templates/blob/main/workers-builds-notifications-template/.dev.vars.example
[31]: https://github.com/cloudflare/developer-platform/issues/31
[trouble]: https://developers.cloudflare.com/workers/ci-cd/builds/troubleshoot/
[image]: https://developers.cloudflare.com/workers/ci-cd/builds/build-image/
[limits]: https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/
[config]: https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
[hooks]: https://developers.cloudflare.com/workers/ci-cd/builds/deploy-hooks/
[vauly]: https://github.com/jotyy/vauly/issues/124
[ownsync]: https://github.com/humanglitch191/ownsync/issues/3
[tab393]: https://github.com/bberka/TabLodge/issues/393
[tiddly]: https://github.com/DesignThinkerer/tiddlywiki-cloudflare/issues/129
[sfu]: https://developers.cloudflare.com/realtime/sfu/get-started/
[turn]: https://developers.cloudflare.com/realtime/turn/generate-credentials/
[tokens]: https://developers.cloudflare.com/fundamentals/api/how-to/account-owned-token-template/
