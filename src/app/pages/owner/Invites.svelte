<script lang="ts">
  // The owner page's Invites section: the invites nobody has used yet, headed by "New
  // invite", and beside them the one picked, in the inspector. "New invite" is picked as
  // the section opens, so the inspector holds the form, which makes an invite and copies
  // its link at the press; the new invite then takes the form's place, with its link.
  // A picked invite shows its link to copy, and a way to cancel it. There is no
  // ready-made message; the owner pastes the link and says what they like.
  import Check from "@lucide/svelte/icons/check";
  import Copy from "@lucide/svelte/icons/copy";
  import Plus from "@lucide/svelte/icons/plus";
  import type { CreateInviteAnswer, InvitesAnswer, PendingInvite } from "../../../shared/api.ts";
  import BdiParts from "$lib/components/BdiParts.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { load, postJson, type Load } from "$lib/api.js";
  import { copy } from "$lib/clipboard.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import { t } from "$lib/i18n/index.svelte.js";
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
  /** The invite just made, and whether its link reached the clipboard. */
  let made = $state<{ invite: PendingInvite; copied: boolean } | null>(null);
  /** What the inspector shows: "new" for the form, or the code of the invite picked. */
  let picked = $state("new");

  const ready = $derived(name.trim() !== "" && ticked.length > 0 && !creating);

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
    if (!ready) return;
    creating = true;
    failed = false;
    const sent = name;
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
  }

  function toggle(address: string, on: boolean) {
    ticked = on
      ? rooms.filter((room) => room.address === address || ticked.includes(room.address)).map((room) => room.address)
      : ticked.filter((value) => value !== address);
  }

  async function cancel(invite: PendingInvite) {
    await fetch(`/api/owner/invites/${encodeURIComponent(invite.code)}`, { method: "DELETE" }).catch(() => null);
    // Gone either way: cancelled now, or used or expired since the list was loaded.
    if (known.state === "loaded") known.data.invites = known.data.invites.filter((i) => i.code !== invite.code);
    if (made?.invite.code === invite.code) made = null;
    if (picked === invite.code) picked = "new";
  }

  // Which copy button last copied, so it can say so for a moment.
  let justCopied = $state<string | null>(null);
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;

  async function copyAgain(invite: PendingInvite) {
    if (!(await copy(linkTo(invite)))) return;
    if (made?.invite.code === invite.code) made.copied = true;
    justCopied = invite.code;
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => (justCopied = null), 1500);
  }
</script>

{#if known.state === "loading"}
  <div class="col-span-full grid h-40 place-items-center"><Loading /></div>
{:else if known.state === "loaded"}
  {@const chosen = invites.find((invite) => invite.code === picked) ?? null}
  <div class="owner-columns">
    <section class="grid gap-1" aria-label={t().owner.invites.pendingLabel}>
      <h2 class="text-muted-foreground flex min-h-control-sm items-center justify-between text-xs font-normal">
        <span>{t().owner.invites.notUsedYet}</span>
        <span class="text-dim tabular-nums">{invites.length}</span>
      </h2>
      <button
        type="button"
        class={[
          "-mx-3 flex h-row items-center gap-2.5 rounded-md px-3 text-start font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-icon [&_svg]:stroke-[1.75]",
          chosen ? "text-muted-foreground hover:bg-raised hover:text-fg" : "bg-raised text-fg",
        ]}
        aria-current={chosen ? undefined : "true"}
        onclick={() => (picked = "new")}
      >
        <Plus />{t().owner.invites.newInvite}
      </button>
      {#if invites.length === 0}
        <p class="text-dim py-2 text-pretty">{t().owner.invites.empty}</p>
      {:else}
        <ul class="-mx-3 grid gap-0.5">
          {#each invites as invite (invite.code)}
            {@const on = invite.code === chosen?.code}
            <li aria-label={invite.name}>
              <button
                type="button"
                class={[
                  "flex h-row w-full items-center gap-3 rounded-md px-3 text-start transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  on ? "bg-raised" : "hover:bg-raised",
                ]}
                aria-current={on ? "true" : undefined}
                onclick={() => (picked = invite.code)}
              >
                <span class="min-w-0 flex-1 truncate">
                  <span class="font-medium"><bdi>{invite.name}</bdi></span>
                  <span class="text-muted-foreground ms-2 text-xs"><BdiParts parts={andList(invite.rooms.map((room) => room.name))} /></span>
                </span>
                <span class="text-muted-foreground shrink-0 text-xs tabular-nums">{timeRemaining(invite.expiresAt, now)}</span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </section>

    <Inspector label={chosen ? chosen.name : t().owner.invites.newInvite}>
      {#if !chosen}
        <form class="grid gap-5" onsubmit={create} aria-label={t().owner.invites.newInvite}>
          <h2 class="text-base font-medium">{t().owner.invites.newInvite}</h2>
          <label class="grid gap-1.5">
            <span class="text-muted-foreground text-xs">{t().you.displayName.title}</span>
            <Input
              bind:value={name}
              maxlength={NAME_MAX}
              placeholder={t().owner.invites.namePlaceholder}
              autocomplete="off"
              spellcheck={false}
              class="bg-raised-2 hover:bg-raised-2-hover focus-visible:bg-raised-2-hover"
              oninput={() => (failed = false)}
            />
          </label>

          <fieldset class="grid gap-1.5">
            <legend class="text-muted-foreground mb-1.5 text-xs">{t().common.rooms}</legend>
            <ul class="-mx-2 grid gap-0.5">
              {#each rooms as room (room.address)}
                <li>
                  <label class="hover:bg-raised-2 flex h-row cursor-pointer items-center gap-2.5 rounded-md px-2 transition-colors duration-150">
                    <Checkbox
                      checked={ticked.includes(room.address)}
                      onCheckedChange={(on) => toggle(room.address, on)}
                    />
                    <span class="min-w-0 flex-1 truncate font-medium"><bdi>{room.name}</bdi></span>
                  </label>
                </li>
              {/each}
            </ul>
          </fieldset>

          <div class="grid gap-2">
            <Button type="submit" class="w-fit" disabled={!ready}><Copy />{t().owner.invites.createAndCopy}</Button>
            {#if failed}
              <p class="text-muted-foreground text-xs text-pretty" role="alert">
                {t().owner.invites.createFailed}
              </p>
            {/if}
          </div>
        </form>
      {:else}
        {@const fresh = made?.invite.code === chosen.code}
        {@const copied = fresh && !!made?.copied}
        {@const expires = timeLeft(chosen.expiresAt, now)}
        <header class="grid min-w-0 grid-cols-1 gap-0.5" aria-live="polite">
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
        <p class="bg-raised-2 text-soft rounded-md px-2.5 py-2 font-mono text-xs break-all select-all" translate="no" aria-label={t().owner.people.inviteLinkLabel}>
          {linkTo(chosen)}
        </p>
        <div class="grid gap-1.5">
          <span class="text-muted-foreground text-xs">{t().common.rooms}</span>
          <p class="font-medium text-pretty wrap-break-word"><BdiParts parts={andList(chosen.rooms.map((room) => room.name))} /></p>
        </div>
        <div class="border-raised-2 flex flex-wrap gap-1.5 border-t pt-5">
          <Button variant="secondary" class="bg-raised-2 hover:bg-raised-2-hover min-w-28" onclick={() => copyAgain(chosen)}>
            {#if justCopied === chosen.code}<Check />{t().common.copied}{:else}<Copy />{copied ? t().common.copyAgain : t().common.copyLink}{/if}
          </Button>
          <Button variant="destructive" onclick={() => cancel(chosen)}>{t().owner.people.cancelInvite}</Button>
        </div>
      {/if}
    </Inspector>
  </div>
{/if}
