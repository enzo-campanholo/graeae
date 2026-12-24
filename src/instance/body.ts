// The one way the instance reads a request's body. A body is held whole in the memory of
// the one Durable Object every room shares (ADR 0002), and anyone may send one, so it is
// read only while it stays under a limit: over it, by the length it gives or by what has
// arrived, the rest is never read.

/**
 * The most a request's body may weigh, in bytes. The largest the app sends is an invite's
 * name and rooms: some 13 bytes a room, so this holds over a thousand.
 */
const MAX_BODY_BYTES = 16 * 1024;

/** A body as text, or, over its limit, none of it, with the length it gave if it gave one. */
export type Body = { text: string } | { tooLarge: true; bytes: number | null };

/** Reads `request`'s body as text, up to `limit` bytes. A body that breaks off is empty. */
export async function readBody(request: Request, limit: number): Promise<Body> {
  if (!request.body) return { text: "" };
  const header = request.headers.get("Content-Length");
  const bytes = header === null ? null : Number(header);
  if (bytes !== null && bytes > limit) return { tooLarge: true, bytes };
  const decoder = new TextDecoder();
  let text = "";
  let read = 0;
  const reader = request.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return { text: text + decoder.decode() };
      read += value.byteLength;
      if (read > limit) return { tooLarge: true, bytes };
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return { text: "" };
  }
}

/** `request`'s body as JSON. Null when it is not JSON, or is over the limit. */
export async function readJson<T>(request: Request): Promise<T | null> {
  const body = await readBody(request, MAX_BODY_BYTES);
  return "text" in body ? parseJson<T>(body.text) : null;
}

/** `text` as JSON, or null when it is not. */
export function parseJson<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
