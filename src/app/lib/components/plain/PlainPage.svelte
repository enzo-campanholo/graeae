<script lang="ts">
  // The plain page, the list of rooms: one centred column on the ground, under a slim
  // header with the mark, the owner's gear and your avatar, a menu with the way to "You",
  // as at the top of a room's bar. The gear and "You" open over it.
  import Icon from "$lib/components/Icon.svelte";
  import type { Snippet } from "svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import IconButton from "../IconButton.svelte";
  import Mark from "../Mark.svelte";
  import YouMenu from "../YouMenu.svelte";
  import PageTitle from "../PageTitle.svelte";
  import Stamp from "../Stamp.svelte";
  import { theme } from "$lib/theme.svelte.js";
  import Backdrop from "./Backdrop.svelte";

  let {
    title,
    gear = false,
    me = null,
    meId,
    stamp,
    children,
  }: {
    /** The page's heading, also its tab title. */
    title: string;
    gear?: boolean;
    /** Your display name, for the avatar, or null while it is still loading. */
    me?: string | null;
    /** Your member id, which picks your avatar's party accent under Persona 4, as in a room. */
    meId?: string;
    /** Persona 4's stamp beside the title (TV, SYSTEM…), decoration only. */
    stamp?: string;
    children: Snippet;
  } = $props();
</script>

<PageTitle title={t().common.pageTitle(title)} />

<Backdrop ground="field" />
<div class="mx-auto grid w-full max-w-plain gap-10 px-6 pt-5 pb-24" data-slot="plain-page">
  <header class="flex h-control items-center justify-between">
    <a
      href="/"
      data-slot="plain-home"
      class="text-soft hover:text-fg -ml-2 flex h-control items-center gap-2.5 rounded-md px-2 font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Mark />graeae
    </a>
    <nav data-slot="plain-nav" class="flex items-center gap-1">
      {#if gear}
        <IconButton label={t().common.ownerPage} href="/owner"><Icon name="settings" /></IconButton>
      {/if}
      <YouMenu name={me} id={meId} owner={gear} />
    </nav>
  </header>
  <main class="grid gap-8">
    {#if theme.persona4}
      <!-- Persona 4's broadcast header: the outlined title with its stamp, over the ribbon's strip. -->
      <div data-slot="plain-heading">
        <h1 class="text-xl font-medium">{title}</h1>
        {#if stamp}<Stamp text={stamp} />{/if}
      </div>
    {:else}
      <h1 class="text-xl font-medium">{title}</h1>
    {/if}
    {@render children()}
  </main>
</div>
