# 73: Deploying, setting up and updating an instance needs a terminal

Status: ready-for-human

Blocked by: none

**What was seen (2026-12-23, `35bfd06`):** the README's "Deploying" asks for Node.js, pnpm, git, a clone, a secrets file, a login and a deploy from the terminal, and an address put together by hand. "Updating" asks for four more commands each time. The README puts the first deploy at about half an hour. Someone who has never used a terminal is likely to stop at the first of these [inferred].

**What can go, and what cannot:**

| Step | From the browser |
|---|---|
| Node.js, pnpm, git, clone, install, `wrangler login` | Gone: Cloudflare's [Deploy to Cloudflare button](https://developers.cloudflare.com/workers/platform/deploy-buttons/) builds on Cloudflare's machines [doc] |
| The secrets file, and deleting it | Gone: the button's form asks for the five values [doc] |
| Putting `/setup#<secret>` together | Gone, with a change to the app (part 2) |
| Updating | One small edit on github.com, if the button points at a folder that fetches the newest release (part 1) |
| Cloudflare account, card, turning on Realtime, one media server application, one relay key | Stays. Cloudflare asks for these itself |
| A GitHub or GitLab account | **New.** The button needs one [doc] |

The evidence is in [docs/research/easier-deploying.md](../../../docs/research/easier-deploying.md). v1 left the button out but allowed for it ([deploy story](../../v1/issues/19-deploy-story.md), [spec](../spec.md)).

**Why the button cannot simply point at this repo:** it makes a one-commit copy that is not a fork. There is no "Sync fork", and other projects found their update workflow missing from the copy. One removed its button over this [doc].

## Agent Brief

**Category:** enhancement
**Summary:** Someone with only a browser can deploy graeae, become its owner and update it later. The command line stays, unchanged, as the second way.

### Part 1: the button and its folder

- **A new folder, `deploy/`**, is what the button copies. It holds a `package.json`, a `wrangler.jsonc` naming the Worker, a placeholder Worker for its `main`, `.dev.vars.example` with the five secrets blank, a short README, and one deploy script.
- **The deploy script** does four things:
  1. Finds graeae's newest release tag (`vN.N.N` only, in version order) from the public repo.
  2. Clones that tag at depth 1.
  3. Runs `pnpm install --frozen-lockfile` in it.
  4. Runs that release's own `pnpm run deploy --name <the Worker's name>`.
- **It does no more than that.** A copy never gets a newer script, so everything that may change belongs in the release's `scripts/deploy.mjs`. `pnpm run deploy --name` becomes a promise to every copy: say so in both files.
- **The name** comes from `WRANGLER_CI_OVERRIDE_NAME`. Without `--name`, `deploy.mjs` would look for the secrets on `graeae` whatever the Worker is called [source].
- **Any step that fails fails the build**, with a message that says which. It prints the release it deploys. It never prints a secret.
- **The form's text** (`cloudflare.bindings` in `package.json`) says where each value comes from, with Cloudflare's direct links to the media server and relay pages. For `SETUP_SECRET`: let a password manager make 64 letters and numbers, no symbols, and keep it there.
- **Updating** is an edit of any file in the copy, on github.com: the commit starts a build. "Retry build" on the Worker's latest build is the shortcut, once an edit has started one. Cloudflare refuses it on the first build [measured], and keeps builds 90 days [doc]. Updates stay the owner's choice; nothing updates by itself.

### Part 2: a fresh instance asks for the setup secret

**While an instance has no owner:**
- Every page address leads to `/setup`, which has one field, "Setup secret", and a button. Cloudflare's own link to the Worker then lands in the right place.
- A wrong secret says so and keeps the field. An instance whose own secret is missing or under 32 characters says that, and where to change it. Setup is still refused.
- Spaces around a pasted secret are ignored, on both sides.

**Once it has an owner,** nothing changes: `/setup` without the right secret is "Nothing here", the same as any refused address, and `/setup#<secret>` still works as the way back in.

**On either path, setup checks the media values.** Today a missing one is named, but a wrong one shows only as shares that never start.
- Setup asks the media server and the relay once each, and names the pair Cloudflare refuses.
- Only a refusal counts. A timeout or a failure on Cloudflare's side does not hold setup up.
- Cloudflare says a new application can take 60 seconds to be known [measured], so the page says that and offers "Check again".
- The browser becomes the owner's device whatever the check finds.
- The check leaves nothing behind that the sweep or the usage count would see.
- The words for a missing or wrong value say where to fix it in the dashboard, not only in `.secrets`.

All new words go in both catalogs (ADR 0006), and the page follows `DESIGN.md`.

### Part 3: the README, in both languages

- "Deploying" opens with "In your browser": what you need, the dashboard steps, the button, setup, the reset day, inviting. "On the command line" follows, with what is there now.
- "Updating", rotating a secret and deleting an instance each get their browser steps.
- **Say what to do when the button fails quietly.** In roughly 6% of public runs the new repo gets only two files and the Worker says "Hello World" [measured]. Delete both and press the button again.
- State plainly what the button asks for: a GitHub or GitLab account, and access for Cloudflare's app to the repo it makes.

### What this must not give up

- **No secret in a build log, an address sent to a server, or the copied repo.** The setup secret is never generated or printed by the build.
- **No default setup secret.** An instance deployed with the example values untouched refuses setup.
- **No service of ours in the path**, and no wider Cloudflare access kept by the instance.
- **Releases only.** `main` is never deployed to anyone.
- **ADR 0003 stands:** only the instance talks to the media server.

**This changes the spec in one place, which the owner agreed to on 2026-12-23.** "The setup address without the right secret" gives "Nothing here" (`spec.md`, "People, devices and invites"). That now holds from the moment there is an owner. Before then, a stranger who finds the address learns that a graeae instance is waiting to be set up, and still needs the secret. Update the spec, and the tests in `test/setup.test.ts` that check refusals on an instance with no owner.

**Not these ways:**
- **The button on the whole repo, with an update workflow:** the workflow may not reach the copy [doc].
- **A fork connected by hand:** more steps the first time, and "Sync fork" follows `main`, not releases.
- **One Cloudflare token instead of four media values:** it saves some copying, but the token can manage every Realtime application and key in the account, and the results would have to live in the instance's stored data. Reconsider if the trial shows people stop at that step.
- **A hosted setup page or a sign-in with Cloudflare run by graeae:** that is a service, which `PRODUCT.md` rules out.
- **A setup wizard on the command line:** it still starts with a terminal.

## Order of work

**Try the button first**: everything else rests on it, and only a person signed in can press it.

1. Build `deploy/` on a branch with no slash in its name, and push it.
2. Ask the owner, who has agreed to do this once (2026-12-23), in one message with each step written out, to press the button on `https://deploy.workers.cloudflare.com/?url=https://github.com/enzo-campanholo/graeae/tree/<branch>/deploy`. They name the Worker something other than `graeae`, and use a new media server application and relay key. Ask for screenshots of the form and the build log, and a list of files in the new repo.
3. In the same message, ask them to press "Retry build", then to edit a file on github.com, and say whether each one deployed.
4. If the button cannot do this, stop. Write down what happened and set this ticket to `needs-triage`. Part 2 is worth having either way.

## Done when

- [x] The trial's answers are in `docs/research/easier-deploying.md`, replacing what is [unverified] there.
- [ ] Pressing the README's button, with no terminal, gives a working instance on the newest release, under a name other than `graeae`.
- [x] An edit on github.com, on an instance made from an older release, brings it to the newest one, with its members, rooms and secrets kept. "Retry build" on the build that edit started works too.
- [x] A deploy script run with no network, with no release tag, and with a failing install each fail the build and say why.
- [x] Opening a fresh instance's address, pasting the setup secret and pressing the button lands in the first room.
- [x] Before there is an owner, a wrong secret and a short one each say what is wrong. After, every refused address answers exactly as today.
- [x] A wrong media value is named at setup. A timeout is not reported as a wrong value.
- [x] `/setup#<secret>` works as before, on a fresh instance and as the way back in.
- [x] Seam 1 tests cover the instance's answers and Seam 2 the page, in both languages. The new states are in `pnpm capture`.
- [ ] Someone who did not work on this, and does not use a terminal, deploys from the README alone. Record where they stopped or asked, and how long it took; that time replaces "about half an hour".
- [x] Both READMEs, the spec and `CHANGELOG.md` say the same thing. The button goes into the READMEs only after a release has part 2, since it deploys the newest release.
- [x] `pnpm run deploy` from a clone works as before. Typecheck, lint and `pnpm test` pass.
- [x] The trial's Workers, repos, media server applications and relay keys are deleted.

**Out of scope:** telling the owner that a newer release is out (worth its own ticket: nothing does today), an "Update" button inside graeae, setting the reset day automatically, moving an existing command-line instance to the button, and a custom hostname. [Ticket 72](72-deploy-fails-on-windows.md) mends the command line on Windows, and neither waits for the other.

## Not yet known

**What holds this ticket open needs the owner, and one person who has not seen this.** In order:

1. **Release Part 2.** Done: v0.1.3, 2026-12-23.
2. **Merge Part 3** into `main`. Done after that release, on the same day. Its line in `CHANGELOG.md` is under "Unreleased".
3. **Update the trial instance.** Done: v0.1.2 to v0.1.3, 2026-12-23. The last comment has what it showed.
4. **Give it a wrong media value.** Done, the same day.
5. **The walkthrough.** Someone new to this, who uses no terminal, starts from the README, with no help beyond it and the guide it links to (`INSTALL.md`), and deploys with its button under a name other than `graeae`. Write down where they stopped or asked, and how long it took. That time replaces "about half an hour" in both READMEs and both guides.
6. **Delete the trial.** Done, 2026-12-23: the owner deleted its Worker, repo, media server application and TURN key, and an agent the branch `deploy-button-trial`.

Send what step 5 showed to an agent, which updates the criteria, the research, the READMEs and the guides.

None of what follows holds the ticket open:

- Whether "Retry build" is still offered once every build is over 90 days old [unverified]. An edit does not depend on it.
- Whether the button works with Cloudflare's GitHub app given "Only select repositories" [unverified]. The trial gave it all of them.
- Whether uninstalling that app disconnects other projects that build from GitHub [unverified].
- Whether GitLab works as GitHub does [unverified].

## Comments

> *This was generated by AI during triage.*

The deploy script's four steps were tried on Linux against v0.1.2, with dummy secrets, another Worker name and `--dry-run`. It built and bound all five secrets, with no change to the release [measured]. Nothing was deployed, and nobody has pressed the button.

**Part 1 is built (2026-12-23), up to step 1 of "Order of work".** Nobody has pressed the button yet, and nothing was deployed.

- `deploy/` holds the files the brief lists. `deploy/deploy.mjs` does the four steps and names the one that fails. It also stops if `WRANGLER_CI_OVERRIDE_NAME` is not set, since the release would otherwise deploy to `graeae`.
- `test/deploy/deploy.spec.ts` runs the script as a process, in `pnpm test`, with real git and pnpm on a local stand-in for this repo: version order, no network, no release tag, a release that cannot be fetched, a failing install, a failing deploy, no Worker name, and no pnpm on the machine. One more test checks that the form asks for the same five secrets `wrangler.jsonc` requires.
- The folder on its own, started with `npm run deploy` in an empty environment, fetched v0.1.2 from GitHub, installed and built it, and reached `--dry-run: exiting now.` under another Worker name, with all five dummy secrets bound and none printed. The default pnpm was 9.10.0 through corepack, as on Cloudflare's machine; the release switched it to its own 12.9.0 [measured].
- `pnpm run deploy --name` is written down as a promise in both scripts.

The trial still has to show: everything under "Not yet known", and whether Cloudflare's machine has `pnpm` when the copy's `package.json` does not name it [unverified]. If not, the build says `(pnpm: ENOENT)`.

**Part 2 is built, and Part 3 is written on a branch of its own (2026-12-23).** Nothing was deployed.

- Part 2 is on `t3/deploy-from-browser-parts-2-3`. Part 3 (both READMEs, the spec's lines on deploying, one CHANGELOG line) is on `t3/deploy-from-browser-readme`, on top of it. **Merge Part 3 only once a release has Part 2**, since the button deploys the newest release.

What changed in Part 2:

- **Until there is an owner,** a GET of any address outside `/api/` and `/assets/` redirects to `/setup`, which has the one field. `POST /api/setup` then answers `{ problem: "wrong" }` or `{ problem: "unusable" }` (the instance's own secret is missing or short). Once there is an owner, both get the same refusal as any other address.
- **The media check is a request of its own,** `POST /api/owner/media-check`, sent by the page after setup has answered and again by "Check again". So the browser has its cookie before Cloudflare is asked anything, and a check with no answer leads on into the room.
- **What counts as a refusal** is a 401, 403 or 404. Anything else, a 400 included, is not reported.
- **What the check leaves:** a media connection on no record, which no browser joins, and a relay credential for 60 seconds, the shortest Cloudflare allows [doc], handed to nobody.
- "Can take a minute" is said only of the media server application, since that is all Cloudflare says it of.
- `/setup#<secret>` is also read when it is typed into a setup page already open. That used to do nothing.

How it was checked, all on the fakes:

- `pnpm test`: 620 Vitest tests and 156 Playwright tests pass. Typecheck and lint pass.
- `test/browser/first-setup.spec.ts` holds the journeys of an instance with no owner. They run before the others, as a Playwright project of their own.
- `pnpm capture`: the setup states are in both languages (`setup--*`), in a `setup.capture.ts` of their own. The whole run passes.

What was left then is in the next comment, with what the trial has settled since.

**The owner's trial of the button (2026-12-23), with v0.1.2 on a Worker called `graeae-trial`.** The details are in [the research](../../../docs/research/easier-deploying.md), "What the trial showed".

- **It works.** The button takes a branch and a folder, the form accepts our `wrangler.jsonc`, the secrets were on the Worker before the first build, and pnpm was on the machine. The first build took 1 min 32 s. Setup worked and a share started [measured].
- **"Retry build" is refused on the first build**, the one that made the repo: "Cannot retry a build that was created with a seed_repo override" [measured]. An edit on github.com started a build that succeeded, and "Retry build" on that one succeeded too [measured]. So `deploy/README.md` and the READMEs now lead with the edit. A first build that fails needs the edit as well [inferred].
- **An expired GitHub token** stopped the first press. Uninstalling Cloudflare's app from GitHub and installing it again mended it [measured].
- **The README's own button is still to be pressed:** the trial's pointed at the branch `deploy-button-trial`, so that criterion stays unticked.
- Nothing checks the text of `deploy/README.md`: `test/deploy` reads only the form's files (`package.json`, `.dev.vars.example`, `wrangler.jsonc`) and runs the script.

What is left, in order, is under "Not yet known".

Also open:

- `pnpm run deploy` from a clone was not run for this ticket. What it changed in `scripts/deploy.mjs` is the promise in its header (`b1cb0d64`), and nothing in the config. [Ticket 72](72-deploy-fails-on-windows.md) changed how the script starts programs, and its deploy to `graeae-test` from a clone (version `40b4df7e-a80c-4cc1-8b03-f8b1c84f00fa`) is the check that it works as before.
- In Part 3, never seen: that editing two secrets in the dashboard and pressing **Deploy** once changes both, and deleting the Worker from its **Settings** page. GitLab, too.
- The form has "Enable Preview builds" on, with `npx wrangler preview`. What that does on a branch of the copy other than `main` is not known [unverified]. The READMEs have people commit to `main`.

**The review's fixes (2026-12-23),** on `t3/fix-v1-phone-deploy-review-findings`, `02fa1f59` and `0161d2aa`. Deployed to `graeae-test` as version `0403d59b-879d-4b99-8af0-c6278a1042e2`, with [ticket 74's](74-the-room-on-a-phone.md), whose comment has the test counts.

- **A silent Cloudflare held setup up for as long as 10 seconds**, the instance's own limit on each call [source]. Setup now goes on into the room after 3 seconds, and an answer that comes later changes nothing. "Check again" still waits for the whole answer. The new journey in `setup.spec.ts` failed first.
- The page sets `SETUP_SECRET` and `.secrets` in mono, and a browser's translation leaves them alone.
- This ticket is `ready-for-human`: what is left is under "Not yet known", with the steps.
- **Part 3's changelog line goes into the release after the one that ships the setup page.** Until then it stays on `t3/deploy-from-browser-readme`, which now has this branch merged in.

**The trial's update and wrong value (2026-12-23),** both done by the owner on `graeae-trial`. The details are in [the research](../../../docs/research/easier-deploying.md), sections 2 and 3.

- **The update works.** An edit on github.com took it from v0.1.2 to v0.1.3. The owner was still signed in, the room was there and a share started. "Retry build" on that build succeeded [measured]. The instance held only the owner and the first room, and v0.1.3 has no migration, so other members and more rooms were not part of the check.
- **A wrong App Secret is named.** With the right App ID, setup named `SFU_APP_ID` and `SFU_APP_SECRET`. With the right value back, "Check again" went into the room and a share started [measured]. That a timeout is not reported as a wrong value rests on the tests.
- **The dashboard's word is "Rotate",** and the box it gives is empty. The owner was stuck on "edit", so both READMEs now say "Rotate". The setup page still says "change the secrets": that is in the app, so it would reach people with the next release.
- The trial is deleted. What is left is the walkthrough (step 5).

**The install steps left the README (2026-12-23),** at the owner's request, so that people read it. `INSTALL.md` and `INSTALL.pt-BR.md` now have the browser and command line steps, updating, and looking after an instance, moved with their wording unchanged. The READMEs keep the button with a three-step summary and a link to the guide. Where this ticket says the README has those steps, read the guide.
