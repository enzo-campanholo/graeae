// The path of an installed package's own program, to start with `process.execPath`. Starting
// `pnpm exec` instead fails on Windows with pnpm from corepack: that is a `pnpm.cmd`, which
// Node cannot start without a shell (ticket 72).

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);

/** @param {string} name a package whose program has the package's name @returns {string} */
export function packageBin(name) {
  const manifest = require.resolve(`${name}/package.json`);
  /** @type {{ bin?: Record<string, string> }} */
  const { bin } = JSON.parse(readFileSync(manifest, "utf8"));
  const script = bin?.[name];
  if (!script) throw new Error(`${name} has no program called ${name}`);
  return join(dirname(manifest), script);
}
