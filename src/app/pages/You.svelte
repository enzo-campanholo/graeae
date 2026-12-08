<script lang="ts">
  // The "You" page, the same for every member and the owner: your display name, your
  // devices with Forget, and Add a device. Appearance and language are chosen here too.
  // It opens in a panel over the page it was opened from, its heading on the close button's line.
  // Under Persona 4 it is the game's config screen: a SYSTEM stamp beside the heading, now at
  // the foot; a tab strip jumping to each section; each section a row, its label beside it;
  // and a help line saying what the current section does.
  import Icon from "$lib/components/Icon.svelte";
  import { sample } from "$sample";
  import IconButton from "$lib/components/IconButton.svelte";
  import { overlayClose } from "$lib/components/Overlay.svelte";
  import PageTitle from "$lib/components/PageTitle.svelte";
  import Prompt from "$lib/components/Prompt.svelte";
  import Stamp from "$lib/components/Stamp.svelte";
  import Section from "$lib/components/plain/Section.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { getJson, load, postJson, type Load } from "$lib/api.js";
  import { copy } from "$lib/clipboard.js";
  import { heldBack } from "$lib/hold-back.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import { language, LANGUAGE_CHOICES, LOCALE_NAMES, t } from "$lib/i18n/index.svelte.js";
  import { theme, THEME_VALUES } from "$lib/theme.svelte.js";
  import { deviceLabel, timeAgo, timeLeft } from "$lib/words.js";
  import type { DeviceInvite, DeviceInviteAnswer, DeviceSummary, Me, MeAnswer } from "../../shared/api.ts";
  import NothingHere from "./NothingHere.svelte";

  const NAME_MAX = 40;

  const close = overlayClose();

  let known = $state<Load<MeAnswer>>(sample ? { state: "loaded", data: sample.you } : { state: "loading" });
  if (!sample) {
    load<MeAnswer>("/api/me", (value) => {
      known = value;
      if (value.state === "loaded") name = value.data.name;
    });
  }

  const you = $derived(known.state === "loaded" ? known.data : null);
  holdUntil(() => known.state !== "loading");

  // Last use is shown in whole minutes at best, so the clock moves every few seconds,
  // often enough for an Add a device link's expiry too.
  let now = $state(Date.now());
  $effect(() => {
    const timer = setInterval(() => (now = Date.now()), 5_000);
    return () => clearInterval(timer);
  });

  // Display name.
  let name = $state(sample?.you.name ?? "");
  let saving = $state(false);
  let saved = $state(false);
  let nameFailed = $state(false);
  let savedTimer: ReturnType<typeof setTimeout> | undefined;
  const nameChanged = $derived(!!you && name.trim() !== "" && name.trim() !== you.name);

  async function saveName(event: SubmitEvent) {
    event.preventDefault();
    if (!you || !nameChanged || saving || sample) return;
    saving = true;
    const answer = await postJson<Me>("/api/me/name", { name: name.trim() }).catch(() => null);
    saving = false;
    if (!answer) {
      nameFailed = true;
      return;
    }
    you.name = answer.name;
    name = answer.name;
    saved = true;
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => (saved = false), 1500);
  }

  // Devices. Forgetting another device is done at the press, since adding it back is
  // one invite away. Forgetting this one asks first: coming back on it takes an invite.
  let confirmingThis = $state(false);
  let forgetting = $state<string | null>(null);

  async function forget(device: DeviceSummary) {
    if (!you || sample) return;
    if (device.current && !confirmingThis) {
      confirmingThis = true;
      return;
    }
    forgetting = device.id;
    const response = await fetch(`/api/me/devices/${encodeURIComponent(device.id)}`, { method: "DELETE" }).catch(
      () => null,
    );
    forgetting = null;
    confirmingThis = false;
    // This browser is a stranger here now: the whole tab, the page under "You" with it,
    // shows what any stranger sees, as the owner page does for the owner's own device.
    if (device.current && response?.ok) window.location.reload();
    else if (response?.ok) you.devices = you.devices.filter((d) => d.id !== device.id);
    else await refresh();
  }

  // Add a device: a link for another browser, copied at the press and shown too.
  let made = $state<{ invite: DeviceInvite; copied: boolean; devices: string[] } | null>(null);
  let adding = $state(false);
  let addFailed = $state(false);
  let justCopied = $state(false);
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;
  const expired = $derived(!!made && now >= made.invite.expiresAt);

  function linkTo(invite: DeviceInvite): string {
    return `${window.location.origin}/invite/${invite.code}`;
  }

  async function addDevice() {
    if (!you || adding || sample) return;
    adding = true;
    addFailed = false;
    const answer = postJson<DeviceInviteAnswer>("/api/me/devices", {});
    // Handed to the clipboard now, while the press still counts.
    const copied = copy(answer.then((value) => (value ? linkTo(value.invite) : Promise.reject(new Error("refused")))));
    const value = await answer.catch(() => null);
    adding = false;
    if (!value) {
      addFailed = true;
      return;
    }
    now = Date.now();
    made = { invite: value.invite, copied: await copied, devices: you.devices.map((d) => d.id) };
  }

  async function copyAgain() {
    if (!made || !(await copy(linkTo(made.invite)))) return;
    made.copied = true;
    justCopied = true;
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => (justCopied = false), 1500);
  }

  // Coming back from the other browser shows the device it became.
  async function refresh() {
    if (sample || known.state !== "loaded") return;
    const answer = await getJson<MeAnswer>("/api/me").catch(() => undefined);
    if (answer === undefined) return;
    // Forgotten from another device: the whole tab is a stranger's, as when it is forgotten here.
    if (answer === null) {
      window.location.reload();
      return;
    }
    known.data.devices = answer.devices;
    if (made && answer.devices.some((d) => !made!.devices.includes(d.id))) made = null;
  }

  function onvisibilitychange() {
    if (document.visibilityState === "visible") void refresh();
  }

  // WAI-ARIA radio group navigation for the segmented controls (Appearance and Language).
  function onRadioKeydown<T>(
    event: KeyboardEvent,
    values: readonly T[],
    current: T,
    select: (value: T) => void,
  ) {
    const at = values.indexOf(current);
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (at + 1) % values.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (at - 1 + values.length) % values.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = values.length - 1;
    if (next === -1) return;
    event.preventDefault();
    select(values[next]!);
    (event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>("[role=radio]")[next]?.focus();
  }

  // Persona 4's config screen: a tab for each section, the current one the section last
  // jumped to or holding the focus, and a help line at the foot saying what it does.
  const YOU_SECTIONS = ["name", "devices", "appearance", "language"] as const;
  type YouSection = (typeof YOU_SECTIONS)[number];
  let current = $state<YouSection>("name");

  function tabName(key: YouSection): string {
    if (key === "name") return t().you.nameTab;
    return t().you[key].title;
  }

  function jump(key: YouSection) {
    current = key;
    const row = document.getElementById(`you-${key}`);
    row?.scrollIntoView({ block: "nearest", behavior: "instant" });
    row?.focus({ preventScroll: true });
  }

  /** Attached under Persona 4 alone: the focus entering a section's row makes it current. */
  function followFocus(rows: HTMLElement) {
    const onfocusin = (event: FocusEvent) => {
      const row = (event.target as HTMLElement).closest<HTMLElement>("[data-slot=you-row]");
      const key = row?.id.replace(/^you-/, "");
      if (key && (YOU_SECTIONS as readonly string[]).includes(key)) current = key as YouSection;
    };
    rows.addEventListener("focusin", onfocusin);
    return () => rows.removeEventListener("focusin", onfocusin);
  }
</script>

<svelte:window onfocus={refresh} />
<svelte:document {onvisibilitychange} />

{#if known.state === "refused"}
  <NothingHere />
{:else}
  <PageTitle title={t().common.pageTitle(t().you.title)} />
  <div data-slot="you" data-ground class="grid gap-8 px-8 pt-6 pb-8">
    <div data-slot="you-head" class="-mr-4 flex items-center justify-between">
      <h1 class="text-xl font-medium">{t().you.title}</h1>
      <Stamp text="SYSTEM" class="ms-3 me-auto" />
      {#if theme.persona4}
        <Prompt label={t().common.close} onclick={close} />
      {:else}
        <IconButton label={t().common.close} key="Esc" onclick={close}><Icon name="x" /></IconButton>
      {/if}
    </div>

    {#if theme.persona4}
      <!-- Persona 4's tab strip: a jump to each row; the current one follows the keyboard. -->
      <nav data-slot="you-tabs" aria-label={t().you.sectionsLabel}>
        {#each YOU_SECTIONS as key (key)}
          <a
            href="#you-{key}"
            aria-current={key === current ? "true" : undefined}
            onclick={(event) => {
              event.preventDefault();
              jump(key);
            }}
          >
            {tabName(key)}
          </a>
        {/each}
      </nav>
    {/if}

    <div data-slot="you-rows" data-ground class="contents" {@attach theme.persona4 ? followFocus : undefined}>
      <Section id="you-name" title={t().you.displayName.title} description={t().you.displayName.description}>
        <form class="grid gap-2" onsubmit={saveName}>
          <div class="flex gap-1.5">
            <Input
              class="max-w-72"
              bind:value={name}
              aria-label={t().you.displayName.title}
              aria-invalid={nameFailed || undefined}
              maxlength={NAME_MAX}
              autocomplete="off"
              spellcheck={false}
              disabled={!you}
              oninput={() => (nameFailed = false)}
            />
            <Button type="submit" variant="secondary" class="min-w-24" disabled={!nameChanged || saving}>
              {#if saved && !nameChanged}<Icon name="check" />{t().common.saved}{:else}{t().common.save}{/if}
            </Button>
          </div>
          {#if nameFailed}
            <p class="text-muted-foreground text-xs" role="alert">
              {t().you.displayName.failed(NAME_MAX)}
            </p>
          {/if}
        </form>
      </Section>

      <Section id="you-devices" title={t().you.devices.title} description={t().you.devices.description}>
        <ul class="-mx-3 grid gap-0.5" aria-label={t().you.devices.listLabel}>
          {#if !you}
            {#each [0, 1] as i (i)}
              <li class="flex h-item-row flex-col justify-center gap-2 px-3" aria-hidden="true" {@attach heldBack}>
                <span class="bg-raised h-3.5 w-36 rounded-sm"></span>
                <span class="bg-raised h-3 w-24 rounded-sm opacity-60"></span>
              </li>
            {/each}
          {:else}
            {#each you.devices as device (device.id)}
              {@const label = deviceLabel(device.browser, device.os)}
              {@const asking = device.current && confirmingThis}
              <li
                class={[
                  "flex h-item-row items-center gap-4 rounded-md pr-2 pl-3 transition-colors duration-150",
                  asking ? "bg-raised" : "hover:bg-raised",
                ]}
                aria-label={label}
              >
                <span class="grid min-w-0 flex-1 gap-0.5">
                  <span class="truncate font-medium">{label}</span>
                  <span class="text-muted-foreground truncate text-xs">
                    {#if asking}
                      {t().you.devices.confirmThis}
                    {:else if device.current}
                      {t().you.devices.thisDevice}
                    {:else}
                      {t().you.devices.lastUsed(timeAgo(device.lastUsed, now))}
                    {/if}
                  </span>
                </span>
                {#if asking}
                  <Button variant="ghost" size="sm" onclick={() => (confirmingThis = false)}>{t().common.keep}</Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    class="bg-stop/14 text-stop"
                    disabled={forgetting === device.id}
                    onclick={() => forget(device)}
                  >
                    {t().you.devices.forgetThis}
                  </Button>
                {:else}
                  <Button
                    variant="destructive"
                    size="sm"
                    data-action="forget"
                    disabled={forgetting === device.id}
                    onclick={() => forget(device)}
                  >
                    {t().common.forget}
                  </Button>
                {/if}
              </li>
            {/each}
          {/if}
        </ul>

        <div class="grid gap-3">
          <div class="flex items-center gap-3">
            <Button variant="secondary" disabled={!you || adding} onclick={addDevice}><Icon name="plus" />{t().you.devices.add}</Button>
            {#if addFailed}
              <p class="text-muted-foreground text-xs" role="alert">{t().you.devices.addFailed}</p>
            {/if}
          </div>

          {#if made}
            {@const { invite, copied } = made}
            <section data-slot="device-link" class="bg-raised grid gap-3 rounded-lg p-3" aria-label={t().you.devices.linkRegionLabel} aria-live="polite">
              {#if expired}
                <div class="grid gap-0.5">
                  <p class="font-medium">{t().you.devices.expiredHeading}</p>
                  <p class="text-muted-foreground text-xs">{t().you.devices.expiredBody}</p>
                </div>
              {:else}
                {@const expires = timeLeft(invite.expiresAt, now)}
                <div class="grid gap-0.5">
                  <p class="font-medium">{copied ? t().you.devices.copiedHeading : t().you.devices.readyHeading}</p>
                  <p class="text-muted-foreground text-xs">
                    {copied ? t().you.devices.copiedBody(expires) : t().you.devices.readyBody(expires)}
                  </p>
                </div>
                <!-- The whole link, wrapped, so it can be checked against the one pasted. -->
                <p data-slot="device-link-url" class="bg-raised-2 text-soft rounded-md px-2.5 py-2 text-xs break-all select-all" aria-label={t().you.devices.linkLabel}>
                  {linkTo(invite)}
                </p>
                <Button variant="secondary" class="bg-raised-2 hover:bg-raised-2 w-fit min-w-28" onclick={copyAgain}>
                  {#if justCopied}<Icon name="check" />{t().common.copied}{:else}<Icon name="copy" />{copied ? t().common.copyAgain : t().common.copy}{/if}
                </Button>
              {/if}
            </section>
          {/if}
        </div>
      </Section>

      <Section id="you-appearance" title={t().you.appearance.title}>
        <div
          class="bg-raised flex w-fit gap-0.5 rounded-md p-0.5"
          role="radiogroup"
          data-slot="segmented"
          aria-label={t().you.appearance.title}
          tabindex="-1"
          onkeydown={(event) => onRadioKeydown(event, THEME_VALUES, theme.current, (value) => theme.set(value))}
        >
          {#each THEME_VALUES as value (value)}
            {@const checked = theme.current === value}
            <button
              type="button"
              role="radio"
              aria-checked={checked}
              tabindex={checked ? 0 : -1}
              class={[
                "h-control-sm rounded-sm px-3 text-xs font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                checked ? "bg-raised-2 text-fg" : "text-muted-foreground hover:text-fg",
              ]}
              onclick={() => theme.set(value)}
            >
              {t().you.appearance.options[value]}
            </button>
          {/each}
        </div>
      </Section>

      <Section id="you-language" title={t().you.language.title}>
        <div
          class="bg-raised flex w-fit gap-0.5 rounded-md p-0.5"
          role="radiogroup"
          data-slot="segmented"
          aria-label={t().you.language.title}
          tabindex="-1"
          onkeydown={(event) => onRadioKeydown(event, LANGUAGE_CHOICES, language.choice, (value) => language.set(value))}
        >
          {#each LANGUAGE_CHOICES as value (value)}
            {@const checked = language.choice === value}
            <button
              type="button"
              role="radio"
              aria-checked={checked}
              tabindex={checked ? 0 : -1}
              lang={value === "system" ? undefined : value}
              class={[
                "h-control-sm rounded-sm px-3 text-xs font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                checked ? "bg-raised-2 text-fg" : "text-muted-foreground hover:text-fg",
              ]}
              onclick={() => language.set(value)}
            >
              {value === "system" ? t().you.language.matchBrowser : LOCALE_NAMES[value]}
            </button>
          {/each}
        </div>
      </Section>
    </div>

    {#if theme.persona4}
      <p data-slot="you-help">{t().you.help[current]}</p>
    {/if}
  </div>
{/if}
