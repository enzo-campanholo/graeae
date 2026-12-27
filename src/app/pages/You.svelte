<script lang="ts">
  // The "You" page, the same for every member and the owner: your display name, your
  // devices with Forget, and Add a device. Appearance and language are chosen here too.
  // It opens in a panel over the page it was opened from, its heading on the close button's line.
  import Check from "@lucide/svelte/icons/check";
  import Plus from "@lucide/svelte/icons/plus";
  import { sample } from "$sample";
  import X from "@lucide/svelte/icons/x";
  import { tick } from "svelte";
  import CopyIcon from "$lib/components/CopyIcon.svelte";
  import IconButton from "$lib/components/IconButton.svelte";
  import { overlayClose } from "$lib/components/Overlay.svelte";
  import PageTitle from "$lib/components/PageTitle.svelte";
  import Problem from "$lib/components/Problem.svelte";
  import Section from "$lib/components/plain/Section.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Announcer } from "$lib/announce.svelte.js";
  import { getJson, load, postJson, type Load } from "$lib/api.js";
  import { copy } from "$lib/clipboard.js";
  import { holdFocus } from "$lib/focus.js";
  import { heldBack } from "$lib/hold-back.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import { language, LANGUAGE_CHOICES, LOCALE_NAMES, t } from "$lib/i18n/index.svelte.js";
  import { capturesScreens } from "$lib/abilities.svelte.js";
  import { keyShortcuts } from "$lib/shortcuts.svelte.js";
  import { theme, THEME_VALUES } from "$lib/theme.svelte.js";
  import { deviceLabel, timeAgo, timeLeft } from "$lib/words.js";
  import type { DeviceInvite, DeviceInviteAnswer, DeviceSummary, Me, MeAnswer } from "../../shared/api.ts";
  import NothingHere from "./NothingHere.svelte";

  const NAME_MAX = 40;

  const close = overlayClose();
  // Outcomes a screen reader would not otherwise hear: a name saved, a link copied.
  const said = new Announcer();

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
    said.say(t().common.saved);
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => (saved = false), 1500);
  }

  // Devices. Forget asks first, in the device's row (`confirming`, its id): using it
  // again takes an invite, and this one loses graeae at once.
  let confirming = $state<string | null>(null);
  let forgetting = $state<string | null>(null);
  // The device whose forgetting failed: it keeps asking, with a line that says so.
  let failed = $state<string | null>(null);
  // The focus follows the swap: Keep holds it once a device asks, and that device's Forget
  // gets it back when Keep is pressed; a device forgotten hands it to the next one's Forget.
  let keepButton = $state<HTMLElement | null>(null);
  let devicesList = $state<HTMLElement | null>(null);
  let addButton = $state<HTMLElement | null>(null);

  async function keep() {
    // Off, as Forget is, while the page does not yet know whether the device went.
    if (forgetting) return;
    const id = confirming;
    confirming = null;
    failed = null;
    await tick();
    devicesList?.querySelector<HTMLElement>(`[data-device="${CSS.escape(id ?? "")}"] [data-forget]`)?.focus();
  }

  async function forget(device: DeviceSummary) {
    if (!you || sample || forgetting) return;
    if (confirming !== device.id) {
      confirming = device.id;
      failed = null;
      await tick();
      keepButton?.focus();
      return;
    }
    const at = you.devices.indexOf(device);
    const back = holdFocus();
    forgetting = device.id;
    failed = null;
    const response = await fetch(`/api/me/devices/${encodeURIComponent(device.id)}`, { method: "DELETE" }).catch(
      () => null,
    );
    // This browser is a stranger here now: the whole tab, the page under "You" with it,
    // shows what any stranger sees, as the owner page does for the owner's own device.
    if (device.current && response?.ok) {
      window.location.reload();
      return;
    }
    if (response?.ok) {
      forgetting = null;
      devicesAre(you.devices.filter((d) => d.id !== device.id));
    } else {
      // Still pending until the page knows whether it went, so another press sends nothing.
      await refresh();
      forgetting = null;
      // Still there: it keeps asking and says so, and its Forget keeps the focus.
      if (known.state === "loaded" && known.data.devices.some((d) => d.id === device.id)) {
        failed = device.id;
        return;
      }
    }
    confirming = null;
    // Only if the focus is still where the press left it, or on nothing.
    await back(() => {
      const left = devicesList?.querySelectorAll<HTMLElement>("[data-forget]") ?? [];
      return left[Math.min(at, left.length - 1)] ?? addButton;
    });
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
    said.say(made.copied ? t().you.devices.copiedHeading : t().you.devices.readyHeading);
  }

  async function copyAgain() {
    if (!made || !(await copy(linkTo(made.invite)))) return;
    said.say(t().common.linkCopied);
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
    devicesAre(answer.devices);
  }

  /**
   * The devices as the instance has them now. The link shown was used if one is new, and has
   * ended if one is gone (forgetting any ends every unused link), so it leaves the page.
   */
  function devicesAre(devices: DeviceSummary[]) {
    if (!you) return;
    you.devices = devices;
    if (made && (devices.length !== made.devices.length || devices.some((d) => !made!.devices.includes(d.id)))) made = null;
  }

  function onvisibilitychange() {
    if (document.visibilityState === "visible") void refresh();
  }

  // WAI-ARIA radio group navigation for the segmented controls (Appearance and Language).
  // On, then Off: the room's one-key shortcuts (`lib/shortcuts.svelte.ts`).
  const SHORTCUT_CHOICES: readonly boolean[] = [true, false];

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
</script>

<svelte:window onfocus={refresh} />
<svelte:document {onvisibilitychange} />

{#if known.state === "refused"}
  <NothingHere />
{:else}
  <PageTitle title={t().common.pageTitle(t().you.title)} />
  <div class="grid gap-8 px-8 pt-6 pb-8 max-sm:px-4">
    <div class="-me-4 flex items-center justify-between max-sm:-me-2">
      <h1 class="text-xl font-medium">{t().you.title}</h1>
      <IconButton label={t().common.close} key="Esc" onclick={close}><X /></IconButton>
    </div>
    <p class="sr-only" role="status">{said.text}</p>

    <Section title={t().you.displayName.title} description={t().you.displayName.description} for="display-name">
      <!-- Save stays in reach with nothing to save, and while saving (`aria-disabled`), so the
           focus is not dropped when the name it saved makes it idle again. -->
      <form class="grid" onsubmit={saveName}>
        <div class="flex gap-1.5">
          <Input
            id="display-name"
            class="max-w-72"
            bind:value={name}
            aria-describedby={nameFailed ? "display-name-description display-name-failed" : "display-name-description"}
            aria-invalid={nameFailed || undefined}
            maxlength={NAME_MAX}
            autocomplete="nickname"
            spellcheck={false}
            disabled={!you}
            oninput={() => (nameFailed = false)}
          />
          <Button type="submit" variant="secondary" class="min-w-24" aria-disabled={!nameChanged || saving ? "true" : undefined}>
            {#if saved && !nameChanged}<Check />{t().common.saved}{:else}{t().common.save}{/if}
          </Button>
        </div>
        <!-- Always there, so the failure is heard as it appears. -->
        <Problem id="display-name-failed" live="alert" class={nameFailed && "pt-2"} text={nameFailed && t().you.displayName.failed} />
      </form>
    </Section>

    <Section title={t().you.devices.title} description={t().you.devices.description}>
      <ul bind:this={devicesList} class="-mx-3 grid gap-0.5" aria-label={t().you.devices.listLabel}>
        {#if !you}
          {#each [0, 1] as i (i)}
            <li class="flex h-item-row flex-col justify-center gap-2 px-3" aria-hidden="true" {@attach heldBack}>
              <span class="bg-raised h-3.5 w-36 rounded-sm"></span>
              <span class="bg-raised h-3 w-24 rounded-sm opacity-60"></span>
            </li>
          {/each}
        {:else}
          {#each you.devices as device (device.id)}
            {const label = $derived(deviceLabel(device.browser, device.os))}
            {const asking = $derived(confirming === device.id)}
            <li
              data-device={device.id}
              class={[
                "flex min-h-item-row flex-wrap items-center gap-x-4 gap-y-1 rounded-md py-1.5 ps-3 pe-2 transition-colors duration-150",
                asking ? "bg-raised" : "hover:bg-raised",
              ]}
            >
              <span class="grid min-w-0 flex-1 gap-0.5">
                <span class="font-medium wrap-break-word">{label}</span>
                <span id="device-{device.id}-when" class="text-muted-foreground text-xs text-pretty tabular-nums">
                  {device.current ? t().you.devices.thisDevice : t().you.devices.lastUsed(timeAgo(device.lastUsed, now))}
                </span>
                {#if asking}
                  <span id="device-{device.id}-asks" class="text-muted-foreground text-xs text-pretty">
                    {device.current ? t().you.devices.confirmThis : t().you.devices.confirmOther}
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
                  aria-label={device.current ? undefined : t().you.devices.forgetLabel(label)}
                  aria-describedby="device-{device.id}-when device-{device.id}-asks device-{device.id}-failed"
                  aria-disabled={forgetting === device.id ? "true" : undefined}
                  onclick={(event) => event.detail < 2 && forget(device)}
                >
                  {device.current ? t().you.devices.forgetThis : t().common.forget}
                </Button>
                <!-- There while it asks, so a failure is heard as it appears. -->
                <Problem id="device-{device.id}-failed" live="alert" class="basis-full empty:sr-only" text={failed === device.id && t().you.devices.forgetFailed} />
              {:else}
                <!-- Named for its device, since two can share a label; the line under it says when it was last used. -->
                <Button
                  variant="destructive"
                  size="sm"
                  data-forget
                  aria-label={t().you.devices.forgetLabel(label)}
                  aria-describedby="device-{device.id}-when"
                  aria-disabled={forgetting ? "true" : undefined}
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
          <Button bind:ref={addButton} variant="secondary" disabled={!you} aria-disabled={adding ? "true" : undefined} onclick={addDevice}><Plus />{t().you.devices.add}</Button>
          <!-- Always there, so the failure is heard as it appears. -->
          <Problem live="alert" text={addFailed && t().you.devices.addFailed} />
        </div>

        {#if made}
          {const { invite, copied } = $derived(made)}
          <!-- What it says as it appears is heard from the page's status line (`said`). -->
          <section class="bg-raised grid gap-3 rounded-lg p-3 forced-colors:border" aria-label={t().you.devices.linkRegionLabel}>
            {#if expired}
              <div class="grid gap-0.5">
                <p class="font-medium">{t().you.devices.expiredHeading}</p>
                <p class="text-muted-foreground text-xs text-pretty">{t().you.devices.expiredBody}</p>
              </div>
            {:else}
              {const expires = $derived(timeLeft(invite.expiresAt, now))}
              <div class="grid gap-0.5">
                <p class="font-medium">{copied ? t().you.devices.copiedHeading : t().you.devices.readyHeading}</p>
                <p class="text-muted-foreground text-xs text-pretty tabular-nums">
                  {copied ? t().you.devices.copiedBody(expires) : t().you.devices.readyBody(expires)}
                </p>
              </div>
              <!-- The whole link, wrapped, so it can be checked against the one pasted. -->
              <p id="device-link" class="bg-raised-2 text-soft rounded-md px-2.5 py-2 font-mono text-xs break-all select-all" translate="no">
                {linkTo(invite)}
              </p>
              <Button variant="secondary" class="bg-raised-2 hover:bg-raised-2-hover w-fit min-w-28" aria-describedby="device-link" onclick={copyAgain}>
                <CopyIcon copied={justCopied} />{justCopied ? t().common.copied : copied ? t().common.copyAgain : t().common.copy}
              </Button>
            {/if}
          </section>
        {/if}
      </div>
    </Section>

    <!-- In a window under 40rem, an option of these segmented controls whose words wrap to two
         lines (Language's, at 320px) grows to hold them. -->
    <Section title={t().you.appearance.title}>
      <div
        class="bg-raised flex w-fit gap-0.5 rounded-md p-0.5"
        role="radiogroup"
        aria-label={t().you.appearance.title}
        tabindex="-1"
        onkeydown={(event) => onRadioKeydown(event, THEME_VALUES, theme.current, (value) => theme.set(value))}
      >
        {#each THEME_VALUES as value (value)}
          {const checked = $derived(theme.current === value)}
          <button
            type="button"
            role="radio"
            aria-checked={checked}
            tabindex={checked ? 0 : -1}
            class={[
              "h-control-sm rounded-sm px-3 text-xs font-medium transition-colors duration-150 focus-visible:outline-offset-0 max-sm:h-auto max-sm:min-h-control-sm max-sm:py-1",
              checked ? "bg-raised-2 text-fg inset-ring inset-ring-edge chosen-edge" : "text-muted-foreground hover:text-fg",
            ]}
            onclick={() => theme.set(value)}
          >
            {t().you.appearance.options[value]}
          </button>
        {/each}
      </div>
    </Section>

    <Section title={t().you.language.title}>
      <div
        class="bg-raised flex w-fit gap-0.5 rounded-md p-0.5"
        role="radiogroup"
        aria-label={t().you.language.title}
        tabindex="-1"
        onkeydown={(event) => onRadioKeydown(event, LANGUAGE_CHOICES, language.choice, (value) => language.set(value))}
      >
        {#each LANGUAGE_CHOICES as value (value)}
          {const checked = $derived(language.choice === value)}
          <button
            type="button"
            role="radio"
            aria-checked={checked}
            tabindex={checked ? 0 : -1}
            lang={value === "system" ? undefined : value}
            class={[
              "h-control-sm rounded-sm px-3 text-xs font-medium transition-colors duration-150 focus-visible:outline-offset-0 max-sm:h-auto max-sm:min-h-control-sm max-sm:py-1",
              checked ? "bg-raised-2 text-fg inset-ring inset-ring-edge chosen-edge" : "text-muted-foreground hover:text-fg",
            ]}
            onclick={() => language.set(value)}
          >
            {value === "system" ? t().you.language.matchBrowser : LOCALE_NAMES[value]}
          </button>
        {/each}
      </div>
    </Section>

    <Section title={t().you.shortcuts.title} description={capturesScreens ? t().you.shortcuts.description : t().you.shortcuts.descriptionNoScreen} describedId="shortcuts-description">
      <div
        class="bg-raised flex w-fit gap-0.5 rounded-md p-0.5"
        role="radiogroup"
        aria-label={t().you.shortcuts.title}
        aria-describedby="shortcuts-description"
        tabindex="-1"
        onkeydown={(event) => onRadioKeydown(event, SHORTCUT_CHOICES, keyShortcuts.on, (value) => keyShortcuts.set(value))}
      >
        {#each SHORTCUT_CHOICES as value (value)}
          {const checked = $derived(keyShortcuts.on === value)}
          <button
            type="button"
            role="radio"
            aria-checked={checked}
            tabindex={checked ? 0 : -1}
            class={[
              "h-control-sm rounded-sm px-3 text-xs font-medium transition-colors duration-150 focus-visible:outline-offset-0 max-sm:h-auto max-sm:min-h-control-sm max-sm:py-1",
              checked ? "bg-raised-2 text-fg inset-ring inset-ring-edge chosen-edge" : "text-muted-foreground hover:text-fg",
            ]}
            onclick={() => keyShortcuts.set(value)}
          >
            {t().you.shortcuts.options[value ? "on" : "off"]}
          </button>
        {/each}
      </div>
    </Section>
  </div>
{/if}
