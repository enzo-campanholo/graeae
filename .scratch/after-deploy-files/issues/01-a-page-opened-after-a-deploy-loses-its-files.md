# 01: A page opened just after a deploy can load without its stylesheet

Type: task
Status: resolved
Blocked by: none

Seen once, on a deployed test instance. The new version's instance started at 14:46:13.9 and served `/invite/…`. At 14:46:19.920 it logged `GET /assets/index-BvFoWhrw.css` 404, "not a remembered device", though the file is the new build's own. The page ran with its script and without its main stylesheet until it was reloaded [measured: the instance's logs, a window of 20 minutes].

## Cause

graeae's code, set off by how Cloudflare spreads a deploy. The Worker looks for a build file in its own version's assets and passes a miss to the instance, and the instance refused it without looking in its own.

- A version holds only its own files: `env.ASSETS` never searches another version's [doc: [bindings](https://developers.cloudflare.com/workers/static-assets/binding/)].
- A deploy takes up to a few seconds to reach every location. Until then a page can come from the new version and its files be asked of the old one [doc: [version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/)].
- The Worker and the instance can also be of different versions [doc: [Durable Objects, known issues](https://developers.cloudflare.com/durable-objects/platform/known-issues/#code-updates)]. The page is always the instance's [source: `src/instance/answers.ts`].
- So in the failure seen, a Worker still on the old version missed the file and passed it on to an instance that held it [inferred]. The Worker logs nothing on this path, so its version is not known.

**The other explanation that fits:** the Worker was new, and its assets failed to give the file. The asset service answers 500 when a file in the manifest is not yet readable from its store [source: miniflare's copy of `asset-worker`], and the Worker passes that on as a miss too. It is less likely, as the documented case matches every fact. The fix gives that file a second try, which may also fail.

**The same fault the other way round,** seen later on the test instance (see Comments): a busy instance keeps its old code for up to 5 minutes after a deploy [doc: [code updates](https://developers.cloudflare.com/durable-objects/deployments/durable-objects-code-updates/)], and serves the old page. Every Worker is new by then and lacks the files that page names, so a page opened in those minutes could get neither script nor styles [inferred].

## Change

- **The instance looks in its own build for a file under `/assets/` before anything else** (`builtFile` in `src/instance/answers.ts`, which the Worker now uses too). There is no retry and no waiting. This covers both directions, since whichever version the instance runs, it holds the files of the page it served.
- The file goes out as the binding gave it, to anyone, with no device cookie, so it matches the Worker's own answer. A miss is refused as before.
- **Logs:** no new event. An `http` line under `/assets/` with status 200 or 304 is this case, served (`src/shared/log.ts`).
- **Harness:** `instance.throughAnotherVersion` sends a request through the Worker's real code with assets that miss everything. One test run has one version, so this stands in for the second.

## When it takes effect

- New instance, old Worker: from the first deploy of this change. The Worker already in place passes its misses on.
- Old instance, new Worker: from the deploy after that one, since the old instance has to have the change.

## Checked

| Check | Result |
|---|---|
| `test/nothing-here.test.ts` before the change to `src/` | 2 failed, 4 passed: the file is answered 404, `no-store`, `text/html`; and `expected 404 to be 304` |
| The same after it | 6 passed |
| Status, headers and body of every file the page names, from the instance and from the Worker, with and without a device cookie | Equal. `CF-Cache-Status` is left out: it says whether Cloudflare's cache held the file |
| A file no build has, `/assets/`, and a `POST` to a real file | The same refusal as any other address, `Cache-Control: no-store` |
| `pnpm typecheck`, `pnpm lint` | Both pass |
| `pnpm test`, both fixes of `fix/after-deploy-files` in | Vitest 634 passed in 43 files; Playwright 173 passed in 11.2 min; none failed |

- [x] Checked on the test instance.

## What is left

- **A page from the old instance whose files are asked for after that instance has moved to the new version.** No version running holds them. It needs the update to fall between the page and its files, and a reload puts it right.
- **A page left open across a deploy** can no longer load the dinosaur game if it had not been opened yet: it is the one part of the app fetched later (`Room.svelte`), and the new version lacks the old file.
- Both would need each release to carry the last one's files.

## Comments

### Handoff

Checked on `graeae-test` over two deploys. During each, a script opened the page as a stranger twice a second for 100 seconds and asked at once for every file it named: 140 pages and 700 files a deploy [measured].

| Deploy | The instance in place before it | Files missed |
|---|---|---|
| The first with this change, version `23f51ec8-b499-4edf-9065-a8b0ab3d11a9` | Without it | 32, all 404, over 18 seconds |
| The next, version `0b3b5bc4-06ac-47e0-9282-ab1cb213d40c` | With it | None |

- The 32 were the old build's files, named by the old page: the old instance still served that page while the Workers were new. So the fault the other way round is not rare: it came up for 18 seconds of the first deploy.
- In the second deploy the old instance gave 43 of the old build's files itself, each with 200 [measured: the instance's logs, `http` lines under `/assets/`]. Before this change it would have refused them.
- The direction first reported (new instance, old Worker) came up in the first deploy: the new instance gave 13 of its own new files itself, each with 200 [measured: the same lines]. A Worker of the same version would have had them, so without this change those would have been refused as well.
- An instance without this change shows the fault once more, on the deploy that brings it.

What is left is as above.
