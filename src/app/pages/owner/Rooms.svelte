<script lang="ts">
  // The owner page's Rooms section: every room of the instance, headed by "New room", and
  // beside them the one picked, in the inspector. "New room" is picked as the section
  // opens, so the inspector holds the form; a room just made takes its place.
  //
  // A picked room shows its fixed address, a way to copy its link and a way to rename it,
  // and who has access to it, ticked: access given from the room's side, as People gives
  // it from the member's. A tick grants it at the press; an untick asks in the removal
  // confirm first. Rooms are never deleted. A rename reaches everyone in the room at once.
  import Icon from "$lib/components/Icon.svelte";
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
  import IconButton from "$lib/components/IconButton.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { getJson, load, patchJson, postJson, type Load } from "$lib/api.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import { copy } from "$lib/clipboard.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { theme } from "$lib/theme.svelte.js";
  import Inspector from "./Inspector.svelte";
  import RemovalConfirm from "./RemovalConfirm.svelte";
  import { channelNumber } from "../../themes/persona4/channel.js";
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
  /** Where the picked room's Copy link and Rename tooltips open. Under Persona 4 both open
   * above, lined up with the trigger's right edge: inside the card's keyline and off the
   * address they would cover below. */
  const tips = $derived(theme.persona4 ? ({ side: "top", align: "end" } as const) : ({ side: "bottom", align: "center" } as const));

  function pick(address: string) {
    picked = address;
    renaming = null;
  }

  function here(room: RoomSummary): MemberEntry[] {
    return everyone.filter((person) => person.present.includes(room.address));
  }

  /** The shares live in a room now, for Persona 4's On air tag. */
  function liveShares(room: RoomSummary): number {
    return everyone.reduce((sum, person) => sum + person.sharing.filter((share) => share.room === room.address).length, 0);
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
    const value = await getJson<PeopleAnswer>("/api/owner/people").catch(() => null);
    if (value) people = { state: "loaded", data: value };
  }

  $effect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible" && !ask) void refresh();
    }, 15_000);
    return () => clearInterval(timer);
  });

  function replacePerson(entry: MemberEntry) {
    if (people.state !== "loaded") return;
    people.data.people = people.data.people.map((other) => (other.id === entry.id ? entry : other));
  }

  // A new room.
  let name = $state("");
  let creating = $state(false);
  let createFailed = $state(false);
  const ready = $derived(name.trim() !== "" && !creating);

  async function create(event: SubmitEvent) {
    event.preventDefault();
    if (!ready) return;
    creating = true;
    createFailed = false;
    const sent = name;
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
  }

  // Renaming the room picked, in the inspector's header.
  let renaming = $state<{ address: string; name: string; saving: boolean; failed: boolean } | null>(null);
  let renameInput = $state<HTMLInputElement | null>(null);

  async function startRenaming(room: RoomSummary) {
    renaming = { address: room.address, name: room.name, saving: false, failed: false };
    await tick();
    renameInput?.select();
  }

  async function rename(event: SubmitEvent, room: RoomSummary) {
    event.preventDefault();
    if (!renaming || renaming.saving) return;
    const next = renaming.name.trim();
    if (next === room.name) {
      renaming = null;
      return;
    }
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
    renaming = null;
  }

  function onRenameKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      renaming = null;
    }
  }

  // Which room's link was last copied, so its button can say so for a moment.
  let justCopied = $state<string | null>(null);
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;

  async function copyLink(room: RoomSummary) {
    if (!(await copy(linkTo(room)))) return;
    justCopied = room.address;
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => (justCopied = null), 1500);
  }

  // Access. A tick grants at once; an untick asks first and changes nothing until then.
  let granting = $state<string | null>(null);
  let ask = $state<{ member: string; address: string } | null>(null);
  let removing = $state(false);
  const asked = $derived(ask ? (everyone.find((entry) => entry.id === ask!.member) ?? null) : null);
  const confirm = $derived(ask && asked ? removalFromRoom(asked, ask.address, rooms) : null);

  async function setAccess(entry: MemberEntry, address: string, on: boolean) {
    if (entry.owner) return;
    if (!on) {
      ask = { member: entry.id, address };
      void refresh();
      return;
    }
    granting = entry.id;
    const answer = await send<GrantAnswer>("PUT", `/api/owner/people/${entry.id}/rooms/${address}`);
    granting = null;
    if (answer) replacePerson(answer.person);
    else await refresh();
  }

  async function remove() {
    if (!ask || removing) return;
    removing = true;
    const answer = await send<GrantAnswer>("DELETE", `/api/owner/people/${ask.member}/rooms/${ask.address}`);
    if (answer) replacePerson(answer.person);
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
  <div class="grid h-40 place-items-center"><Loading /></div>
{:else if known.state === "loaded"}
  <div data-slot="owner-columns" class="owner-columns">
    <section data-slot="owner-list" class="grid gap-1" aria-label={t().owner.rooms.everyRoom}>
      <h2 class="text-muted-foreground flex h-control-sm items-center justify-between text-xs font-normal">
        <span>{t().owner.rooms.everyRoom}</span>
        <span class="text-dim tabular-nums">{rooms.length}</span>
      </h2>
      <button
        data-slot="owner-new"
        type="button"
        class={[
          "-mx-3 flex h-row items-center gap-2.5 rounded-md px-3 text-left font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-icon [&_svg]:stroke-[1.75]",
          chosen ? "text-muted-foreground hover:bg-raised hover:text-fg" : "bg-raised text-fg",
        ]}
        aria-current={chosen ? undefined : "true"}
        onclick={() => pick("new")}
      >
        <Icon name="plus" />{t().owner.rooms.newRoom}
      </button>
      <ul class="-mx-3 grid gap-0.5">
        {#each rooms as room, index (room.address)}
          {@const on = room.address === chosen?.address}
          {@const count = here(room).length}
          <li aria-label={room.name}>
            <button
              data-slot="owner-row"
              type="button"
              class={[
                "flex h-row w-full items-center gap-3 rounded-md px-3 text-left transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                on ? "bg-raised" : "hover:bg-raised",
              ]}
              aria-current={on ? "true" : undefined}
              onclick={() => pick(room.address)}
            >
              {#if theme.persona4}
                {@const live = liveShares(room)}
                <!-- A channel tile, the name over the address, and an On air tag while shares are live. -->
                <span data-slot="channel-tile" aria-hidden="true">{channelNumber(index + 1)}</span>
                <span data-slot="owner-row-who">
                  <b>{room.name}</b>
                  <span>/r/{room.address}</span>
                </span>
                <span data-slot="owner-row-meta">
                  {#if live > 0}<span data-slot="on-air-tag">{t().rooms.sharesLive(live)}</span>{/if}
                  {count > 0 ? t().owner.rooms.countHere(count) : t().rooms.noOneHere}
                </span>
              {:else}
                <span class="min-w-0 flex-1 truncate font-medium">{room.name}</span>
                <span class={["text-xs tabular-nums", count > 0 ? "text-soft" : "text-dim"]}>
                  {count > 0 ? t().owner.rooms.countHere(count) : t().rooms.noOneHere}
                </span>
              {/if}
            </button>
          </li>
        {/each}
      </ul>
    </section>

    <Inspector label={chosen ? chosen.name : t().owner.rooms.newRoom}>
      {#if !chosen}
        <form class="grid gap-5" onsubmit={create} aria-label={t().owner.rooms.newRoom}>
          <h2 class="text-base font-medium">{t().owner.rooms.newRoom}</h2>
          <label class="grid gap-1.5">
            <span class="text-muted-foreground text-xs">{t().owner.rooms.roomName}</span>
            <Input
              bind:value={name}
              maxlength={NAME_MAX}
              placeholder={t().owner.rooms.namePlaceholder}
              autocomplete="off"
              spellcheck={false}
              class="bg-raised-2"
              oninput={() => (createFailed = false)}
            />
          </label>
          <div class="grid gap-2">
            <Button type="submit" class="w-fit" disabled={!ready}>{t().owner.rooms.createRoom}</Button>
            {#if createFailed}
              <p class="text-muted-foreground text-xs" role="alert">{t().owner.rooms.createFailed}</p>
            {:else}
              <p class="text-dim text-xs">{t().owner.rooms.onlyYouAccess}</p>
            {/if}
          </div>
        </form>
      {:else}
        {@const room = chosen}
        {@const present = here(room)}
        {#if renaming?.address === room.address}
          <form data-slot="rename-form" class="grid gap-1.5" onsubmit={(event) => rename(event, room)} aria-label={t().owner.rooms.renameFormLabel(room.name)}>
            <div data-slot="rename-row" class="flex items-center gap-1.5">
              <Input
                bind:ref={renameInput}
                bind:value={renaming.name}
                maxlength={NAME_MAX}
                aria-label={t().owner.rooms.roomName}
                autocomplete="off"
                spellcheck={false}
                class="bg-raised-2 flex-1"
                onkeydown={onRenameKeydown}
                oninput={() => renaming && (renaming.failed = false)}
              />
              <Button
                type="submit"
                variant="secondary"
                class="bg-raised-2"
                disabled={renaming.name.trim() === "" || renaming.saving}
              >
                {t().common.save}
              </Button>
              <Button variant="ghost" class="hover:bg-raised-2" onclick={() => (renaming = null)}>{t().common.cancel}</Button>
            </div>
            {#if renaming.failed}
              <p class="text-muted-foreground text-xs" role="alert">{t().owner.rooms.renameFailed}</p>
            {:else}
              <p data-slot="rename-note" class="text-dim truncate text-xs">{t().owner.rooms.addressStays(shown(room))}</p>
            {/if}
          </form>
        {:else}
          <header class="flex items-start gap-1">
            <span class="grid min-w-0 flex-1 gap-0.5">
              <h2 class="truncate text-base font-medium">{room.name}</h2>
              <p data-slot="address-well" class="text-muted-foreground truncate text-xs" aria-label={t().owner.rooms.addressLabel}>{shown(room)}</p>
            </span>
            <IconButton
              label={justCopied === room.address ? t().common.copied : t().common.copyLink}
              {...tips}
              class="hover:bg-raised-2"
              onclick={() => copyLink(room)}
            >
              {#if justCopied === room.address}<Icon name="check" />{:else}<Icon name="copy" />{/if}
            </IconButton>
            <IconButton
              label={t().owner.rooms.rename}
              {...tips}
              class="hover:bg-raised-2"
              onclick={() => startRenaming(room)}><Icon name="pencil" /></IconButton
            >
          </header>
        {/if}

        <fieldset class="grid gap-1.5">
          <legend class="text-muted-foreground mb-1.5 text-xs">
            {t().owner.rooms.access}{#if present.length > 0}<span class="text-dim"> · {t().owner.people.hereNowCount(present.length)}</span>{/if}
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
                    disabled={entry.owner || granting === entry.id || removing}
                  />
                  <span class="truncate font-medium">{entry.name}</span>
                  {#if entry.present.includes(room.address)}<span class="text-dim ml-auto text-xs">{t().owner.people.hereTag}</span>{/if}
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
    title={confirm?.title ?? ""}
    lines={confirm?.lines ?? []}
    {removing}
    onconfirm={remove}
  />
{/if}
