<script lang="ts">
  // The bar's header: a row of tools, then the room's name under it as the page's heading,
  // at the headline step, as "Rooms", "You" and an owner section's are. The tools: the
  // toggle that folds the bar into the rail at the far left, where the rail keeps it, and
  // the home icon (back to the list of rooms, for a member with more than one room); on the
  // right your avatar, a menu with the way to "You", beside the gear (the owner page, for
  // the owner). A long name wraps, balanced, rather than being cut (a name is at most 40
  // characters), and a word too long for the line breaks inside it. Under Persona 4 it rides
  // a one-line ribbon instead and ends in an ellipsis, the whole name in its title.
  import Icon from "$lib/components/Icon.svelte";
  import { heldBack } from "../../hold-back.js";
  import { t } from "../../i18n/index.svelte.js";
  import { theme } from "../../theme.svelte.js";
  import IconButton from "../IconButton.svelte";
  import Stamp from "../Stamp.svelte";
  import { channelNumber } from "../../../themes/persona4/channel.js";
  import YouMenu from "../YouMenu.svelte";

  let {
    name,
    me,
    meId,
    home = false,
    gear = false,
    channel,
    oncollapse,
  }: {
    /** The room's name, or null while it is still loading. */
    name: string | null;
    /** Your own display name, or null while it is still loading. */
    me: string | null;
    /** Your member id, for your avatar's party accent under Persona 4. */
    meId?: string;
    home?: boolean;
    gear?: boolean;
    /** The room's 1-based place in your list of rooms, for Persona 4's channel stamp. */
    channel?: number | null;
    oncollapse: () => void;
  } = $props();
</script>

<header data-slot="bar-header">
  <div class="flex h-header items-center gap-1">
    <IconButton label={t().room.bar.hide} key="[" onStage onclick={oncollapse}><Icon name="panel-left-close" /></IconButton>
    {#if home}
      <IconButton label={t().common.rooms} onStage href="/"><Icon name="house" /></IconButton>
    {/if}
    <span class="flex-1"></span>
    <!-- They open over the room, which carries on under them: its shares, watching and sound. -->
    {#if gear}
      <IconButton label={t().common.ownerPage} onStage href="/owner"><Icon name="settings" /></IconButton>
    {/if}
    <!-- Under Persona 4 the menu opens out over the stage, level with the avatar: opened
         downward, it covered the party's "Not here" heading (§7, round-1 gate). -->
    <YouMenu name={me} id={meId} owner={gear} side={theme.persona4 ? "right" : "bottom"} align={theme.persona4 ? "start" : "end"} offset={theme.persona4 ? 22 : 6} />
  </div>
  {#if name === null}
    <!-- The heading's own line height, so the people do not move when the name arrives. -->
    <div class="flex h-[var(--headline-lh)] items-center px-2">
      <span class="bg-raised h-5 w-36 rounded-sm" aria-hidden="true" {@attach heldBack}></span>
    </div>
  {:else}
    <!-- Under Persona 4 the name rides a location ribbon, one line, with the room's channel
         stamped at its top right (decoration: the stamp is hidden from assistive technology). -->
    <div data-slot="room-ribbon">
      <h1 class="px-2 text-xl font-medium wrap-break-word" title={theme.persona4 ? name : undefined}>{name}</h1>
      {#if channel}<Stamp text={`CH-${channelNumber(channel)}`} />{/if}
    </div>
  {/if}
</header>
