// The setup secret: the value the deployer sets, which makes a browser the owner's
// device. It is the owner's way in on a fresh instance and the way back in after losing
// every device.

import { MEDIA_SECRETS, type MediaSecret, type SetupProblem } from "../shared/api.ts";
import { hash } from "./people.ts";

/** Shorter than this, the setup secret could be guessed, so setup is refused entirely. */
export const SETUP_SECRET_MIN_LENGTH = 32;

/** The secrets besides the setup secret that a working instance needs. */
const OTHER_SECRETS = Object.values(MEDIA_SECRETS).flat();

/**
 * What keeps `offered` from setting the instance up: null when it is the setup secret,
 * "unusable" when the instance's own is missing or too short, so none is. The spaces a
 * paste may put around either are ignored.
 */
export async function setupProblem(env: Env, offered: unknown): Promise<SetupProblem | null> {
  const secret = configured(env, "SETUP_SECRET");
  if (secret === null || secret.length < SETUP_SECRET_MIN_LENGTH) return "unusable";
  if (typeof offered !== "string") return "wrong";
  // Compared as hashes, so the comparison takes the same time whatever was offered.
  const encoder = new TextEncoder();
  const [want, got] = await Promise.all([hash(secret), hash(offered.trim())]);
  return crypto.subtle.timingSafeEqual(encoder.encode(want), encoder.encode(got)) ? null : "wrong";
}

/** The other secrets the deploy left unset, named for someone who holds the setup secret. */
export function missingSecrets(env: Env): MediaSecret[] {
  return OTHER_SECRETS.filter((name) => configured(env, name) === null);
}

function configured(env: Env, name: keyof Env): string | null {
  const value: unknown = env[name];
  return typeof value === "string" ? value.trim() || null : null;
}
