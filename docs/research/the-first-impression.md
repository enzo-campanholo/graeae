# The first impression, and the owner's upkeep

Researched 2026-12-24, against `91b0d6fd` on `feat/road-to-1.0`, whose README and INSTALL are the ones on
`main`, and on the built app on the fakes in headless Chromium 159. The GitHub repository, GitHub's docs
and Cloudflare's docs were read the same day.
[Ticket](../../.scratch/road-to-1.0/issues/04-the-first-impression.md).

## Summary

The repository's page is sound: it says what graeae is, shows it, and I found no false claim in the README.
What would stop people comes later, in the deploy and in the owner's first minutes. Most of it is a missing
sentence.

| # | What gets in the way | Who | Size | Verdict |
| --- | --- | --- | --- | --- |
| 1 | The guide asks for a secret that Chrome's own password manager does not make | a deployer | S, docs | **before 1.0** |
| 2 | Friends see the owner as "Owner", in "First room", in English in either language | everyone | S | **before 1.0** |
| 3 | Nothing says which release runs, or that a newer one is out | the owner | S | **before 1.0** |
| 4 | The instance's address may carry the owner's email name, and nothing says to look before sharing it | the owner | S, docs | **before 1.0** |
| 5 | Four sentences in the guides and on the setup page are out of date | the owner | S | **before 1.0** |
| 6 | Media secrets that stop working after setup are never named | the owner | S for a sentence, M in the app | the sentence **before 1.0**, the app after |
| 7 | An invite pasted into Discord gives a preview nothing but the word "graeae" | a friend | S | after |
| 8 | GitHub's settings: no private way to report a hole, no preview image | a newcomer | S, the owner's to do | done, 2026-12-26 |

**Telling an owner about releases:** show the version at the foot of the owner page, linked to the
releases, and add a step to the guide that has GitHub email them about new ones. No new calls. The
comparison is in [finding 3](#3-which-release-and-is-there-a-newer-one).

No fix here was tried: each is **[inferred]** from the code. How often each thing happens is
**[inferred]** too.

## 1. A secret their password manager cannot make

**The scene.** Someone who has never used a terminal reads "have your password manager make 64 letters and
numbers, with no symbols". Their password manager is the one in Chrome. It suggests a password of 15
characters, and the code holds no other default length
([`password_generator.cc:27`](https://chromium.googlesource.com/chromium/src/+/refs/branch-heads/8127/components/password_manager/core/browser/generation/password_generator.cc),
Chromium 158) **[source]**. The guide offers no other way in the browser. The command that makes one is
in the command line section, and needs Node.js.

If they use the 15 characters, the build succeeds. Setup then says that no secret works yet, because this
one is shorter than 32 characters, and where to change it (`setup-secret.ts:21`) **[source]**. So they are
not stuck for good, but they lose a round through the dashboard at the last step.

**Smallest change.** Name a page that makes one. [Bitwarden's generator](https://bitwarden.com/password-generator/)
goes up to 128 characters **[doc]**. Say too that anything under 32 is refused. **Files:** `INSTALL.md` and
`README.md` in both languages, and the `SETUP_SECRET` text in `deploy/package.json`, which the button's
form shows. **Size** S. **Risk:** none. **Verdict: before 1.0,** and before the planned walkthrough, which
would otherwise probably stop here.

## 2. The owner is called "Owner"

**The scene.** The owner sets up, invites Bia and goes back to the room. Bia, on a Portuguese browser,
lands in "First room" with someone called "Owner", inside an otherwise Portuguese page. When the owner
shares, it reads "Owner · screen". Every new instance starts this way. **[measured]**

The owner can fix both, on the You page and under Rooms. Nothing says so, in the app or in the guide.
Invites ask for a name for everyone else, so the owner is the one person never asked.

**Cause.** Both names are constants, stored at setup (`src/instance/people.ts:24-25`) **[source]**. Ticket 03
of v1 left them "for the owner to change if they like", so they are not a settled call.

**Smallest change.** Add a "Display name" field to the setup form, under the secret. If it is left empty,
or setup came by `/setup#<secret>`, the name stays "Owner". It is the field every invite has, not a tour. For
the room, add a sentence to the guide's step 5: rename it under Rooms before you invite anyone. **Files:**
`Setup.svelte`, `instance.ts` (`setup`), `people.ts` (`becomeOwner`), `api.ts`, both catalogs, both guides;
`test/setup.test.ts`, `first-setup.spec.ts`, `setup.capture.ts`. **Size** S. **Risk:** low.
**Verdict: before 1.0.** It is the first thing each friend sees. If it is not built, the guide's
sentence should cover both names.

## 3. Which release, and is there a newer one

**The scene.** An owner deploys in January. A release in March fixes a hole. Nothing tells them, and if
they wonder, no page says which release they run. The build's stamp reaches only the logs
(`instance.ts:139`, `src/app/lib/log.ts:84`) **[source]**.

**What is there to build on.** The page already carries the stamp as `__GRAEAE_BUILD__`, so showing it needs
no request. It reads `v0.1.3` for a clone of the tag at depth 1, which is what the button's script makes
**[measured]**. Both ways of deploying build from the tag, so both show it. It needs annotated tags, which
all four are. Between releases it reads like `v0.1.3-15-g7125992e`. The pages have no content security
policy, or any other security header, so none stands in the way of a call **[measured]**.

| Way | Tells an owner who does nothing | What leaves, and to whom | What else |
| --- | --- | --- | --- |
| The owner's browser asks GitHub as the owner page opens | Yes, when they open it | GitHub gets the owner's IP address and, in `Origin`, the instance's address. `no-referrer` does not remove `Origin` **[inferred]** | Works from a page: `Access-Control-Allow-Origin: *`, 60 requests an hour for each IP address **[measured]** |
| The instance asks once a day | Yes, when they open it | GitHub gets a Cloudflare address, plus `CF-Worker`, which names the zone that owns the Worker ([Cloudflare](https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-worker)) **[doc]** | The 60 an hour go by IP address ([GitHub](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)) **[doc]**, which other people's Workers probably share **[inferred]**. Needs a `User-Agent` (403 without) **[measured]**, stored state and an alarm |
| A version line that links to the releases | No, but one press answers it | Nothing until they press | No state, no failure to handle |
| GitHub's own notice: Watch › Custom › Releases ([GitHub](https://docs.github.com/en/account-and-profile/managing-subscriptions-and-notifications-on-github/setting-up-notifications/configuring-notifications)) **[doc]** | No: one step, once | Nothing from the instance. GitHub learns that this account watches graeae | Reaches an owner who never opens the owner page. Needs a GitHub account, which everyone who used the button has |

**Recommendation: the last two together.**

- **The line.** At the foot of the owner page's navigation, under the usage meter: `v0.1.3`, small and dim,
  linking to `https://github.com/enzo-campanholo/graeae/releases` in a new tab with `noreferrer`. The
  newest release is at the top there, and each entry opens with its manual step if it has one.
- **The step.** In INSTALL, after "Invite people": on graeae's GitHub page, choose **Watch › Custom ›
  Releases**, and GitHub tells you when there is a new one. Put the same line under "Updating" there and in
  `deploy/README.md`.

**Why.**

- Owner chores are rare (`PRODUCT.md`), so a notice on the owner page would wait there unseen. GitHub's
  notice goes to the owner.
- Today an instance and its members' browsers call nobody but Cloudflare. A background call to GitHub ends
  that, for a notice that would be seen late. It would be the first such call, so it is the owner's to allow.
- A "check now" button would cost the same press as the link and do less.

**What it gives up.** An owner who skips the step is never told. If the project's owner wants that
covered, build the first way: from the owner page only, at most once a day (remembered in the browser),
silent on any failure, and off in the fake-media build so that no test calls GitHub. Do not build the
second: it costs the most and is the one whose limit is shared.

**A fork.** The link names this repository, and so does `deploy/deploy.mjs`. A fork that makes its own
releases changes both. Keep the address in one constant.

**Files:** `Owner.svelte`, one string in both catalogs, `DESIGN.md` (the owner page), a journey; the guides
and `deploy/README.md`. **Size** S. **Risk:** low. **Verdict: before 1.0:** a copy of `deploy/README.md` is never
updated, and an instance deployed before the line exists cannot show it.

**[Serve the build stamp](../../.scratch/agent-environment/issues/03-serve-the-build-stamp.md): after,** as
[What can still break](what-can-still-break.md) ruled. The line does not need it. It would give a stranger
nothing new either: the stamp is already in the page's script, which anyone can fetch **[measured]**.

## 4. The address may carry the owner's name

**The scene.** The instance lands on `<name>.<your subdomain>.workers.dev`. The owner chose the first part.
Cloudflare chose the second, and people in Cloudflare's community report that it came from their email
address or their name ([one](https://community.cloudflare.com/t/my-first-and-last-name-are-in-the-worker-urls-can-this-be-changed/820168),
[another](https://community.cloudflare.com/t/change-account-name-in-worker-url/539680)). I read those
through a search only, and Cloudflare's docs do not say how it is chosen **[unverified]**. The owner then
pastes that address into Discord. For friends that hardly matters. For someone known online by a nickname it may.

It can be changed under Workers & Pages, **Change** beside "Your subdomain"
([Cloudflare](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)) **[doc]**. Browsers
are remembered per address, so changing it after inviting makes everyone a stranger **[inferred]**. INSTALL
says that of a custom hostname and says nothing of the subdomain.

**Smallest change.** Two sentences at the start of "3. Set it up", in both guides: look at the address, and
change the subdomain now if it says more about you than you want. **Size** S. **Risk:** none.
**Verdict: before 1.0:** it is cheap now, and later it costs every invite again.

## 5. Four sentences out of date

- **"3 days of logs (7 from 1 December 2026)"** (`INSTALL.md:128`, and the Portuguese). That day has passed,
  and Cloudflare now lists 7 days at most ([Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/#limits)) **[doc]**.
- **"It is unverified whether deleting the key ends the credentials"** (`INSTALL.md`, "Emergency stop", and the
  Portuguese). Cloudflare answers it now: relays refuse them once they check that the key is still active, which is
  "not an immediate cutoff" ([TURN](https://developers.cloudflare.com/realtime/turn/generate-credentials/)) **[doc]**.
- **`deploy/README.md` sends its owner to the README** for setting up and looking after an instance. Those
  steps moved to `INSTALL.md`. Every copy keeps the old line for good.
- **The setup page says "change them"** in the dashboard, where the button says "Rotate". The trial's owner
  was stuck on that word ([ticket 73](../../.scratch/v1-build/issues/73-deploy-from-the-browser.md)), and only the
  guides were mended. `whereToFix` and `secretUnusable`, in both catalogs.

**Size** S in all. **Risk:** none. **Verdict: before 1.0.**

## 6. Media secrets that stop working later

**The scene.** An owner rotates a media secret and pastes the wrong one, or tidies the dashboard and
deletes the application. Every share then says "Your webcam share didn't start. Try again.", to the owner as
to everyone else **[source]** (`room-client.svelte.ts:376`). Only the logs hold Cloudflare's refusal. Rare.
The secrets do not run out by themselves: a TURN key is valid until it is deleted **[doc]**, and nothing I
read gives the App Secret an end **[unverified]**.

Setup's check already names a refused pair, and only setup asks for it. The way back to it is
`/setup#<setup secret>`, which also signs the owner out everywhere else.

**Smallest change now.** A sentence in "Rotating a secret": afterwards, share your webcam to check. If it does
not start, open `/setup#<your setup secret>`, which names the pair Cloudflare refuses, and which signs out your
other devices. **Size** S. **Before 1.0.**

**In the app.** When a share cannot start and the member is the owner, the page could call the check that
exists (`POST /api/owner/media-check`) and show setup's words. **Size** M. **After:** it follows an owner's own
change, which they will suspect first.

## 7. What a pasted address shows

Fetched as Discord's crawler names itself, at Seam 1 **[measured]**:

| Address | Answer |
| --- | --- |
| Any page, before setup | 302 to `/setup`, then 200, title "graeae" |
| `/`, a room, `/setup`, a used or made-up invite, `/robots.txt` | 404, title "graeae" |
| An invite that still works | 200, title "graeae" |

All carry `noindex`, and none has a description or a preview tag. The friend's name is not in the page. What
Discord draws from a title alone is **[unverified]**: the guides I found disagree, and none is Discord's.
At best it is a card that says "graeae". The friend gets a long address from a name they may not know.

**Smallest change.** On a working invite only, a title and a sentence: "graeae: Your invite. Open it in the
browser you'll use." The instance does not know the friend's language, so it would say both. Never put the
name in it, since a preview stays in the channel. **Files:** `answers.ts`, `instance.ts`, `test/invites.test.ts`.
**Size** S. **Risk:** low, as refused pages stay identical. **Verdict: after.** The owner sends the link to a
friend they are talking to. To settle it, paste a working invite into Discord and look.

**A stranger who opens the address** sees the mark, "Nothing here" and "If someone sent you a link, ask them
for a new one." **[measured]** They learn that it is graeae, from the tab's title, and which build, from the script. They do not
learn whose it is or whether a room exists. That is what the spec promises. **The tab** has a title for
each page ("First room · graeae", "Invite · graeae") and the three-dot icon in both themes. Sound.

## 8. GitHub's settings

**Done since, 2026-12-26 [measured]:** private vulnerability reporting is on, and the repository has a preview
image. What follows is what was found on 24 December.

The owner's to change, all optional **[measured]** unless marked:

- **Private vulnerability reporting is off,** and there is no security policy. Someone who finds a hole can
  only open a public issue. Settings › Security. The most useful of these.
- **No preview image.** A link to the repository shows GitHub's card with its name and description. The room
  screenshot at 1280x640 would show the app
  ([GitHub](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview)) **[doc]**.
- **The wiki and projects tabs are on.** I did not check whether either holds anything.

The description, topics and licence are right. The four releases match the tags and the changelog.

## Is the README true today

Yes, as far as the code and the docs can say.

**The screenshots are current.** I built their scene again in today's app, at the same size: the same
people, shares, captions and buttons, each in the same place **[measured]**. For the focus pair I compared
the capture of ticket 73, whose interface code is today's: the layout agrees. The two Portuguese ones say today's
words. The pictures in them are drawings, which suits `PRODUCT.md`: no real people.

**The claims,** checked against the code or a doc:

| Claim | |
| --- | --- |
| 1080p60 at up to 12 Mbps, webcams at 720p30 | True for Chromium (`encoding.ts:125`, `:144`) **[source]**. Firefox sends 1080p30 at 6 Mbps, and the platform table promises it no quality |
| Remembered for 400 days; an invite works once, for 7 days | True (`people.ts:10`, `:13`) **[source]** |
| The budget starts at 1,000 GB, and relay watching counts twice | True (`usage.ts:61`, `:57`) **[source]** |
| graeae "does not switch the share to 720p or warn about low upload speed" | True. The code for both is there, switched off (`STEP_DOWN`, `sending.ts`) **[source]** |
| "Strangers who open any address see only Nothing here" | True once there is an owner **[measured]**. Before that they see the setup page, as INSTALL says |
| Discord's ban in Brazil | True as a reason. A court allowed video back on 3 December 2026 for adults with a verified age ([CNN Brasil](https://www.cnnbrasil.com.br/politica/justica-libera-lives-no-discord-para-maiores-de-18-anos/)). I found nothing that says Discord has turned it on **[unverified]**. The README's "Even if sharing returns behind account verification" already covers it. Read that paragraph again on the day of 1.0 ([ticket 20](../../.scratch/road-to-1.0/issues/20-the-readmes-opening-before-1.0.md)) |
| "About half an hour" | Nobody new has timed it. The owner dropped the walkthrough that would have (ticket 73, 2026-12-26) |

**The first screen** gives the name, one sentence, the reason and then the picture, in both languages.
"No accounts, no logins, nothing to install" is the first thing a friend would ask, and it is third in the list.
GitHub puts 39 files and folders above it all, so the description beside them is what is read first, and it is good.

## Looked at and found sound

- **Setup and the empty instance** **[measured]**, in English and, for setup and the friend's pages, in
  Portuguese. Setup is one field. The empty room offers to share. People and Invites say what will
  appear and when, and the invite form opens with the only room ticked. From the gear to a link took three presses and a name.
- **The friend's side** **[measured]**: one page, one button with their name on it, then the room.
- **Setup's errors** (captures of ticket 73): wrong, short, refused and missing each say what to do, bar the word in finding 5.
- **Every relative link and anchor** in both READMEs, both guides and the changelog resolves **[measured]**.
- **The guides against the scripts** **[source]**: `--name`, the blank-line refusal, the missing-secret refusal
  and the "Missing required secrets" warning are as described. The two languages say the same thing.

## Not checked

- Cloudflare's dashboard, the button's form and a real deploy. The steps there rest on the trial in
  [Deploying without a terminal](easier-deploying.md).
- Discord's preview, and whether Discord's video is back in Brazil.
- A share with refused media secrets in the running app: the browser lock was taken. Finding 6 rests on the code.
- GitHub's page as a signed-out visitor sees it.

## How to repeat it

The script is in `.review/first/`, on this machine only:
`bash scripts/shell.sh "bash scripts/heavy.sh 'bash scripts/fake-media-build.sh && node .review/first/walk.mjs'"`.
It opens a fresh instance in both languages, sets it up, visits each section of the owner page, invites a friend, joins
as them, looks as a stranger, and builds the README's scene. For finding 7, fetch each address at Seam 1 with
`redirect: "manual"` and read the status, the title and the `meta` tags.
