<script lang="ts">
  // The owner page's Rooms section: every room of the instance, headed by "New room", and
  // beside them the one picked, in the inspector. "New room" is picked as the section
  // opens, so the inspector holds the form; a room just made takes its place.
  //
  // A picked room shows its fixed address, a way to copy its link and a way to rename it,
  // and who has access to it, ticked: access given from the room's side, as People gives
  // it from the member's. A tick grants it at the press; an untick asks in the removal
  // confirm first. Rooms are never deleted. A rename reaches everyone in the room at once.
  import Check from "@lucide/svelte/icons/check";
  import Copy from "@lucide/svelte/icons/copy";
  import Pencil from "@lucide/svelte/icons/pencil";
  import Plus from "@lucide/svelte/icons/plus";
  import { tick } from "svelte";
  import type {
    CreateRoomAnswer,
    GrantAnswer,
    MemberEntry,
    OwnerRoomsAnswer,
    PeopleAnswer,
    RenameRoomAnswer,
    RoomSummary,
  } from "../../../shared/api.ts";
  import ClippedTip from "$lib/components/ClippedTip.svelte";
  import IconButton from "$lib/components/IconButton.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Announcer } from "$lib/announce.svelte.js";
  import { focusInvalid, holdFocus } from "$lib/focus.js";
  import { getJson, load, patchJson, postJson, type Load } from "$lib/api.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import { copy } from "$lib/clipboard.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import Inspector from "./Inspector.svelte";
  import RemovalConfirm from "./RemovalConfirm.svelte";
  import { withAccess } from "./access.js";
  import { removalFromRoom } from "./removal.js";

  const NAME_MAX = 40;

  let known = $state<Load<OwnerRoomsAnswer>>({ state: "loading" });
  load<OwnerRoomsAnswer>("/api/owner/rooms", (value) => (known = value));
  // Everyone, for who has each room and who is in it now.
  let people = $state<Load<PeopleAnswer>>({ state: "loading" });
  load<PeopleAnswer>("/api/owner/people", (value) => (people = value));
  holdUntil(() => known.state !== "loading" && people.state !== "loading");

  const rooms = $derived(known.state === "loaded" ? known.data.rooms : []);
  const everyone = $derived(people.state === "loaded" ? people.data.people : []);

  /** What the inspector shows: "new" for the form, or the address of the room picked. */
  let picked = $state("new");
  const chosen = $derived(rooms.find((room) => room.address === picked) ?? null);

  function pick(address: string) {
    picked = address;
    renaming = null;
  }

  function here(room: RoomSummary): MemberEntry[] {
    return everyone.filter((person) => person.present.includes(room.address));
  }

  function linkTo(room: RoomSummary): string {
    return `${window.location.origin}/r/${room.address}`;
  }

  /** How a room's address is shown: its link without the scheme, which says nothing. */
  function shown(room: RoomSummary): string {
    return `${window.location.host}/r/${room.address}`;
  }

  function replace(room: RoomSummary) {
    if (known.state !== "loaded") return;
    known.data.rooms = known.data.rooms.map((r) => (r.address === room.address ? room : r));
  }

  /**
   * Asks the instance for everyone again: on coming back to the page, before a removal
   * is confirmed, and every 15 seconds while the page is in view, as People does, since
   * who is in each room changes meanwhile.
   */
  async function refresh() {
    const asked = confirmed;
    const value = await getJson<PeopleAnswer>("/api/owner/people").catch(() => null);
    if (value && asked === confirmed) people = { state: "loaded", data: value };
  }

  // Bumped by every change the instance confirms. A refresh asked for before the latest one
  // (the one a confirm opens with, answered after the removal it asked about) is older than
  // what the page shows, and is dropped: the next one brings what is so.
  let confirmed = 0;

  $effect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible" && !ask) void refresh();
    }, 15_000);
    return () => clearInterval(timer);
  });

  /** A change the instance confirmed, made to the member as the page holds them now. */
  function changePerson(member: string, how: (entry: MemberEntry) => MemberEntry) {
    confirmed++;
    if (people.state !== "loaded") return;
    people.data.people = people.data.people.map((other) => (other.id === member ? how(other) : other));
  }

  // A new room.
  let name = $state("");
  let creating = $state(false);
  let createFailed = $state(false);
  /** A press of Create with no name, said under the field until one is typed. */
  let nameMissing = $state(false);
  let nameInput = $state<HTMLInputElement | null>(null);
  // Outcomes a screen reader would not otherwise hear: a link copied, a name still wanting
  // after Enter in its field.
  const said = new Announcer();

  async function create(event: SubmitEvent) {
    event.preventDefault();
    if (creating) return;
    // Create stays pressable: a press with no name says so and goes to the field.
    nameMissing = name.trim() === "";
    if (nameMissing) {
      await focusInvalid(nameInput, (text) => said.say(text), t().owner.rooms.nameMissing);
      return;
    }
    creating = true;
    createFailed = false;
    const sent = name;
    const back = holdFocus();
    const answer = await postJson<CreateRoomAnswer>("/api/owner/rooms", { name: sent.trim() }).catch(() => null);
    creating = false;
    if (!answer) {
      createFailed = true;
      return;
    }
    // Whatever was typed while the room was being made stays.
    if (name === sent) name = "";
    if (known.state === "loaded") known.data.rooms = [...known.data.rooms, answer.room];
    picked = answer.room.address;
    // Only the owner has a new room; everyone else's ticks are already right.
    void refresh();
    // The form that held the focus is gone: the new room's heading takes it, which says
    // what was made.
    await back(() => roomHeading);
  }

  // Renaming the room picked, in the inspector's header.
  let renaming = $state<{ address: string; name: string; saving: boolean; failed: boolean; missing: boolean } | null>(null);
  let renameInput = $state<HTMLInputElement | null>(null);
  let renameButton = $state<HTMLElement | null>(null);
  let roomHeading = $state<HTMLElement | null>(null);

  async function startRenaming(room: RoomSummary) {
    renaming = { address: room.address, name: room.name, saving: false, failed: false, missing: false };
    await tick();
    renameInput?.select();
  }

  /**
   * Leaves the rename form, the focus going back to Rename, which opened it, if it is still
   * where it was when the press came (`back`, held before a save was sent) or on nothing: after
   * a save, the owner may have gone on elsewhere meanwhile.
   */
  async function stopRenaming(back = holdFocus()) {
    renaming = null;
    await back(() => renameButton);
  }

  async function rename(event: SubmitEvent, room: RoomSummary) {
    event.preventDefault();
    if (!renaming || renaming.saving) return;
    const next = renaming.name.trim();
    if (next === "") {
      renaming.missing = true;
      await focusInvalid(renameInput, (text) => said.say(text), t().owner.rooms.nameMissing);
      return;
    }
    if (next === room.name) {
      await stopRenaming();
      return;
    }
    const back = holdFocus();
    renaming.saving = true;
    renaming.failed = false;
    const answer = await patchJson<RenameRoomAnswer>(
      `/api/owner/rooms/${encodeURIComponent(room.address)}`,
      { name: next },
    ).catch(() => null);
    if (!renaming) return;
    if (!answer) {
      renaming.saving = false;
      renaming.failed = true;
      return;
    }
    replace(answer.room);
    await stopRenaming(back);
  }

  // Escape anywhere in the rename form (the field, Save or Cancel) undoes the rename and
  // nothing more: the owner page stays open (`data-own-escape`).
  function undoOnEscape(form: HTMLFormElement) {
    const onkeydown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      void stopRenaming();
    };
    form.addEventListener("keydown", onkeydown);
    return () => form.removeEventListener("keydown", onkeydown);
  }

  // Which room's link was last copied, so its button can say so for a moment.
  let justCopied = $state<string | null>(null);
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;

  async function copyLink(room: RoomSummary) {
    if (!(await copy(linkTo(room)))) return;
    said.say(t().common.linkCopied);
    justCopied = room.address;
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => (justCopied = null), 1500);
  }

  // Access. A tick grants at once; an untick asks first and changes nothing until then.
  // The ticks being sent, by member and room: one keeps the focus meanwhile (it is not
  // disabled), so a second press on it waits for it, while a tick on another row goes at
  // once. Each answer changes only its own room (`withAccess`), so two answered out of order
  // undo nothing.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: nothing shown reads it
  const granting = new Set<string>();
  let ask = $state<{ member: string; address: string } | null>(null);
  let removing = $state(false);
  const asked = $derived(ask ? (everyone.find((entry) => entry.id === ask!.member) ?? null) : null);
  const confirm = $derived(ask && asked ? removalFromRoom(asked, ask.address, rooms) : null);

  async function setAccess(entry: MemberEntry, address: string, on: boolean) {
    const key = `${entry.id}:${address}`;
    if (entry.owner || granting.has(key)) return;
    if (!on) {
      ask = { member: entry.id, address };
      void refresh();
      return;
    }
    granting.add(key);
    const answer = await send<GrantAnswer>("PUT", `/api/owner/people/${entry.id}/rooms/${address}`);
    granting.delete(key);
    if (answer) changePerson(entry.id, (now) => withAccess(now, address, true, rooms));
    else await refresh();
  }

  async function remove() {
    if (!ask || removing) return;
    removing = true;
    const what = ask;
    const answer = await send<GrantAnswer>("DELETE", `/api/owner/people/${what.member}/rooms/${what.address}`);
    if (answer) changePerson(what.member, (now) => withAccess(now, what.address, false, rooms));
    else await refresh();
    removing = false;
    ask = null;
  }

  /** Sends a change. What the instance answers, or null when it refused. */
  async function send<T>(method: string, path: string): Promise<T | null> {
    const response = await fetch(path, { method, headers: { Accept: "application/json" } }).catch(() => null);
    if (!response?.ok) return null;
    return (await response.json()) as T;
  }
</script>

<svelte:window onfocus={refresh} />

{#if known.state === "loading" || people.state === "loading"}
  <div class="col-span-full grid h-40 place-items-center"><Loading /></div>
{:else if known.state === "loaded"}
  <p class="sr-only" role="status">{said.text}</p>
  <div class="owner-columns">
    <section class="grid gap-1" aria-label={t().owner.rooms.everyRoom}>
      <h2 class="text-muted-foreground flex min-h-control-sm items-center justify-between text-xs font-normal">
        <span>{t().owner.rooms.everyRoom}</span>
        <span class="text-dim tabular-nums">{rooms.length}</span>
      </h2>
      <button
        type="button"
        class={[
          "-mx-3 flex h-row items-center gap-2.5 rounded-md px-3 text-start font-medium transition-colors duration-150 focus-visible:outline-offset-0 [&_svg]:size-icon [&_svg]:stroke-[1.75]",
          chosen ? "text-muted-foreground hover:bg-raised hover:text-fg" : "bg-raised text-fg",
        ]}
        aria-current={chosen ? undefined : "true"}
        onclick={() => pick("new")}
      >
        <Plus />{t().owner.rooms.newRoom}
      </button>
      <ul class="-mx-3 grid gap-0.5">
        {#each rooms as room (room.address)}
          {@const on = room.address === chosen?.address}
          {@const count = here(room).length}
          <li>
            <!-- A name cut short opens whole under the row, on hover and on focus. -->
            <ClippedTip side="bottom">
              {#snippet trigger(props, measure)}
                <button
                  {...props}
                  type="button"
                  class={[
                    "flex h-row w-full items-center gap-3 rounded-md px-3 text-start transition-colors duration-150 focus-visible:outline-offset-0",
                    on ? "bg-raised" : "hover:bg-raised",
                  ]}
                  aria-current={on ? "true" : undefined}
                  onclick={() => pick(room.address)}
                >
                  <span class="min-w-0 flex-1 truncate font-medium" {@attach measure}><bdi>{room.name}</bdi></span>
                  <span class={["shrink-0 text-xs tabular-nums", count > 0 ? "text-soft" : "text-dim"]}>
                    {count > 0 ? t().owner.rooms.countHere(count) : t().rooms.noOneHere}
                  </span>
                </button>
              {/snippet}
              {#snippet content()}<bdi>{room.name}</bdi>{/snippet}
            </ClippedTip>
          </li>
        {/each}
      </ul>
    </section>

    <Inspector label={chosen ? chosen.name : t().owner.rooms.newRoom}>
      {#if !chosen}
        <form class="grid gap-5" onsubmit={create} aria-label={t().owner.rooms.newRoom} novalidate>
          <h2 class="text-base font-medium">{t().owner.rooms.newRoom}</h2>
          <div class="grid gap-1.5">
            <label class="grid gap-1.5">
              <span class="text-muted-foreground text-xs">{t().owner.rooms.roomName}</span>
              <Input
                bind:ref={nameInput}
                bind:value={name}
                maxlength={NAME_MAX}
                placeholder={t().owner.rooms.namePlaceholder}
                autocomplete="off"
                spellcheck={false}
                aria-invalid={nameMissing || undefined}
                aria-describedby={nameMissing ? "room-name-missing" : undefined}
                class="bg-raised-2 hover:bg-raised-2-hover focus-visible:bg-raised-2-hover"
                oninput={() => {
                  createFailed = false;
                  nameMissing = false;
                }}
              />
            </label>
            {#if nameMissing}<p id="room-name-missing" class="text-muted-foreground text-xs text-pretty">{t().owner.rooms.nameMissing}</p>{/if}
          </div>
          <!-- Create stays pressable (`aria-disabled` only while the room is being made), so a
               press with no name can say so. -->
          <div class="grid gap-2">
            <Button type="submit" class="w-fit" aria-disabled={creating ? "true" : undefined}>{t().owner.rooms.createRoom}</Button>
            {#if !createFailed}<p class="text-dim text-xs text-pretty">{t().owner.rooms.onlyYouAccess}</p>{/if}
            <!-- Always there, so the failure is heard as it appears; it takes the help's place. -->
            <p class={["text-muted-foreground text-xs text-pretty", !createFailed && "-mt-2"]} role="alert">
              {#if createFailed}{t().owner.rooms.createFailed}{/if}
            </p>
          </div>
        </form>
      {:else}
        {@const room = chosen}
        {@const present = here(room)}
        {#if renaming?.address === room.address}
          <form class="grid gap-1.5" onsubmit={(event) => rename(event, room)} aria-label={t().owner.rooms.renameFormLabel(room.name)} novalidate data-own-escape {@attach undoOnEscape}>
            <div class="flex items-center gap-1.5">
              <Input
                bind:ref={renameInput}
                bind:value={renaming.name}
                maxlength={NAME_MAX}
                aria-label={t().owner.rooms.roomName}
                aria-invalid={renaming.missing || undefined}
                aria-describedby={renaming.missing ? "rename-missing" : undefined}
                autocomplete="off"
                spellcheck={false}
                class="bg-raised-2 hover:bg-raised-2-hover focus-visible:bg-raised-2-hover flex-1"
                oninput={() => {
                  if (!renaming) return;
                  renaming.failed = false;
                  renaming.missing = false;
                }}
              />
              <Button
                type="submit"
                variant="secondary"
                class="bg-raised-2 hover:bg-raised-2-hover"
                aria-disabled={renaming.saving ? "true" : undefined}
              >
                {t().common.save}
              </Button>
              <Button variant="ghost" class="hover:bg-raised-2" onclick={() => stopRenaming()}>{t().common.cancel}</Button>
            </div>
            {#if renaming.missing}
              <p id="rename-missing" class="text-muted-foreground text-xs text-pretty">{t().owner.rooms.nameMissing}</p>
            {:else if !renaming.failed}
              <p class="text-dim text-xs text-pretty">
                {#each t().owner.rooms.addressStays(shown(room)) as part, i (i)}{#if part.strong}<code class="font-mono break-all" translate="no">{part.text}</code>{:else}{part.text}{/if}{/each}
              </p>
            {/if}
            <!-- Always there, so the failure is heard as it appears; it takes the help's place. -->
            <p class={["text-muted-foreground text-xs text-pretty", !renaming.failed && "-mt-1.5"]} role="alert">
              {#if renaming.failed}{t().owner.rooms.renameFailed}{/if}
            </p>
          </form>
        {:else}
          <header class="flex items-start gap-1">
            <span class="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
              <h2 bind:this={roomHeading} class="text-base font-medium wrap-break-word focus:outline-none" tabindex="-1"><bdi>{room.name}</bdi></h2>
              <p id="room-address" class="text-muted-foreground font-mono text-xs break-all" translate="no">{shown(room)}</p>
            </span>
            <!-- Its name stays "Copy link"; the check says it is done, and the status line says so aloud. -->
            <IconButton label={t().common.copyLink} describedby="room-address" class="hover:bg-raised-2" onclick={() => copyLink(room)}>
              {#if justCopied === room.address}<Check />{:else}<Copy />{/if}
            </IconButton>
            <IconButton bind:ref={renameButton} label={t().owner.rooms.rename} class="hover:bg-raised-2" onclick={() => startRenaming(room)}><Pencil /></IconButton>
          </header>
        {/if}

        <fieldset class="grid gap-1.5">
          <legend class="text-muted-foreground mb-1.5 text-xs">
            {t().owner.rooms.access}{#if present.length > 0}<span class="text-dim tabular-nums"> · {t().owner.people.hereNowCount(present.length)}</span>{/if}
          </legend>
          <ul class="-mx-2 grid gap-0.5">
            {#each everyone as entry (entry.id)}
              {@const has = entry.owner || entry.rooms.includes(room.address)}
              <li>
                <label
                  class={[
                    "flex h-row items-center gap-2.5 rounded-md px-2 transition-colors duration-150",
                    entry.owner ? "" : "hover:bg-raised-2 cursor-pointer",
                  ]}
                >
                  <Checkbox
                    bind:checked={() => has, (on) => setAccess(entry, room.address, on)}
                    disabled={entry.owner || removing}
                  />
                  <span class="min-w-0 flex-1 truncate font-medium"><bdi>{entry.name}</bdi></span>
                  {#if entry.present.includes(room.address)}<span class="text-dim shrink-0 text-xs">{t().owner.people.hereTag}</span>{/if}
                </label>
              </li>
            {/each}
          </ul>
        </fieldset>
      {/if}
    </Inspector>
  </div>

  <RemovalConfirm
    bind:open={() => ask !== null, (open) => {
      if (!open && !removing) ask = null;
    }}
    title={confirm?.title ?? []}
    action={confirm?.action ?? []}
    lines={confirm?.lines ?? []}
    {removing}
    onconfirm={remove}
  />
{/if}
