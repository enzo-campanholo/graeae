<script lang="ts">
  // The owner page's People section: every member, one line each with their last visit,
  // and beside them the one picked, in the inspector: their access as one tick per room,
  // their devices with Forget, "Let back in" and "Remove from graeae".
  //
  // Ticking a room grants it at the press. Unticking one, and "Remove from graeae", ask
  // in the removal confirm first; the tick stays until the owner confirms.
  //
  // A removal shows as done at once, while the instance closes what the member was
  // sending and watching. If those closes are still failing a minute later, the list says
  // so beneath it, in amber, for as long as the instance keeps trying.
  import CircleAlert from "@lucide/svelte/icons/circle-alert";
  import KeyRound from "@lucide/svelte/icons/key-round";
  import X from "@lucide/svelte/icons/x";
  import type {
    CreateInviteAnswer,
    GrantAnswer,
    MemberDevice,
    MemberEntry,
    PeopleAnswer,
    PendingInvite,
  } from "../../../shared/api.ts";
  import { tick as settled } from "svelte";
  import Avatar from "$lib/components/Avatar.svelte";
  import BdiParts from "$lib/components/BdiParts.svelte";
  import ClippedTip from "$lib/components/ClippedTip.svelte";
  import CopyIcon from "$lib/components/CopyIcon.svelte";
  import IconButton from "$lib/components/IconButton.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import Problem from "$lib/components/Problem.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { Announcer } from "$lib/announce.svelte.js";
  import { getJson, load, postJson, type Load } from "$lib/api.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import { copy } from "$lib/clipboard.js";
  import { holdFocus } from "$lib/focus.js";
  import { t, textOf, type Part } from "$lib/i18n/index.svelte.js";
  import { plain } from "$lib/i18n/parts.js";
  import { andList, deviceLabel, timeAgo, timeLeft } from "$lib/words.js";
  import Inspector from "./Inspector.svelte";
  import RemovalConfirm from "./RemovalConfirm.svelte";
  import { withAccess } from "./access.js";
  import { removalFromInstance, removalFromRoom, roomName } from "./removal.js";

  /** The inspector's own actions wrap their label rather than run past a narrow card (Portuguese at 640). */
  const wraps = "h-auto min-h-control max-w-full py-1.5 text-start whitespace-normal";

  let known = $state<Load<PeopleAnswer>>({ state: "loading" });
  load<PeopleAnswer>("/api/owner/people", (value) => (known = value));
  holdUntil(() => known.state !== "loading");

  const rooms = $derived(known.state === "loaded" ? known.data.rooms : []);
  const people = $derived(known.state === "loaded" ? known.data.people : []);
  const unconfirmed = $derived(known.state === "loaded" ? known.data.unconfirmed : []);

  let picked = $state<string | null>(null);
  const person = $derived(people.find((entry) => entry.id === picked) ?? null);

  /** The display name of the member just removed, so the note stays reactive across language switches. */
  let removedName = $state<string | null>(null);

  // Last visits are shown in whole minutes at best. Who is present changes meanwhile, so
  // the list is asked for again on the same beat while the page is in view.
  let now = $state(Date.now());
  $effect(() => {
    const timer = setInterval(() => {
      now = Date.now();
      if (document.visibilityState === "visible" && !ask) void refresh();
    }, 15_000);
    return () => clearInterval(timer);
  });

  // Bumped by every change the instance confirms. A refresh asked for before the latest one
  // (the one a confirm opens with, answered after the removal it asked about) is older than
  // what the page shows, and is dropped: the next one brings what is so.
  let confirmed = 0;

  /** Asks the instance for everyone again: on coming back to the page, and before a removal is confirmed. */
  async function refresh() {
    const asked = confirmed;
    const value = await getJson<PeopleAnswer>("/api/owner/people").catch(() => null);
    if (value && asked === confirmed) known = { state: "loaded", data: value };
  }

  function onvisibilitychange() {
    if (document.visibilityState === "visible") void refresh();
  }

  /** A change the instance confirmed, made to the member as the page holds them now. */
  function change(member: string, how: (entry: MemberEntry) => MemberEntry) {
    confirmed++;
    if (known.state !== "loaded") return;
    known.data.people = known.data.people.map((other) => (other.id === member ? how(other) : other));
  }

  function lastVisit(entry: MemberEntry): string {
    if (entry.present.length > 0) return t().owner.people.hereNow;
    if (entry.lastVisit === null) return t().owner.people.noDevice;
    return timeAgo(entry.lastVisit, now);
  }

  function presentLine(entry: MemberEntry): Part[] {
    if (entry.present.length === 0) return plain(t().owner.people.notInAnyRoom);
    return t().owner.people.presentIn(andList(entry.present.map((address) => roomName(rooms, address))));
  }

  // Access. A tick grants at once; an untick asks first and changes nothing until then.
  // The ticks being sent, by member and room: one keeps the focus meanwhile (it is not
  // disabled), so a second press on it waits for it, while a tick on another row goes at
  // once. Each answer changes only its own room (`withAccess`), so two answered out of order
  // undo nothing.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: nothing shown reads it
  const granting = new Set<string>();

  async function tick(entry: MemberEntry, address: string, on: boolean) {
    const key = `${entry.id}:${address}`;
    if (entry.owner || granting.has(key)) return;
    if (!on) {
      ask = { kind: "room", member: entry.id, address };
      void refresh();
      return;
    }
    granting.add(key);
    const answer = await send<GrantAnswer>("PUT", `/api/owner/people/${entry.id}/rooms/${address}`);
    granting.delete(key);
    if (answer) change(entry.id, (now) => withAccess(now, address, true, rooms));
    else await refresh();
  }

  // Removal, from one room or from the instance, always through the confirm.
  let ask = $state<{ kind: "room"; member: string; address: string } | { kind: "instance"; member: string } | null>(
    null,
  );
  let removing = $state(false);
  const asked = $derived(ask ? (people.find((entry) => entry.id === ask!.member) ?? null) : null);

  const confirm = $derived.by(() => {
    if (!ask || !asked) return null;
    return ask.kind === "room" ? removalFromRoom(asked, ask.address, rooms) : removalFromInstance(asked, rooms);
  });

  function askToRemove(entry: MemberEntry) {
    ask = { kind: "instance", member: entry.id };
    void refresh();
  }

  async function remove() {
    if (!ask || !asked || removing) return;
    removing = true;
    const what = ask;
    const name = asked.name;
    if (what.kind === "room") {
      const answer = await send<GrantAnswer>("DELETE", `/api/owner/people/${what.member}/rooms/${what.address}`);
      if (answer) change(what.member, (now) => withAccess(now, what.address, false, rooms));
      else await refresh();
    } else {
      const done = await send("DELETE", `/api/owner/people/${what.member}`);
      if (done !== null && known.state === "loaded") {
        confirmed++;
        known.data.people = known.data.people.filter((entry) => entry.id !== what.member);
        if (picked === what.member) picked = null;
        removedName = name;
      } else await refresh();
    }
    removing = false;
    ask = null;
  }

  // Devices. Forget asks first, in the device's row (`confirming`, its id): using it again
  // takes an invite, and on the owner's own device this page becomes "nothing here".
  // The focus follows the swap: Keep holds it once a device asks, and that device's Forget
  // gets it back when Keep is pressed; a device forgotten hands it to the next one's Forget.
  let confirming = $state<string | null>(null);
  let forgetting = $state<string | null>(null);
  // The device whose forgetting failed: it keeps asking, with a line that says so.
  let failed = $state<string | null>(null);
  let keepButton = $state<HTMLElement | null>(null);
  let devicesList = $state<HTMLElement | null>(null);
  let letBackInButton = $state<HTMLElement | null>(null);

  async function keep() {
    // Off, as Forget is, while the page does not yet know whether the device went.
    if (forgetting) return;
    const id = confirming;
    confirming = null;
    failed = null;
    await settled();
    devicesList?.querySelector<HTMLElement>(`[data-device="${CSS.escape(id ?? "")}"] [data-forget]`)?.focus();
  }

  async function forget(entry: MemberEntry, device: MemberDevice) {
    if (forgetting) return;
    if (confirming !== device.id) {
      confirming = device.id;
      failed = null;
      await settled();
      keepButton?.focus();
      return;
    }
    const at = entry.devices.indexOf(device);
    const back = holdFocus();
    forgetting = device.id;
    failed = null;
    const done = await send("DELETE", `/api/owner/people/${entry.id}/devices/${device.id}`);
    // This browser is a stranger here now: show what any stranger sees.
    if (device.current && done !== null) {
      window.location.reload();
      return;
    }
    if (done !== null) {
      forgetting = null;
      change(entry.id, (now) => ({ ...now, devices: now.devices.filter((d) => d.id !== device.id) }));
    } else {
      // Still pending until the page knows whether it went, so another press sends nothing.
      await refresh();
      forgetting = null;
      // Still there: it keeps asking and says so, and its Forget keeps the focus.
      const still = people.find((other) => other.id === entry.id)?.devices.some((d) => d.id === device.id);
      if (still) {
        failed = device.id;
        return;
      }
    }
    confirming = null;
    // Only if the focus is still where the press left it, or on nothing: the owner may have gone
    // on elsewhere while it was sent.
    await back(() => {
      const left = devicesList?.querySelectorAll<HTMLElement>("[data-forget]") ?? [];
      return left[Math.min(at, left.length - 1)] ?? letBackInButton;
    });
  }

  // Let back in: a fresh invite for this member, copied at the press and shown too.
  let inviting = $state(false);
  let inviteFailed = $state(false);
  let copied = $state<{ code: string; done: boolean } | null>(null);
  let justCopied = $state(false);
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;
  // Outcomes a screen reader would not otherwise hear: a link made, a link copied.
  const said = new Announcer();

  function linkTo(invite: PendingInvite): string {
    return `${window.location.origin}/invite/${invite.code}`;
  }

  async function letBackIn(entry: MemberEntry) {
    if (inviting) return;
    inviting = true;
    inviteFailed = false;
    const answer = postJson<CreateInviteAnswer>(`/api/owner/people/${entry.id}/invite`, {});
    // Handed to the clipboard now, while the press still counts.
    const onClipboard = copy(answer.then((value) => (value ? linkTo(value.invite) : Promise.reject(new Error("refused")))));
    const value = await answer.catch(() => null);
    inviting = false;
    if (!value) {
      inviteFailed = true;
      return;
    }
    now = Date.now();
    change(entry.id, (now) => ({ ...now, letBackIn: value.invite }));
    copied = { code: value.invite.code, done: await onClipboard };
    said.say(textOf(copied.done ? t().owner.people.letBackInCopied(entry.name) : t().owner.people.letBackInReady(entry.name)));
  }

  async function copyAgain(invite: PendingInvite) {
    if (!(await copy(linkTo(invite)))) return;
    copied = { code: invite.code, done: true };
    said.say(t().common.linkCopied);
    justCopied = true;
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => (justCopied = false), 1500);
  }

  async function cancelInvite(entry: MemberEntry, invite: PendingInvite) {
    const back = holdFocus();
    await fetch(`/api/owner/invites/${encodeURIComponent(invite.code)}`, { method: "DELETE" }).catch(() => null);
    change(entry.id, (now) => ({ ...now, letBackIn: null }));
    // Its cancel button went with it: the focus goes back to "Let back in", unless the owner
    // has gone on elsewhere meanwhile.
    await back(() => letBackInButton);
  }

  function pick(entry: MemberEntry) {
    picked = entry.id;
    removedName = null;
    confirming = null;
    failed = null;
    inviteFailed = false;
  }

  /** Sends a change. What the instance answers (true for an empty answer), or null when it refused. */
  async function send<T = true>(method: string, path: string): Promise<T | null> {
    const response = await fetch(path, { method, headers: { Accept: "application/json" } }).catch(() => null);
    if (!response?.ok) return null;
    return response.status === 204 ? (true as T) : ((await response.json()) as T);
  }
</script>

<svelte:window onfocus={refresh} />
<svelte:document {onvisibilitychange} />

{#if known.state === "loading"}
  <div class="col-span-full grid h-40 place-items-center"><Loading /></div>
{:else if known.state === "loaded"}
  {const hereNow = $derived(people.filter((entry) => entry.present.length > 0).length)}
  <p class="sr-only" role="status">{said.text}</p>
  <div class="owner-columns">
    <section class="grid grid-cols-1 gap-1" aria-label={t().owner.people.membersLabel}>
      <h2 class="text-muted-foreground flex min-h-control-sm items-center justify-between text-xs font-normal">
        <span>{t().owner.people.membersLabel}</span>
        <span class="text-dim tabular-nums">{people.length}</span>
      </h2>
      <ul class="-mx-3 grid grid-cols-1 gap-0.5">
        {#each people as entry (entry.id)}
          {const chosen = $derived(entry.id === picked)}
          {const away = $derived(entry.present.length === 0)}
          <li>
            <!-- A name cut short opens whole under the row, on hover and on focus. -->
            <ClippedTip side="bottom">
              {#snippet trigger(props, measure)}
                <button
                  {...props}
                  type="button"
                  class={[
                    "flex h-row w-full items-center gap-2.5 rounded-md px-3 text-start transition-colors duration-150 focus-visible:outline-offset-0",
                    chosen ? "bg-raised chosen-edge" : "hover:bg-raised",
                  ]}
                  aria-current={chosen ? "true" : undefined}
                  onclick={() => pick(entry)}
                >
                  <Avatar name={entry.name} {away} ring={chosen ? "var(--raised)" : "var(--stage)"} />
                  <span class="min-w-0 flex-1 truncate font-medium" {@attach measure}>
                    <bdi>{entry.name}</bdi>{#if entry.owner}<span class="text-dim ms-1 font-normal">· {t().owner.people.ownerTag}</span>{/if}
                  </span>
                  <span class={["shrink-0 text-xs tabular-nums", away ? "text-muted-foreground" : "text-soft"]}>{lastVisit(entry)}</span>
                </button>
              {/snippet}
              {#snippet content()}<bdi>{entry.name}</bdi>{/snippet}
            </ClippedTip>
          </li>
        {/each}
      </ul>
      <!-- Always there, so a screen reader hears a warning, or a removal, when it appears. -->
      <div class={["grid gap-1", unconfirmed.length > 0 && "pt-2"]} role="status">
        {#each unconfirmed as cutOff (cutOff.member)}
          <p class="text-warn flex items-center gap-2 text-xs text-pretty">
            <CircleAlert class="size-icon-xs shrink-0" aria-hidden="true" />
            <span><BdiParts parts={t().owner.people.stillStopping(cutOff.name)} /></span>
          </p>
        {/each}
        {#if removedName}
          <p class="text-muted-foreground py-2 text-xs text-pretty first:mt-1"><BdiParts parts={t().owner.people.removedNote(removedName)} /></p>
        {/if}
      </div>
      {#if !removedName && people.length === 1}
        <p class="text-dim py-2 text-pretty">{t().owner.people.nobodyElse}</p>
      {/if}
    </section>

    <Inspector label={person ? person.name : t().common.member}>
      {#if !person}
        <div class="grid gap-1">
          <p class="font-medium tabular-nums">{people.length === 1 ? t().owner.people.onlyYouSoFar : t().owner.people.summary(people.length, hereNow)}</p>
          <p class="text-muted-foreground text-xs text-pretty">
            {t().owner.people.pickHint}
          </p>
        </div>
      {:else}
        {const entry = $derived(person)}
        <header class="flex items-center gap-3">
          <Avatar name={entry.name} large away={entry.present.length === 0} ring="var(--raised)" />
          <span class="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
            <h2 class="text-base font-medium wrap-break-word"><bdi>{entry.name}</bdi></h2>
            <p class="text-muted-foreground text-xs text-pretty wrap-break-word">
              {#if entry.owner}{t().owner.people.ownerSubtitle}{:else}<BdiParts parts={presentLine(entry)} />{/if}
            </p>
          </span>
        </header>

        <fieldset class="grid grid-cols-1 gap-1.5">
          <legend class="text-muted-foreground mb-1.5 text-xs">{t().common.rooms}</legend>
          <ul class="-mx-2 grid grid-cols-1 gap-0.5">
            {#each rooms as room (room.address)}
              {const has = $derived(entry.owner || entry.rooms.includes(room.address))}
              <li>
                <label
                  class={[
                    "flex h-row items-center gap-2.5 rounded-md px-2 transition-colors duration-150",
                    entry.owner ? "" : "hover:bg-raised-2 cursor-pointer",
                  ]}
                >
                  <Checkbox
                    bind:checked={() => has, (on) => tick(entry, room.address, on)}
                    disabled={entry.owner || removing}
                  />
                  <span class="min-w-0 flex-1 truncate font-medium"><bdi>{room.name}</bdi></span>
                  {#if entry.present.includes(room.address)}<span class="text-dim shrink-0 text-xs">{t().owner.people.hereTag}</span>{/if}
                </label>
              </li>
            {/each}
          </ul>
        </fieldset>

        <section class="grid grid-cols-1 gap-1.5" aria-label={t().owner.people.devicesHeading}>
          <h3 class="text-muted-foreground text-xs font-normal">{t().owner.people.devicesHeading}</h3>
          {#if entry.devices.length === 0}
            <p class="text-dim text-pretty">{t().owner.people.noDeviceLeft}</p>
          {:else}
            <ul bind:this={devicesList} class="-mx-2 grid grid-cols-1 gap-0.5">
              {#each entry.devices as device (device.id)}
                {const label = $derived(deviceLabel(device.browser, device.os))}
                {const asking = $derived(confirming === device.id)}
                <li
                  data-device={device.id}
                  class={[
                    "flex min-h-item-row flex-wrap items-center gap-x-3 gap-y-1 rounded-md py-1.5 ps-2 pe-1 transition-colors duration-150",
                    // Asking, the row stays on the inspector's raised: Forget's stop tint over raised-2 would fall under 4.5:1.
                    asking ? "" : "hover:bg-raised-2",
                  ]}
                >
                  <!-- Wrapped, not cut: in a narrow inspector (Portuguese at 640) a cut label or time would have no way to be read. -->
                  <span class="grid min-w-0 flex-1 gap-0.5">
                    <span class="font-medium wrap-break-word">{label}</span>
                    <span id="member-device-{device.id}-when" class="text-muted-foreground text-xs text-pretty tabular-nums">
                      {device.current ? t().you.devices.thisDevice : t().you.devices.lastUsed(timeAgo(device.lastUsed, now))}
                    </span>
                    {#if asking}
                      <span id="member-device-{device.id}-asks" class="text-muted-foreground text-xs text-pretty">
                        {device.current ? t().owner.people.forgetOwnWarning : t().you.devices.confirmOther}
                      </span>
                    {/if}
                  </span>
                  {#if asking}
                    <Button bind:ref={keepButton} variant="ghost" size="sm" class="hover:bg-raised-2" aria-disabled={forgetting ? "true" : undefined} onclick={keep}>{t().common.keep}</Button>
                    <!-- The second press of a double-click is not a second answer. -->
                    <Button
                      variant="destructive"
                      size="sm"
                      data-forget
                      class="bg-stop/14 text-stop hover:bg-stop/22 aria-disabled:bg-stop/6 forced-colors:border"
                      aria-disabled={forgetting === device.id ? "true" : undefined}
                      aria-label={device.current ? t().you.devices.forgetThis : t().you.devices.forgetLabel(label)}
                      aria-describedby="member-device-{device.id}-when member-device-{device.id}-asks member-device-{device.id}-failed"
                      onclick={(event) => event.detail < 2 && forget(entry, device)}
                    >
                      <!-- "Forget this device", as on You, would squeeze the warning beside it out of the inspector's column. -->
                      {t().common.forget}
                    </Button>
                    <!-- There while it asks, so a failure is heard as it appears. -->
                    <Problem id="member-device-{device.id}-failed" live="alert" class="basis-full empty:sr-only" text={failed === device.id && t().you.devices.forgetFailed} />
                  {:else}
                    <!-- On the hovered row's raised-2, lighter tint steps keep the red words at 4.5:1.
                         Named for its device, since two can share a label. -->
                    <Button
                      variant="destructive"
                      size="sm"
                      data-forget
                      class="hover:bg-stop/8 active:bg-stop/15"
                      aria-label={t().you.devices.forgetLabel(label)}
                      aria-describedby="member-device-{device.id}-when"
                      aria-disabled={forgetting ? "true" : undefined}
                      onclick={() => forget(entry, device)}
                    >
                      {t().common.forget}
                    </Button>
                  {/if}
                </li>
              {/each}
            </ul>
          {/if}
        </section>

        {#if !entry.owner}
          {const invite = $derived(entry.letBackIn)}
          <div class="border-raised-2 grid gap-4 border-t pt-5">
            {#if invite}
              {const done = $derived(copied?.code === invite.code && copied.done)}
              <section class="grid gap-3" aria-label={t().owner.people.letBackIn}>
                <div class="grid gap-0.5">
                  <p class="font-medium text-pretty wrap-break-word">
                    <BdiParts parts={done ? t().owner.people.letBackInCopied(entry.name) : t().owner.people.letBackInReady(entry.name)} />
                  </p>
                  <p class="text-muted-foreground text-xs text-pretty tabular-nums">
                    {t().owner.people.letBackInHint(timeLeft(invite.expiresAt, now))}
                  </p>
                </div>
                <p class="bg-raised-2 text-soft rounded-md px-2.5 py-2 font-mono text-xs break-all select-all" translate="no" id="letback-link">
                  {linkTo(invite)}
                </p>
                <div class="flex items-center gap-1.5">
                  <Button variant="secondary" class="bg-raised-2 hover:bg-raised-2-hover min-w-28" aria-describedby="letback-link" onclick={() => copyAgain(invite)}>
                    <CopyIcon copied={justCopied} />{justCopied ? t().common.copied : done ? t().common.copyAgain : t().common.copy}
                  </Button>
                  <IconButton label={t().owner.people.cancelInvite} variant="destructive" onclick={() => cancelInvite(entry, invite)}>
                    <X />
                  </IconButton>
                </div>
              </section>
            {/if}

            <div class="grid gap-2">
              <div class="flex flex-wrap gap-1.5">
                <Button variant="secondary" class="bg-raised-2 hover:bg-raised-2-hover aria-disabled:bg-raised-2/40 {wraps}" bind:ref={letBackInButton} aria-disabled={inviting ? "true" : undefined} onclick={() => letBackIn(entry)}>
                  <KeyRound />{t().owner.people.letBackIn}
                </Button>
                <Button variant="destructive" class={wraps} onclick={() => askToRemove(entry)}>{t().owner.people.removeFromGraeae}</Button>
              </div>
              <Problem live="alert" class="empty:sr-only" text={inviteFailed && t().owner.people.inviteFailed} />
            </div>
          </div>
        {/if}
      {/if}
    </Inspector>
  </div>

  <RemovalConfirm
    bind:open={() => ask !== null, (open) => {
      if (!open && !removing) ask = null;
    }}
    removal={confirm}
    {removing}
    onconfirm={remove}
  />
{:else}
  <div class="col-span-full grid h-40 place-items-center"><Problem live="alert" text={t().owner.loadFailed} /></div>
{/if}
