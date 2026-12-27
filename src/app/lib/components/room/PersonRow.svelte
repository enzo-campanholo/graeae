<script lang="ts" module>
  /** A live share of this member's, and whether you are watching it. */
  export interface RowShare {
    watched: boolean;
    /** The device sending it has not been heard for about 10 seconds. It is still live. */
    reconnecting?: boolean;
  }
</script>

<script lang="ts">
  // One member in the bar. A present member's name follows them (watches everything they
  // share, now and later) and is named so, "Follow Bia", as on the rail, less its "sharing",
  // which the icons beside it say; each icon watches or stops watching one live share. An icon
  // lights with the eye while you watch that share, from the click on: the picture may
  // take a moment to arrive. Watching never rests on the eye's hue alone: a watched glyph is
  // far lighter (dark) or darker (light) than a faint one, and sits on a raised-2 pill.
  // Your own row leads to the "You" page, and shows the icons of your shares sent from
  // another tab or device, to watch them here.
  // A share whose sending device has gone quiet gets a breathing dot in its icon's corner,
  // as a reconnecting avatar breathes; the icon itself stays whole.
  import Monitor from "@lucide/svelte/icons/monitor";
  import Video from "@lucide/svelte/icons/video";
  import { t, textOf } from "$lib/i18n/index.svelte.js";
  import type { ShareKind } from "$lib/share.js";
  import Avatar from "../Avatar.svelte";
  import ClippedTip from "../ClippedTip.svelte";
  import IconButton from "../IconButton.svelte";

  let {
    id,
    name,
    you = false,
    away = false,
    reconnecting = false,
    followed = false,
    stopped = false,
    screen = null,
    webcam = null,
    onfollow,
    ontoggle,
  }: {
    /** Names the row's share icons, `{id}-screen` and `{id}-webcam`, so the focus can come back to one. */
    id?: string;
    name: string;
    you?: boolean;
    /** Has access to the room but is not present: dimmed, and nothing to click. */
    away?: boolean;
    /** Present, but the room has not heard from them for about 10 seconds. */
    reconnecting?: boolean;
    followed?: boolean;
    /** Nobody can watch now (the usage budget is used up): the share icons are off. */
    stopped?: boolean;
    screen?: RowShare | null;
    webcam?: RowShare | null;
    onfollow?: () => void;
    ontoggle?: (kind: ShareKind) => void;
  } = $props();

  let row = $state<HTMLElement | null>(null);
</script>

{#if away}
  <div class="text-dim flex h-row items-center gap-2.5 px-2">
    <Avatar {name} away />
    <!-- Nothing here takes the focus, so a cut name is whole under the pointer alone. -->
    <span class="truncate" title={name}><bdi>{name}</bdi></span>
  </div>
{:else if you}
  <div bind:this={row} class="text-soft hover:bg-raised flex h-row items-center gap-0.5 rounded-md pe-0.5 transition-colors duration-150">
    <!-- Over the room, which carries on under it: its shares, watching and sound. -->
    <ClippedTip anchor={row}>
      {#snippet trigger(props, measure)}
        <a
          {...props}
          href="/you"
          class="hover:text-fg flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-md px-2 focus-visible:outline-offset-0"
        >
          <Avatar {name} />
          <span class="truncate font-medium" {@attach measure}><bdi>{name}</bdi></span>
          <span class="text-dim -ms-1 shrink-0">· {t().room.bar.youTag}</span>
        </a>
      {/snippet}
      {#snippet content()}<bdi>{name}</bdi>{/snippet}
    </ClippedTip>
    {#if screen}
      {@render shareIcon("screen", screen, true)}
    {/if}
    {#if webcam}
      {@render shareIcon("webcam", webcam, true)}
    {/if}
  </div>
{:else}
  <div
    bind:this={row}
    class={[
      // 2px between a member's share icons, so two watched pills read as two.
      "group flex h-row items-center gap-0.5 rounded-md pe-0.5 transition-colors duration-150",
      followed ? "bg-raised text-fg" : "text-soft hover:bg-raised hover:text-fg",
    ]}
  >
    <!-- A name cut short opens whole beside the row, on hover and on focus. -->
    <ClippedTip anchor={row}>
      {#snippet trigger(props, measure)}
        <button
          {...props}
          type="button"
          class="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-md px-2 text-start focus-visible:outline-offset-0"
          aria-label={textOf(t().room.bar.follow(name, { sharing: false, reconnecting }))}
          aria-pressed={followed}
          onclick={onfollow}
        >
          <Avatar {name} {followed} {reconnecting} ring={followed ? "var(--raised)" : "var(--ground)"} />
          <span class="truncate font-medium" {@attach measure}><bdi>{name}</bdi></span>
          {#if reconnecting}<span class="text-dim -ms-1 shrink-0">· {t().room.bar.reconnectingTag}</span>{/if}
        </button>
      {/snippet}
      {#snippet content()}<bdi>{name}</bdi>{/snippet}
    </ClippedTip>
    {#if screen}
      {@render shareIcon("screen", screen, false)}
    {/if}
    {#if webcam}
      {@render shareIcon("webcam", webcam, false)}
    {/if}
  </div>
{/if}

{#snippet shareIcon(kind: ShareKind, share: RowShare, own: boolean)}
  <IconButton
    label={t().room.watchToggle({ name, kind, own, watched: share.watched, reconnecting: !!share.reconnecting })}
    id={id && `${id}-${kind}`}
    size="icon-xs"
    side="right"
    pressed={share.watched}
    disabled={stopped}
    class={[
      "not-forced-colors:pointer-coarse:touch-pill",
      // Watched: the eye's ink on a raised-2 pill. The glyph is 3:1 or more in luminance from a
      // faint one (WCAG 1.4.1's lightness note), so watching shows in greyscale, and the pill
      // only adds to it: no edge. More contrast brings faint up to the words and closes that
      // gap, so there the pill takes back a 1px edge. Not watched: a faint ghost that hovers
      // to the raised-2 pill (the row under it raised by then) and stays faint, so a hovered
      // icon never looks watched. Forced colours drop the pill and the edge (a shadow), so
      // there a border draws it.
      share.watched
        ? "bg-raised-2 text-eye-ink hover:bg-raised-2-hover hover:text-eye-ink contrast-more:inset-ring contrast-more:inset-ring-edge forced-colors:border"
        : stopped
          ? "text-faint hover:bg-transparent hover:text-faint"
          : "text-faint hover:bg-raised-2 hover:text-faint",
      share.reconnecting && "share-reconnecting relative",
    ]
      .filter(Boolean)
      .join(" ")}
    onclick={(event) => {
      // A double-click is one click: its second would take the share straight off again.
      if (event.detail < 2) ontoggle?.(kind);
    }}
  >
    {#if kind === "screen"}<Monitor />{:else}<Video />{/if}
  </IconButton>
{/snippet}

<style>
  /*
   * The device sending this share has gone quiet: a soft dot in the icon's corner breathes as
   * a reconnecting avatar does. The glyph and its pill stay whole, as the control still works.
   */
  :global(.share-reconnecting)::after {
    content: "";
    position: absolute;
    top: 3px;
    inset-inline-end: 3px;
    width: 5px;
    height: 5px;
    border-radius: 9999px;
    background: var(--soft);
    animation: share-reconnecting 1.6s ease-in-out infinite alternate;
  }
  /* It breathes no lower than 65%, where it still holds 3:1 on every row and pill: the dot can
     be the only sign, when another of the member's devices keeps their name unmarked. */
  @keyframes share-reconnecting {
    to {
      opacity: 0.65;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    :global(.share-reconnecting)::after {
      animation: none;
    }
  }
  @media (forced-colors: active) {
    :global(.share-reconnecting)::after {
      background: CanvasText;
    }
  }
</style>
