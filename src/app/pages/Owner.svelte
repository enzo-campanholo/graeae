<script lang="ts" module>
  export const OWNER_SECTIONS = ["people", "invites", "rooms", "usage"] as const;
  export type OwnerSection = (typeof OWNER_SECTIONS)[number];
</script>

<script lang="ts">
  // The owner page, in its panel over the page it was opened from: four sections in a
  // navigation on the left, with the usage meter always in view at its foot, and the
  // chosen section in the inset panel beside it, the close button at its top right. The
  // meter and the Usage section read the same figures, kept fresh while the page is open.
  import Icon from "$lib/components/Icon.svelte";
  import type { IconName } from "$lib/icons.js";
  import { sample } from "$sample";
  import IconButton from "$lib/components/IconButton.svelte";
  import { overlayClose } from "$lib/components/Overlay.svelte";
  import UsageMeter from "$lib/components/UsageMeter.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import { load, type Load } from "$lib/api.js";
  import { heldBack } from "$lib/hold-back.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import PageTitle from "$lib/components/PageTitle.svelte";
  import Prompt from "$lib/components/Prompt.svelte";
  import { theme } from "$lib/theme.svelte.js";
  import Swap from "$lib/components/Swap.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import { OwnerUsage } from "$lib/owner-usage.svelte.js";
  import type { MeAnswer } from "../../shared/api.ts";
  import NothingHere from "./NothingHere.svelte";
  import Invites from "./owner/Invites.svelte";
  import People from "./owner/People.svelte";
  import OwnerRooms from "./owner/Rooms.svelte";
  import Usage from "./owner/Usage.svelte";
  import { channelSwitch } from "../themes/persona4/wipe.svelte.js";
  import { fitToWarmCentre } from "../themes/persona4/fit-label.js";

  let { section }: { section: OwnerSection } = $props();

  const close = overlayClose();

  const sectionIcons: Record<OwnerSection, IconName> = {
    people: "users",
    invites: "link",
    rooms: "door-open",
    usage: "gauge",
  };

  // The section on screen. A move to another one keeps this one, the navigation's mark
  // included, until the next one has its list, then swaps all of it in one frame.
  // svelte-ignore state_referenced_locally
  let shown = $state(section);

  // Another section swapping in plays Persona 4's channel switch over the sheet.
  function showSection(key: OwnerSection) {
    if (key !== shown) channelSwitch("swap");
    shown = key;
  }

  // The instance refuses the owner page to anyone else, but a page reached inside the
  // app was never fetched, so it asks who this is before showing anything.
  let me = $state<Load<MeAnswer>>(
    sample ? { state: "loaded", data: { id: "", name: "", owner: true, devices: [], home: "/" } } : { state: "loading" },
  );
  if (!sample) load<MeAnswer>("/api/me", (value) => (me = value));
  const owner = $derived(me.state === "loaded" && me.data.owner);

  // Asked for only once the instance has said this is the owner.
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
  <div data-slot="owner" class="flex h-full py-2 pr-2">
    <aside data-slot="owner-nav" class="flex w-owner-nav shrink-0 flex-col px-2">
      <!-- As the room's bar: a row for tools, then the page's name under it at the headline
           step. No house: closing goes back to the page under it. Not a heading: each
           section's own name is the page's heading. Under Persona 4 the band of section
           names starts at the top, with no page name above it. -->
      <header class="persona4:hidden">
        <div class="h-header"></div>
        <p class="px-2 text-xl font-medium">{t().common.owner}</p>
      </header>
      <nav class="grid gap-0.5 pt-3" aria-label={t().owner.navLabel}>
        {#each OWNER_SECTIONS as key (key)}
          <a
            href="/owner/{key}"
            aria-current={key === shown ? "page" : undefined}
            class={[
              "flex h-row items-center gap-2.5 rounded-md px-2 font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-icon [&_svg]:stroke-[1.75]",
              key === shown ? "bg-raised text-fg" : "text-muted-foreground hover:bg-raised hover:text-fg",
            ]}
          >
            <Icon name={sectionIcons[key]} /><span data-slot="owner-nav-label" {@attach theme.persona4 ? fitToWarmCentre : undefined}>{t().owner.sections[key].label}</span>
          </a>
        {/each}
      </nav>
      {#if theme.persona4}
        <!-- Persona 4's help zone: one short line on what the section is, above the meter. -->
        <p data-slot="owner-help">{t().owner.sections[shown].help}</p>
      {/if}
      <a
        href="/owner/usage"
        data-slot="owner-meter-link"
        class="hover:bg-raised mt-auto mb-1 rounded-md p-2 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
    </aside>

    <main data-slot="owner-main" class="bg-stage min-w-0 flex-1 overflow-y-auto rounded-xl">
      <div data-slot="owner-close" class="sticky top-0 z-10 flex h-0 justify-end">
        {#if theme.persona4}
          <Prompt label={t().common.close} onclick={close} />
        {:else}
          <div class="pt-2.5 pr-2.5"><IconButton label={t().common.close} key="Esc" onclick={close}><Icon name="x" /></IconButton></div>
        {/if}
      </div>
      <div data-slot="owner-content" class="mx-auto max-w-owner px-10 pt-9 pb-16">
        <Swap key={section} value={section} onshow={showSection}>
          {#snippet children(key)}
            <!-- Under Persona 4, the sheet: the band's current name is its title, so the
                 heading stays for screen readers only, and the inspector stands beside it
                 on the bare ground (`data-ground`: a click there closes the page). -->
            <div data-slot="owner-sheet" data-ground class="grid gap-8">
              <div data-slot="owner-sheet-head" class="grid gap-1">
                <h1 class="persona4:sr-only text-xl font-medium">{t().owner.sections[key].label}</h1>
                <p class="text-muted-foreground">{t().owner.sections[key].description}</p>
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
