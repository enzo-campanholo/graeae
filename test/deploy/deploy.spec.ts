// The deploy script the "Deploy to Cloudflare" button copies (`deploy/deploy.mjs`), run as
// Cloudflare's build machine runs it: a process, judged by what it prints and its exit
// status. A copy never gets a newer script, so what it does here it does for good.
//
// Git and pnpm are the real ones. Only graeae's address is changed, by git's own
// `insteadOf`, to a repository made here, whose releases have a `deploy` script that prints
// what it was given. Nothing here uses the network or Cloudflare. Run by `pnpm test`, in the
// "deploy folder" project of `playwright.config.ts`.

import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const SCRIPT = fileURLToPath(new URL("../../deploy/deploy.mjs", import.meta.url));
const GRAEAE = "https://github.com/enzo-campanholo/graeae.git";
const NAME = "friday-room";

let scratch: string;
let graeae: string;

/**
 * An environment with nothing of the caller's but the programs: the pre-push hook runs these
 * tests with git's own variables set, and a `git init` that heard them would write to this repo.
 */
function environment(extra: Record<string, string> = {}): Record<string, string> {
  return {
    PATH: process.env.PATH ?? "",
    HOME: join(scratch, "home"),
    TMPDIR: join(scratch, "tmp"),
    CI: "true",
    GIT_CONFIG_NOSYSTEM: "1",
    ...extra,
  };
}

function git(...args: string[]) {
  execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args], {
    cwd: graeae,
    env: environment(),
    stdio: "pipe",
  });
}

/** Commits a graeae whose `deploy` says which one it is and what it was given, or one with `other` in its package.json. */
function commit(version: string, other: object = {}) {
  const deploy = `node -e "console.log('DEPLOYED ${version}', JSON.stringify(process.argv.slice(1)))" --`;
  writeFileSync(join(graeae, "package.json"), JSON.stringify({ name: "graeae", private: true, scripts: { deploy }, ...other }));
  writeFileSync(join(graeae, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n\nimporters:\n\n  .: {}\n");
  git("add", "-A");
  git("commit", "-q", "-m", version);
}

function release(tag: string, other?: object) {
  commit(tag, other);
  git("tag", "-a", "-m", tag, tag);
}

/** Runs the script with graeae's address leading to `address`, as the Worker `NAME`. */
function deploy({ address = `file://${graeae}`, env = {} }: { address?: string; env?: Record<string, string> } = {}) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT], {
    cwd: join(scratch, "copy"),
    encoding: "utf8",
    env: environment({
      WRANGLER_CI_OVERRIDE_NAME: NAME,
      GIT_CONFIG_COUNT: "1",
      GIT_CONFIG_KEY_0: `url.${address}.insteadOf`,
      GIT_CONFIG_VALUE_0: GRAEAE,
      ...env,
    }),
  });
  return { status, stdout, stderr };
}

test.beforeEach(() => {
  scratch = mkdtempSync(join(tmpdir(), "graeae-deploy-test-"));
  graeae = join(scratch, "graeae");
  for (const folder of ["graeae", "home", "tmp", "copy"]) mkdirSync(join(scratch, folder));
  git("init", "-q", "-b", "main");
});

test.afterEach(() => {
  rmSync(scratch, { recursive: true, force: true });
});

test("the newest release is deployed, under the Worker's own name", () => {
  release("v0.9.0");
  release("v0.10.0");
  release("v0.2.0");
  // None of these is a release, and nor is what `main` holds.
  for (const tag of ["v1.0.0-rc.1", "v3", "4.0.0", "old-v5.0.0", "v6.0.0.1"]) release(tag);
  commit("main");

  const { status, stdout, stderr } = deploy();

  expect(stderr).not.toContain("The deploy failed");
  expect(stdout).toContain("Deploying graeae v0.10.0");
  expect(stdout).toContain(`DEPLOYED v0.10.0 ["--name","${NAME}"]`);
  expect(status).toBe(0);
});

test("with no network, the build fails and says graeae's releases could not be read", () => {
  // Nothing listens on port 1, so git is refused at once.
  const { status, stdout, stderr } = deploy({ address: "http://127.0.0.1:1/graeae.git" });

  expect(stderr).toContain("The deploy failed: could not read graeae's releases");
  expect(stdout).not.toContain("DEPLOYED");
  expect(status).toBe(1);
});

test("with no release tag, the build fails and says there is none", () => {
  commit("main");
  release("v1.0.0-rc.1");

  const { status, stdout, stderr } = deploy();

  expect(stderr).toContain("The deploy failed: graeae has no release");
  expect(stdout).not.toContain("DEPLOYED");
  expect(status).toBe(1);
});

test("a release that cannot be fetched fails the build and is named", () => {
  release("v0.1.0");
  // The tag is still listed, but the files it holds are gone.
  const tree = execFileSync("git", ["rev-parse", "v0.1.0^{tree}"], { cwd: graeae, env: environment(), encoding: "utf8" }).trim();
  rmSync(join(graeae, ".git/objects", tree.slice(0, 2), tree.slice(2)));

  const { status, stdout, stderr } = deploy();

  expect(stderr).toContain("The deploy failed: could not fetch graeae v0.1.0");
  expect(stdout).not.toContain("DEPLOYED");
  expect(status).toBe(1);
});

test("a failing install fails the build, and the release is not deployed", () => {
  // The lockfile does not hold what package.json asks for, which `--frozen-lockfile` refuses.
  release("v0.1.1", { dependencies: { svelte: "5.0.0" } });

  const { status, stdout, stderr } = deploy();

  expect(stdout + stderr).toContain("ERR_PNPM_OUTDATED_LOCKFILE");
  expect(stderr).toContain("The deploy failed: could not install what graeae v0.1.1 is built with");
  expect(stdout).not.toContain("DEPLOYED");
  expect(status).toBe(1);
});

test("a release whose own deploy fails fails the build", () => {
  writeFileSync(join(graeae, "refuse.mjs"), "console.error('a secret is missing'); process.exit(3);");
  release("v0.1.1", { scripts: { deploy: "node refuse.mjs" } });

  const { status, stderr } = deploy();

  expect(stderr).toContain("a secret is missing");
  expect(stderr).toContain("The deploy failed: graeae v0.1.1 did not deploy");
  expect(status).toBe(1);
});

test("without the Worker's name, the build fails before it fetches anything", () => {
  release("v0.1.0");

  const { status, stdout, stderr } = deploy({ env: { WRANGLER_CI_OVERRIDE_NAME: "" } });

  // Left to itself, the release would deploy to a Worker called `graeae`.
  expect(stderr).toContain("The deploy failed: WRANGLER_CI_OVERRIDE_NAME does not say which Worker");
  expect(stdout).not.toContain("DEPLOYED");
  expect(status).toBe(1);
});

test("a program the build machine lacks is named", () => {
  release("v0.1.0");
  const programs = join(scratch, "programs");
  mkdirSync(programs);
  const found = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8", env: environment() }).trim();
  symlinkSync(found, join(programs, "git"));

  const { status, stderr } = deploy({ env: { PATH: programs } });

  expect(stderr).toContain("The deploy failed: could not install what graeae v0.1.0 is built with (pnpm: ENOENT)");
  expect(status).toBe(1);
});

test("the button's form asks for every secret the instance needs, blank, and says where each comes from", () => {
  const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
  const needed = ["SETUP_SECRET", "SFU_APP_ID", "SFU_APP_SECRET", "TURN_KEY_ID", "TURN_KEY_TOKEN"];
  // The five the instance requires (`secrets.required`): a sixth would leave every copy made before it short.
  expect(read("wrangler.jsonc")).toContain(`"required": [${needed.map((name) => `"${name}"`).join(", ")}]`);

  const asked = read("deploy/.dev.vars.example").split("\n").filter((line) => line !== "" && !line.startsWith("#"));
  expect(asked).toEqual(needed.map((name) => `${name}=`));

  const { bindings } = (JSON.parse(read("deploy/package.json")) as { cloudflare: { bindings: Record<string, { description: string }> } }).cloudflare;
  expect(Object.keys(bindings)).toEqual(needed);
  for (const name of ["SFU_APP_ID", "SFU_APP_SECRET"]) {
    expect(bindings[name]?.description).toContain("(https://dash.cloudflare.com/?to=/:account/realtime/sfu)");
  }
  for (const name of ["TURN_KEY_ID", "TURN_KEY_TOKEN"]) {
    expect(bindings[name]?.description).toContain("(https://dash.cloudflare.com/?to=/:account/realtime/turn)");
  }
  expect(bindings.SETUP_SECRET?.description).toContain("64 letters and numbers");
});
