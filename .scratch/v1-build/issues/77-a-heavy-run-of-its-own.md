# 77: A heavy run has its own memory, and the journeys run on two copies of the app

Status: claimed

Blocked by: 76

**What was seen (2026-12-24, `b4b0606e`):** `pnpm test` runs inside the memory the agents share, 3 to 3.5 GB watched by systemd-oomd, so a run that grows can take its agent down with it. The 2.5 GB rule that follows from that is what kept the journeys on one copy of the app. Nothing stops artifactory's heavy commands, which have a 4 GB pool of their own, from running at the same moment.

**What to build:** a pool of its own for a heavy run, turns with artifactory, and then a second copy of the app if it still pays.

- [x] A heavy run is outside the agents' memory, limited to 3.5 GB, and dies alone if it outgrows it. Without a systemd user manager it runs as before.
- [x] It waits for artifactory's heavy commands and they for it, and neither queue can block the other.
- [x] The journeys run on two copies of the app, with nothing added beside the loopback.
- [x] The whole suite passes three times on it.
- [ ] The owner merges it.

## Comments

**2026-12-24:** the owner approved the plan: graeae's heavy commands in their own pool of about 3.5 GB with no system setting changed, turns with artifactory, and the second copy measured and kept only if it is worth it.

**Three workers were tried and dropped.** With the loopback beside two journeys, two whole runs took 328 and 308 s, but the second failed one loopback test: the sound landed 10.4 ms from where it should, and 10 is allowed. It has not failed in ten full runs with two workers. The limit stays. With two workers the loopback has one journey beside it, as always, and the second copy's journeys start when it is done.
