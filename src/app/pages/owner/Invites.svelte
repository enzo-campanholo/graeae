<script lang="ts">
  // The owner page's Invites section: the invites nobody has used yet, headed by "New
  // invite", and beside them the one picked, in the inspector. "New invite" is picked as
  // the section opens, so the inspector holds the form, which makes an invite and copies
  // its link at the press; the new invite then takes the form's place, with its link.
  // A picked invite shows its link to copy, and a way to cancel it. There is no
  // ready-made message; the owner pastes the link and says what they like.
  import Copy from "@lucide/svelte/icons/copy";
  import Plus from "@lucide/svelte/icons/plus";
  import type { CreateInviteAnswer, InvitesAnswer, PendingInvite } from "../../../shared/api.ts";
  import BdiParts from "$lib/components/BdiParts.svelte";
  import ClippedTip from "$lib/components/ClippedTip.svelte";
  import CopyIcon from "$lib/components/CopyIcon.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import Problem from "$lib/components/Problem.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Announcer } from "$lib/announce.svelte.js";
  import { load, postJson, type Load } from "$lib/api.js";
  import { copy } from "$lib/clipboard.js";
  import { focusInvalid, holdFocus } from "$lib/focus.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import { t, textOf } from "$lib/i18n/index.svelte.js";
  import { andList, timeLeft, timeRemaining } from "$lib/words.js";
  import Inspector from "./Inspector.svelte";

  const NAME_MAX = 40;

  let known = $state<Load<InvitesAnswer>>({ state: "loading" });
  load<InvitesAnswer>("/api/owner/invites", (value) => {
    known = value;
    // New members get the first room unless the owner ticks otherwise.
    if (value.state === "loaded") ticked = value.data.rooms.slice(0, 1).map((room) => room.address);
  });

  holdUntil(() => known.state !== "loading");

  const rooms = $derived(known.state === "loaded" ? known.data.rooms : []);
  const invites = $derived(known.state === "loaded" ? known.data.invites : []);

  let name = $state("");
  let ticked = $state<string[]>([]);
  let creating = $state(false);
  let failed = $state(false);
  /** What a press of Create found missing, said under its field until it is filled. */
  let missing = $state({ name: false, rooms: false });
  let nameInput = $state<HTMLInputElement | null>(null);
  let roomsList = $state<HTMLElement | null>(null);
  let copyButton = $state<HTMLElement | null>(null);
  let newInviteButton = $state<HTMLElement | null>(null);
  /** The invite just made, and whether its link reached the clipboard. */
  let made = $state<{ invite: PendingInvite; copied: boolean } | null>(null);
  /** What the inspector shows: "new" for the form, or the code of the invite picked. */
  let picked = $state("new");
  // Outcomes a screen reader would not otherwise hear: an invite made, a link copied, what
  // Create found missing when the focus is already where it would go.
  const said = new Announcer();

  // Expiry is shown in whole units, so the clock only needs to move once a minute.
  let now = $state(Date.now());
  $effect(() => {
    const timer = setInterval(() => (now = Date.now()), 60_000);
    return () => clearInterval(timer);
  });

  function linkTo(invite: PendingInvite): string {
    return `${window.location.origin}/invite/${invite.code}`;
  }

  async function create(event: SubmitEvent) {
    event.preventDefault();
    if (creating) return;
    // Create stays pressable: a press with something missing says what, under the field,
    // and takes the focus to the first of them.
    missing = { name: name.trim() === "", rooms: ticked.length === 0 };
    if (missing.name || missing.rooms) {
      const lines = [missing.name && t().owner.invites.nameMissing, missing.rooms && t().owner.invites.roomsMissing].filter(Boolean);
      const field = missing.name ? nameInput : roomsList?.querySelector<HTMLElement>("button");
      await focusInvalid(field, (text) => said.say(text), lines.join(" "));
      return;
    }
    creating = true;
    failed = false;
    const sent = name;
    const back = holdFocus();
    const answer = postJson<CreateInviteAnswer>("/api/owner/invites", { name: sent.trim(), rooms: ticked });
    // The link is handed to the clipboard now, while the press still counts, and
    // arrives there once the instance has made the invite.
    const copied = copy(
      answer.then((value) => (value ? linkTo(value.invite) : Promise.reject(new Error("refused")))),
    );
    const value = await answer.catch(() => null);
    creating = false;
    if (!value) {
      failed = true;
      return;
    }
    made = { invite: value.invite, copied: await copied };
    picked = value.invite.code;
    // Whatever was typed while the invite was being made stays.
    if (name === sent) name = "";
    if (known.state === "loaded") known.data.invites = [value.invite, ...known.data.invites];
    const expires = timeLeft(value.invite.expiresAt, Date.now());
    said.say(
      textOf(
        made.copied
          ? t().owner.invites.copiedStatus(value.invite.name, expires)
          : t().owner.invites.readyStatus(value.invite.name, expires),
      ),
    );
    // The form that held the focus is gone; its place is the invite's, and copying its link.
    await back(() => copyButton);
  }

  function toggle(address: string, on: boolean) {
    if (on) missing.rooms = false;
    ticked = on
      ? rooms.filter((room) => room.address === address || ticked.includes(room.address)).map((room) => room.address)
      : ticked.filter((value) => value !== address);
  }

  async function cancel(invite: PendingInvite) {
    const back = holdFocus();
    await fetch(`/api/owner/invites/${encodeURIComponent(invite.code)}`, { method: "DELETE" }).catch(() => null);
    // Gone either way: cancelled now, or used or expired since the list was loaded.
    if (known.state === "loaded") known.data.invites = known.data.invites.filter((i) => i.code !== invite.code);
    if (made?.invite.code === invite.code) made = null;
    if (picked === invite.code) {
      picked = "new";
      // Cancel went with the invite: the focus goes to "New invite", now picked.
      await back(() => newInviteButton);
    }
  }

  // Which copy button last copied, so it can say so for a moment.
  let justCopied = $state<string | null>(null);
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;

  async function copyAgain(invite: PendingInvite) {
    if (!(await copy(linkTo(invite)))) return;
    if (made?.invite.code === invite.code) made.copied = true;
    said.say(t().common.linkCopied);
    justCopied = invite.code;
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => (justCopied = null), 1500);
  }
</script>

{#if known.state === "loading"}
  <div class="col-span-full grid h-40 place-items-center"><Loading /></div>
{:else if known.state === "loaded"}
  {const chosen = $derived(invites.find((invite) => invite.code === picked) ?? null)}
  <p class="sr-only" role="status">{said.text}</p>
  <div class="owner-columns">
    <section class="grid grid-cols-1 gap-1" aria-label={t().owner.invites.pendingLabel}>
      <h2 class="text-muted-foreground flex min-h-control-sm items-center justify-between text-xs font-normal">
        <span>{t().owner.invites.notUsedYet}</span>
        <span class="text-dim tabular-nums">{invites.length}</span>
      </h2>
      <button
        bind:this={newInviteButton}
        type="button"
        class={[
          "-mx-3 flex h-row items-center gap-2.5 rounded-md px-3 text-start font-medium transition-colors duration-150 focus-visible:outline-offset-0 [&_svg]:size-icon [&_svg]:stroke-2",
          chosen ? "text-muted-foreground hover:bg-raised hover:text-fg" : "bg-raised text-fg chosen-edge",
        ]}
        aria-current={chosen ? undefined : "true"}
        onclick={() => (picked = "new")}
      >
        <Plus />{t().owner.invites.newInvite}
      </button>
      {#if invites.length === 0}
        <p class="text-dim py-2 text-pretty">{t().owner.invites.empty}</p>
      {:else}
        <ul class="-mx-3 grid grid-cols-1 gap-0.5">
          {#each invites as invite (invite.code)}
            {const on = $derived(invite.code === chosen?.code)}
            <li>
              <!-- Cut short, the name and its rooms open whole under the row, on hover and on focus. -->
              <ClippedTip side="bottom">
                {#snippet trigger(props, measure)}
                  <button
                    {...props}
                    type="button"
                    class={[
                      "flex h-row w-full items-center gap-3 rounded-md px-3 text-start transition-colors duration-150 focus-visible:outline-offset-0",
                      on ? "bg-raised chosen-edge" : "hover:bg-raised",
                    ]}
                    aria-current={on ? "true" : undefined}
                    onclick={() => (picked = invite.code)}
                  >
                    <span class="min-w-0 flex-1 truncate" {@attach measure}>
                      <span class="font-medium"><bdi>{invite.name}</bdi></span>
                      <span class="text-muted-foreground ms-2 text-xs"><BdiParts parts={andList(invite.rooms.map((room) => room.name))} /></span>
                    </span>
                    <span class="text-muted-foreground shrink-0 text-xs tabular-nums">{timeRemaining(invite.expiresAt, now)}</span>
                  </button>
                {/snippet}
                {#snippet content()}
                  <span><bdi class="font-medium">{invite.name}</bdi><span class="text-muted-foreground ms-2"><BdiParts parts={andList(invite.rooms.map((room) => room.name))} /></span></span>
                {/snippet}
              </ClippedTip>
            </li>
          {/each}
        </ul>
      {/if}
    </section>

    <Inspector label={chosen ? chosen.name : t().owner.invites.newInvite}>
      {#if !chosen}
        <form class="grid grid-cols-1 gap-5" onsubmit={create} aria-label={t().owner.invites.newInvite} novalidate>
          <h2 class="text-base font-medium">{t().owner.invites.newInvite}</h2>
          <div class="grid gap-1.5">
            <label class="grid gap-1.5">
              <span class="text-muted-foreground text-xs">{t().you.displayName.title}</span>
              <Input
                bind:ref={nameInput}
                bind:value={name}
                maxlength={NAME_MAX}
                placeholder={t().owner.invites.namePlaceholder}
                autocomplete="off"
                spellcheck={false}
                aria-invalid={missing.name || undefined}
                aria-describedby={missing.name ? "invite-name-missing" : undefined}
                class="bg-raised-2 hover:bg-raised-2-hover focus-visible:bg-raised-2-hover"
                oninput={() => {
                  failed = false;
                  missing.name = false;
                }}
              />
            </label>
            {#if missing.name}<Problem id="invite-name-missing" text={t().owner.invites.nameMissing} />{/if}
          </div>

          <fieldset class="grid grid-cols-1 gap-1.5">
            <legend class="text-muted-foreground mb-1.5 text-xs">{t().common.rooms}</legend>
            <ul bind:this={roomsList} class="-mx-2 grid grid-cols-1 gap-0.5">
              {#each rooms as room (room.address)}
                <li>
                  <label class="hover:bg-raised-2 flex h-row cursor-pointer items-center gap-2.5 rounded-md px-2 transition-colors duration-150">
                    <Checkbox
                      checked={ticked.includes(room.address)}
                      onCheckedChange={(on) => toggle(room.address, on)}
                      aria-describedby={missing.rooms ? "invite-rooms-missing" : undefined}
                    />
                    <span class="min-w-0 flex-1 truncate font-medium"><bdi>{room.name}</bdi></span>
                  </label>
                </li>
              {/each}
            </ul>
            {#if missing.rooms}<Problem id="invite-rooms-missing" text={t().owner.invites.roomsMissing} />{/if}
          </fieldset>

          <!-- Create stays pressable (`aria-disabled` only while the invite is being made), so
               a press with something missing can say what. -->
          <div class="grid">
            <Button type="submit" class="w-fit" aria-disabled={creating ? "true" : undefined}><Copy />{t().owner.invites.createAndCopy}</Button>
            <!-- Always there, so the failure is heard as it appears. -->
            <Problem live="alert" class={failed && "pt-2"} text={failed && t().owner.invites.createFailed} />
          </div>
        </form>
      {:else}
        {const fresh = $derived(made?.invite.code === chosen.code)}
        {const copied = $derived(fresh && !!made?.copied)}
        {const expires = $derived(timeLeft(chosen.expiresAt, now))}
        <header class="grid min-w-0 grid-cols-1 gap-0.5">
          <h2 class="text-base font-medium wrap-break-word"><bdi>{chosen.name}</bdi></h2>
          <p class="text-muted-foreground text-xs text-pretty tabular-nums">
            {#if copied}
              <BdiParts parts={t().owner.invites.copiedStatus(chosen.name, expires)} />
            {:else if fresh}
              <BdiParts parts={t().owner.invites.readyStatus(chosen.name, expires)} />
            {:else}
              {t().owner.invites.unusedStatus(expires)}
            {/if}
          </p>
        </header>
        <!-- The whole link, wrapped, so the owner can see it is the one they sent. -->
        <p id="invite-link" class="bg-raised-2 text-soft rounded-md px-2.5 py-2 font-mono text-xs break-all select-all" translate="no">
          {linkTo(chosen)}
        </p>
        <div class="grid gap-1.5">
          <span class="text-muted-foreground text-xs">{t().common.rooms}</span>
          <p class="font-medium text-pretty wrap-break-word"><BdiParts parts={andList(chosen.rooms.map((room) => room.name))} /></p>
        </div>
        <div class="border-raised-2 flex flex-wrap gap-1.5 border-t pt-5">
          <Button
            bind:ref={copyButton}
            variant="secondary"
            class="bg-raised-2 hover:bg-raised-2-hover min-w-28"
            aria-describedby="invite-link"
            onclick={() => copyAgain(chosen)}
          >
            <CopyIcon copied={justCopied === chosen.code} />{justCopied === chosen.code ? t().common.copied : copied ? t().common.copyAgain : t().common.copyLink}
          </Button>
          <Button variant="destructive" onclick={() => cancel(chosen)}>{t().owner.people.cancelInvite}</Button>
        </div>
      {/if}
    </Inspector>
  </div>
{:else}
  <div class="col-span-full grid h-40 place-items-center"><Problem live="alert" text={t().owner.loadFailed} /></div>
{/if}
