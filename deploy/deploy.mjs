// Deploys graeae's newest release to the Worker this repository is connected to. Cloudflare
// runs it (`npm run deploy`) on its build machine, for the first deploy and at every build after.
//
// It finds the newest release, fetches it, installs what it is built with, and runs that
// release's own `pnpm run deploy --name <the Worker's name>`. Do not add to it: this file is
// copied once, when someone presses the button, and never updated. Anything that may change
// belongs in the release's `scripts/deploy.mjs`, which promises to keep `--name` working.

import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GRAEAE = "https://github.com/enzo-campanholo/graeae.git";

/** @param {string} why @returns {never} */
function stop(why) {
  console.error(`\nThe deploy failed: ${why}.`);
  process.exit(1);
}

/**
 * Runs a program, or stops the build and says what `failed`.
 * @param {string} failed @param {string} program @param {string[]} args
 * @param {{ cwd?: string, keep?: boolean }} [options] `keep` gives back what it prints instead of showing it.
 * @returns {string}
 */
function run(failed, program, args, { cwd, keep = false } = {}) {
  const { status, stdout, error } = spawnSync(program, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", keep ? "pipe" : "inherit", "inherit"],
    // Nobody is there to answer git if it asks for a login.
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
  if (error) stop(`${failed} (${program}: ${"code" in error ? error.code : error.message})`);
  if (status !== 0) stop(failed);
  return stdout ?? "";
}

/**
 * The newest release tag in what `git ls-remote` printed: `vN.N.N` and nothing else, in version order.
 * @param {string} listed
 */
function newestRelease(listed) {
  return [...listed.matchAll(/\trefs\/tags\/(v(\d+)\.(\d+)\.(\d+))$/gm)]
    .map(([, tag = "", ...version]) => ({ tag, version: version.map(Number) }))
    .sort((a, b) => b.version.map((part, i) => part - (a.version[i] ?? 0)).find((difference) => difference !== 0) ?? 0)
    .at(0)?.tag;
}

// Without its name, the release would look for the secrets on, and deploy to, a Worker called `graeae`.
const name = process.env.WRANGLER_CI_OVERRIDE_NAME;
if (!name) stop("WRANGLER_CI_OVERRIDE_NAME does not say which Worker to deploy to. Cloudflare's builds set it");

const listed = run("could not read graeae's releases", "git", ["ls-remote", "--tags", "--refs", GRAEAE], { keep: true });
const release = newestRelease(listed) ?? stop(`graeae has no release (a vN.N.N tag) at ${GRAEAE}`);
console.log(`Deploying graeae ${release} to the Worker ${name}`);

const cwd = join(mkdtempSync(join(tmpdir(), "graeae-")), "graeae");
const quiet = ["-c", "advice.detachedHead=false"];
run(`could not fetch graeae ${release}`, "git", [...quiet, "clone", "--depth", "1", "--branch", release, GRAEAE, cwd]);
run(`could not install what graeae ${release} is built with`, "pnpm", ["install", "--frozen-lockfile"], { cwd });
run(`graeae ${release} did not deploy`, "pnpm", ["run", "deploy", "--name", name], { cwd });
