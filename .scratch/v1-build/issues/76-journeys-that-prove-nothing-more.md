# 76: Journeys that prove nothing more, and waits that could be shared

Status: claimed

Blocked by: none

**What was seen (2026-12-24, `2f9700b8`):** `pnpm test` still takes about 590 s. Two journeys assert what another one does, one can't fail for the bug it names, and several wait out the same 30 seconds one after the other.

**What to build:** fewer and shorter journeys that still make every assertion worth making. The app and its timers stay as they are.

- [x] Each journey taken out is covered by a test named below.
- [x] Each journey folded into another keeps its assertions there.
- [x] The changed files pass twice in a row, and the whole suite passes.
- [ ] The owner merges it.

## Comments

**2026-12-24:** the owner asked for redundant, useless and low-signal tests to go, without losing a valuable one or breaking anything, was shown this list, and approved it.

**Taken out**

- `usage.spec.ts`, "a tab that only shares reports nothing" (43 s of waiting): the fake media client reports nothing without a receiving connection, so this could fail only if the app opened one, and `dropped.spec.ts` asserts that a tab that only shares has none.
- `quality.spec.ts`, "a Firefox screen share has one quality": it never asked for two, so it was the Chromium journey after it over again. `test/encoding.test.ts` and `test/quality.test.ts` hold the Firefox rule, the second even when the sharer asks for two.

**Folded, with every assertion kept**

- `dropped.spec.ts`, "falters and recovers", into the restart journey after it: the tab says a connection recovered by itself, with no restart.
- `reconnecting.spec.ts` into the silent drop in `dropped.spec.ts`: the row unmarked for the first 4 seconds, then "· reconnecting", gone once the network is back; then a second drop with the bar folded, and the avatar's name for it. Hana, who shares nothing, still drops too, beside Rhea, who shares.
- `dropped.spec.ts`, "replaces a receiving connection", into the first journey of `replacing.spec.ts`, whose clock is the test's: no word on a faltering receiving connection, one replacement at the first try and no second one, both sides still watching.
- **In its own commit, so it can go without the rest:** the 30 seconds after which a faltering share ends now pass during the 30 seconds of grace, in one journey with two members. A failure there names the line, but the journey tells two stories.

**Shorter waits**

- The journeys that wait on a usage report have the fake media client report every second rather than every 5. Only the fake can do that.
- The doubling waits are followed to the first 30 seconds rather than the second; the next step already asserts that another 30 follow.
- Two polls look every 50 ms.

**2026-12-24, review:** an independent review of the diff found two gaps, both closed: the first version had dropped "falters and recovers" altogether, though the restart journey reaches "recovered" only through a restart; and the folded reconnecting journey had only a member who shares.

**2026-12-26, `main` merged in:** 1.0 and the leaderboard had changed three of these files. Every journey they added is kept as it was. In what was taken out or folded they had changed only the names of buttons, "Hana" to "Follow Hana", and the folded journeys use the new ones.

**2026-12-26, second review:** an independent review compared every assertion with `main`'s and found that the folded reconnecting journey no longer saw the mark leave a row, or reach the folded bar, while each was on screen, nor a second drop. It does again, as `reconnecting.spec.ts` did. It found no case where 1.0 makes a journey taken out matter more. One assertion has only indirect cover: that a tab that only shares still reports nothing after its share is dropped for faltering, which rests on the fake reporting only from a receiving connection.
