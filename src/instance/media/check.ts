// The check of the four media values as an instance is set up: the media server and the
// relay are asked once each, so a value Cloudflare refuses is named then, rather than
// showing only as shares that never start.
//
// Neither question leaves anything the instance would see again: the media connection
// goes on no record and no browser joins it, so the media server drops it in seconds, and
// the relay credential is thrown away.

import { MEDIA_SECRETS, type MediaPart, type MediaSecret } from "../../shared/api.ts";
import { missingSecrets } from "../setup-secret.ts";
import type { MediaLayer } from "./index.ts";

/** The shortest life Cloudflare gives a relay credential. */
const CHECK_CREDENTIAL_SECONDS = 60;

/**
 * The HTTP statuses that say the values themselves are refused: an application or key
 * Cloudflare does not know (404), or a secret that is not its own (401, 403). Anything
 * else, a timeout or a failure on Cloudflare's side, says nothing of the values.
 */
const REFUSALS: readonly unknown[] = [401, 403, 404];

/** Which of the media server and the relay refuse the values `env` holds for them. One with a value missing is not asked. */
export async function refusedParts(media: MediaLayer, env: Env): Promise<MediaPart[]> {
  const missing = missingSecrets(env);
  const questions: { part: MediaPart; names: readonly MediaSecret[]; ask: () => Promise<unknown> }[] = [
    { part: "media server", names: MEDIA_SECRETS["media server"], ask: () => media.connect() },
    { part: "relay", names: MEDIA_SECRETS.relay, ask: () => media.relayCredential(CHECK_CREDENTIAL_SECONDS) },
  ];
  const answers = await Promise.all(
    questions.map(async ({ part, names, ask }) =>
      names.some((name) => missing.includes(name)) || !(await isRefused(ask)) ? [] : [part],
    ),
  );
  return answers.flat();
}

async function isRefused(ask: () => Promise<unknown>): Promise<boolean> {
  try {
    await ask();
    return false;
  } catch (error) {
    return REFUSALS.includes((error as { status?: unknown } | null)?.status);
  }
}
