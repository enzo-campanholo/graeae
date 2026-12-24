// The page's requests to its instance. The instance answers anything it refuses with
// "nothing here", so a page only learns that it was refused, never why. Each refusal, and
// each request that got no answer at all, goes in the page's log.

import { tabLog } from "./log.ts";

/** What `askAhead` asked for and no page has taken yet. */
const ahead = new Map<string, Promise<unknown>>();

/**
 * Asks for `paths` now, for a page that will want them once it knows something else: the next
 * `getJson` of each takes that answer. The function it returns forgets those nobody took, whose
 * answers would only grow old.
 */
export function askAhead(paths: readonly string[]): () => void {
  const asked = paths.map((path) => [path, getJson(path)] as const);
  for (const [path, answered] of asked) {
    // Taken or not: a failure is its taker's to handle.
    answered.catch(() => {});
    ahead.set(path, answered);
  }
  return () => {
    for (const [path, answered] of asked) if (ahead.get(path) === answered) ahead.delete(path);
  };
}

/** What the instance answers, or null when it refused. */
export async function getJson<T>(path: string): Promise<T | null> {
  const asked = ahead.get(path);
  if (asked) {
    ahead.delete(path);
    return asked as Promise<T | null>;
  }
  return answer<T>(path, await logged(path, "GET", fetch(path, { headers: { Accept: "application/json" } })));
}

/** Sends `body` as JSON. What the instance answers, or null when it refused. */
export async function postJson<T>(path: string, body: unknown): Promise<T | null> {
  return send<T>("POST", path, body);
}

async function send<T>(method: string, path: string, body: unknown): Promise<T | null> {
  const response = await logged(
    path,
    method,
    fetch(path, {
      method,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    }),
  );
  return answer<T>(path, response);
}

/** `request`, with its failure to get any answer logged. */
async function logged(path: string, method: string, request: Promise<Response>): Promise<Response> {
  try {
    return await request;
  } catch (error) {
    tabLog.warn("http.failed", { ...tabLog.where(new URL(path, window.location.href).pathname), method, error });
    throw error;
  }
}

async function answer<T>(path: string, response: Response): Promise<T | null> {
  if (!response.ok) {
    tabLog.warn("http.refused", { ...tabLog.where(new URL(path, window.location.href).pathname), status: response.status });
    return null;
  }
  return (await response.json()) as T;
}

/**
 * What a request came to, told apart where a page must not mistake one for the other (the
 * invite page): the instance's answer, its refusal (its one "nothing here", a 404), or no
 * answer from it at all (no connection, or any other status, as a 502 from on the way).
 */
export type Reply<T> = { state: "answered"; data: T } | { state: "refused" } | { state: "unreached" };

/** `GET`s `path`, or `POST`s `body` to it, telling a refusal from no answer at all. */
export async function ask<T>(path: string, body?: unknown): Promise<Reply<T>> {
  let response: Response;
  try {
    response = await logged(
      path,
      body === undefined ? "GET" : "POST",
      fetch(
        path,
        body === undefined
          ? { headers: { Accept: "application/json" } }
          : { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) },
      ),
    );
  } catch {
    return { state: "unreached" };
  }
  if (response.status === 404) {
    await answer<T>(path, response);
    return { state: "refused" };
  }
  try {
    const data = await answer<T>(path, response);
    return data === null ? { state: "unreached" } : { state: "answered", data };
  } catch {
    // A body that is not the instance's JSON came from something on the way.
    return { state: "unreached" };
  }
}

/** What a page that loads its data from the instance is showing. */
export type Load<T> = { state: "loading" } | { state: "refused" } | { state: "loaded"; data: T };

/** Loads `path` into a `Load`, calling `set` once when the answer arrives. */
export function load<T>(path: string, set: (value: Load<T>) => void) {
  getJson<T>(path)
    .then((data) => set(data === null ? { state: "refused" } : { state: "loaded", data }))
    .catch(() => set({ state: "refused" }));
}

/** Sends `body` as JSON to set something. What the instance answers, or null when it refused. */
export async function putJson<T>(path: string, body: unknown): Promise<T | null> {
  return send<T>("PUT", path, body);
}

/** Sends `body` as JSON to change something. What the instance answers, or null when it refused. */
export async function patchJson<T>(path: string, body: unknown): Promise<T | null> {
  return send<T>("PATCH", path, body);
}
