import { describe, expect, it } from "vitest";
import { startInstance } from "./harness.ts";
import { setUpOwner } from "./steps.ts";

// From the moment there is an owner: before it, `test/setup.test.ts`.
async function startOwned() {
  const instance = await startInstance();
  await setUpOwner(instance.browser());
  return instance;
}

describe("nothing here", () => {
  it("answers every address, pages and API alike, with the same page", async () => {
    const instance = await startOwned();

    const answers = await Promise.all([
      instance.fetch("/"),
      instance.fetch("/setup"),
      instance.fetch("/r/a-room-that-does-not-exist"),
      instance.fetch("/invite/not-a-real-invite"),
      instance.fetch("/api/rooms"),
      instance.fetch("/api/invites", { method: "POST", body: "{}" }),
      instance.fetch("/assets/not-a-built-file.js"),
      instance.fetch("/assets/not-a-built-file.js", { headers: { "Sec-Fetch-Mode": "navigate" } }),
      instance.fetch("/a/b/c?d=e"),
    ]);

    const first = await describeAnswer(answers[0]!);
    expect(first.status).toBe(404);
    expect(first.body).toContain('<div id="app"></div>');
    for (const answer of answers.slice(1)) {
      expect(await describeAnswer(answer)).toEqual(first);
    }
  });

  it("refuses a socket with the same page", async () => {
    const instance = await startOwned();
    const page = await describeAnswer(await instance.fetch("/"));

    const { response, socket } = await instance.openSocket("/socket");

    expect(socket).toBeNull();
    expect(await describeAnswer(response)).toEqual(page);
  });

  it("is a page whose own scripts and styles load", async () => {
    const instance = await startOwned();

    for (const file of builtFiles(await (await instance.fetch("/")).text())) {
      expect((await instance.fetch(file)).status, file).toBe(200);
    }
  });
});

// While a deploy spreads, a Worker and the instance can be of two versions, and the page is the
// instance's: the files it names may be missing from the build of the Worker they are asked of.
describe("a build file the Worker's own version lacks", () => {
  it("is served from the instance's build, to anyone, exactly as the Worker serves its own", async () => {
    const instance = await startOwned();
    const files = builtFiles(await (await instance.throughAnotherVersion.fetch("/")).text());
    const remembered = instance.browser();
    await setUpOwner(remembered);

    for (const file of files) {
      const workers = await describeAnswer(await instance.fetch(file));
      expect(workers.status, file).toBe(200);

      expect(await describeAnswer(await instance.throughAnotherVersion.fetch(file)), file).toEqual(workers);
      const headers = { Cookie: remembered.cookies() };
      expect(await describeAnswer(await instance.throughAnotherVersion.fetch(file, { headers })), file).toEqual(workers);
    }
  });

  it("is not sent again to a browser that already holds it", async () => {
    const instance = await startOwned();
    const [file] = builtFiles(await (await instance.fetch("/")).text());
    const etag = (await instance.fetch(file!)).headers.get("ETag")!;

    const again = await instance.throughAnotherVersion.fetch(file!, { headers: { "If-None-Match": etag } });

    expect(again.status).toBe(304);
    // The one trace of such a file in the logs, its refusal apart.
    expect(instance.logs().filter((line) => line.event === "http").at(-1)).toMatchObject({ route: file, status: 304 });
  });

  it("is refused like any other address, and never kept, when the instance's build lacks it too", async () => {
    const instance = await startOwned();
    const refused = await describeAnswer(await instance.fetch("/a/b/c"));
    expect(refused).toMatchObject({ status: 404, headers: { "cache-control": "no-store" } });
    const [file] = builtFiles(await (await instance.fetch("/")).text());

    for (const [address, init] of [
      ["/assets/not-a-built-file.js", {}],
      ["/assets/", {}],
      ["/assets/../index.html", {}],
      [file!, { method: "POST", body: "{}" }],
    ] as const) {
      expect(await describeAnswer(await instance.throughAnotherVersion.fetch(address, init)), address).toEqual(refused);
    }
  });
});

/** The scripts and styles `page` names. */
function builtFiles(page: string): string[] {
  const files = [...page.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]!);
  expect(files).toEqual(expect.arrayContaining([expect.stringMatching(/\.js$/), expect.stringMatching(/\.css$/)]));
  return files;
}

async function describeAnswer(response: Response) {
  // Whether Cloudflare's cache held the file, which may differ from one request to the next.
  response.headers.delete("CF-Cache-Status");
  return {
    status: response.status,
    headers: Object.fromEntries(response.headers),
    body: await response.text(),
  };
}
