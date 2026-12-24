<script lang="ts" module>
  export const OWNER_SECTIONS = ["people", "invites", "rooms", "usage"] as const;
  export type OwnerSection = (typeof OWNER_SECTIONS)[number];
</script>

<script lang="ts">
  // The owner page, in its panel over the page it was opened from: four sections in a
  // navigation on the left, with the usage meter always in view at its foot, over the release
  // the instance runs, and the chosen section in the inset panel beside it, the close button
  // at its top right. The meter and the Usage section read the same figures, kept fresh while
  // the page is open.
  import Gauge from "@lucide/svelte/icons/gauge";
  import Link from "@lucide/svelte/icons/link";
  import Users from "@lucide/svelte/icons/users";
  import DoorOpen from "@lucide/svelte/icons/door-open";
  import X from "@lucide/svelte/icons/x";
  import { tick, type Component } from "svelte";
  import { sample } from "$sample";
  import IconButton from "$lib/components/IconButton.svelte";
  import { overlayClose } from "$lib/components/Overlay.svelte";
  import UsageMeter from "$lib/components/UsageMeter.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import { askAhead, load, type Load } from "$lib/api.js";
  import { focusHeading } from "$lib/focus-heading.js";
  import { heldBack } from "$lib/hold-back.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import PageTitle from "$lib/components/PageTitle.svelte";
  import Swap from "$lib/components/Swap.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import { OwnerUsage } from "$lib/owner-usage.svelte.js";
  import type { MeAnswer } from "../../shared/api.ts";
  import { RELEASE, RELEASES } from "$lib/release.js";
  import NothingHere from "./NothingHere.svelte";
  import Invites from "./owner/Invites.svelte";
  import People from "./owner/People.svelte";
  import OwnerRooms from "./owner/Rooms.svelte";
  import Usage from "./owner/Usage.svelte";

  let { section }: { section: OwnerSection } = $props();

  const close = overlayClose();

  const sectionIcons: Record<OwnerSection, Component> = {
    people: Users,
    invites: Link,
    rooms: DoorOpen,
    usage: Gauge,
  };

  // The section on screen. A move to another one keeps this one, the navigation's mark
  // included, until the next one has its list, then swaps all of it in one frame.
  // svelte-ignore state_referenced_locally
  let shown = $state(section);

  // A move to another section focuses its name, so a screen reader hears it and Tab goes on
  // into it; not the section the owner page opened on, where the overlay places the focus.
  let content = $state<HTMLElement | null>(null);
  let opened = false;
  function onshow(key: OwnerSection) {
    shown = key;
    if (opened) void focusHeading(content);
    opened = true;
  }

  // The instance refuses the owner page to anyone else, but a page reached inside the
  // app was never fetched, so it asks who this is before showing anything.
  let me = $state<Load<MeAnswer>>(
    sample ? { state: "loaded", data: { name: "", owner: true, devices: [], home: "/" } } : { state: "loading" },
  );
  if (!sample) load<MeAnswer>("/api/me", (value) => (me = value));
  const owner = $derived(me.state === "loaded" && me.data.owner);

  // What the page shows first, the meter's figures and the section's list, is asked for with it,
  // rather than after it. The instance refuses both to anyone but the owner, as it does any
  // address, so a member still sees "Nothing here" and learns nothing.
  const LISTS: Record<OwnerSection, readonly string[]> = {
    people: ["/api/owner/people"],
    invites: ["/api/owner/invites"],
    rooms: ["/api/owner/rooms", "/api/owner/people"],
    usage: [],
  };
  // svelte-ignore state_referenced_locally
  const forget = sample ? () => {} : askAhead(["/api/owner/usage", ...LISTS[section]]);
  $effect(() => {
    // By then the section on screen has taken its own.
    if (me.state !== "loading") void tick().then(forget);
  });
  $effect(() => forget);

  // Kept fresh only once the instance has said this is the owner.
  const usage = new OwnerUsage();
  $effect(() => {
    if (owner && !sample) return usage.watch();
  });
  const meter = $derived(sample?.owner ?? usage.figures);

  // The page appears with the owner known and the meter's figures in; its section holds it too.
  holdUntil(() => me.state !== "loading" && (!owner || !!meter));
</script>

{#if owner}<PageTitle title={t().common.ownerSectionTitle(t().owner.sections[shown].label)} />{/if}

{#if me.state === "loading"}
  <div class="grid h-full place-items-center p-6"><Loading /></div>
{:else if !owner}
  <NothingHere />
{:else}
  <!-- Under 40rem (Tailwind's `sm`: 400% zoom, or a narrow window) the navigation would leave
       the section no room: it goes above the section, and the panel scrolls as a whole. -->
  <div class="flex h-full py-2 pe-2 max-sm:relative max-sm:flex-col max-sm:gap-2 max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:ps-2">
    <!-- On a window too short for all of it (a phone held sideways) it scrolls on its own. -->
    <aside class="flex w-owner-nav shrink-0 flex-col overflow-y-auto overscroll-contain px-2 max-sm:w-auto max-sm:overflow-visible">
      <!-- As the room's bar: a row for tools, then the page's name under it at the headline
           step. No house: closing goes back to the page under it. Not a heading: each
           section's own name is the page's heading. -->
      <header>
        <div class="h-header"></div>
        <p class="px-2 text-xl font-medium">{t().common.owner}</p>
      </header>
      <nav class="grid gap-0.5 pt-3" aria-label={t().owner.navLabel}>
        {#each OWNER_SECTIONS as key (key)}
          {const Icon = $derived(sectionIcons[key])}
          <a
            href="/owner/{key}"
            aria-current={key === shown ? "page" : undefined}
            class={[
              "flex h-row items-center gap-2.5 rounded-md px-2 font-medium transition-colors duration-150 focus-visible:outline-offset-0 [&_svg]:size-icon [&_svg]:stroke-2",
              key === shown ? "bg-raised text-fg chosen-edge" : "text-muted-foreground hover:bg-raised hover:text-fg",
            ]}
          >
            <Icon />{t().owner.sections[key].label}
          </a>
        {/each}
      </nav>
      <a
        href="/owner/usage"
        class="hover:bg-raised mt-auto rounded-md p-2 transition-colors duration-150 focus-visible:outline-offset-0"
      >
        {#if meter}
          <UsageMeter used={meter.used} budget={meter.budget} />
        {:else}
          <div class="grid gap-2" aria-hidden="true" {@attach heldBack}>
            <span class="bg-raised h-3 w-28 rounded-sm"></span>
            <span class="bg-raised h-1 rounded-full"></span>
          </div>
        {/if}
      </a>
      {#if RELEASE !== null}
        <a
          class="text-dim hover:text-fg mb-1 w-fit max-w-full rounded-md px-2 py-1 text-xs break-all underline-offset-4 transition-colors duration-150 hover:underline focus-visible:outline-offset-0"
          href={RELEASES}
          target="_blank"
          rel="noreferrer"
          translate="no"
          aria-label={t().owner.releasesLabel(RELEASE)}>{RELEASE}</a
        >
      {/if}
    </aside>

    <!-- The close button sits 8px in from the top right, inside the content's 40px side
         padding, so nothing in the content ever runs under it, however narrow the panel: a
         list's rows reach 12px into that padding, and where the content is narrower than 40rem
         beside the navigation (640 to 1032px), the section keeps 16px more at its end
         (`owner-page` in app.css), so they end 4px short of the button as they scroll by.
         With the navigation above (under 40rem), the button sits in the navigation's empty
         top row instead, scrolls away with it, and comes after the navigation in Tab order;
         the content keeps 16px each side. -->
    <main bind:this={content} class="bg-stage min-w-0 flex-1 scroll-pt-9 overflow-y-auto overscroll-contain rounded-xl forced-colors:border max-sm:flex-none max-sm:overflow-visible">
      <div class="sticky top-0 z-10 flex h-0 justify-end max-sm:absolute max-sm:inset-e-0 max-sm:top-0">
        <div class="pt-2 pe-2"><IconButton label={t().common.close} key="Esc" onclick={close}><X /></IconButton></div>
      </div>
      <div class="@container/owner-content mx-auto max-w-owner px-10 pt-9 pb-16 max-sm:px-4">
        <Swap key={section} value={section} {onshow}>
          {#snippet children(key)}
            <!-- The side column starts beside the section's name (`owner-page` in app.css),
                 so however many lines the intro takes, it stays put. -->
            <div class="owner-page">
              <div class="col-start-1 row-start-1 grid gap-1">
                <h1 class="text-xl font-medium">{t().owner.sections[key].label}</h1>
                <p class="text-muted-foreground max-w-[35rem] text-balance">{t().owner.sections[key].description}</p>
              </div>
              {#if key === "people" && !sample}<People />{/if}
              {#if key === "invites" && !sample}<Invites />{/if}
              {#if key === "rooms" && !sample}<OwnerRooms />{/if}
              {#if key === "usage" && !sample}<Usage {usage} />{/if}
            </div>
          {/snippet}
        </Swap>
      </div>
    </main>
  </div>
{/if}
