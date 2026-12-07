// Persona 4's party accents: each member's avatar carries one of eight colours, chosen
// from the member's id alone, so it is the same on every device, after every reload and
// after a rename (design Bible §2.5).
//
// The expected values come from FNV-1a 32's published test vectors (`""` → 0x811c9dc5,
// `"a"` → 0xe40c292c, `"foobar"` → 0xbf9cf968), taken modulo the palette's 8 entries.

import { describe, expect, it } from "vitest";
import { PARTY, partyAccent } from "../src/app/lib/party.ts";

describe("party accents", () => {
  it("offers the Bible's eight colours, in its order", () => {
    expect(PARTY).toEqual(["silver", "orange", "green", "rose", "blue", "orchid", "teal", "violet"]);
  });

  it("picks the colour by the id's FNV-1a hash, modulo eight", () => {
    expect(partyAccent("")).toBe("orchid"); // 0x811c9dc5 % 8 = 5
    expect(partyAccent("a")).toBe("blue"); // 0xe40c292c % 8 = 4
    expect(partyAccent("foobar")).toBe("silver"); // 0xbf9cf968 % 8 = 0
  });

  it("gives an id the same colour every time", () => {
    const id = "6f1c2a40-93be-4c55-8d1e-0b7a3c2f9e11";
    const first = partyAccent(id);
    for (let i = 0; i < 5; i++) expect(partyAccent(id)).toBe(first);
  });

  it("hashes the id's UTF-8 bytes, so names outside ASCII are stable too", () => {
    // "é" is 0xc3 0xa9 in UTF-8. FNV-1a over those two bytes is 0x1e9de8c1 (% 8 = 1).
    expect(partyAccent("é")).toBe("orange");
  });

  it("spreads a party of members over the palette", () => {
    const ids = Array.from({ length: 64 }, (_, i) => `member-${i}`);
    const used = new Set(ids.map(partyAccent));
    expect(used.size).toBe(PARTY.length);
  });
});
