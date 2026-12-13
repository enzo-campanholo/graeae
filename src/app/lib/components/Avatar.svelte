<script lang="ts">
  // A member's initial in a grey circle. The shares carry the colour, so the only colour
  // an avatar ever shows is the eye: the lit dot on the member you follow.
  import { language } from "$lib/i18n/index.svelte.js";
  import { cn } from "$lib/utils.js";

  let {
    name,
    large = false,
    followed = false,
    away = false,
    reconnecting = false,
    sharing = false,
    ring = "var(--ground)",
    class: className,
  }: {
    name: string;
    /** The rail's and the owner page's size, rather than a row's. */
    large?: boolean;
    followed?: boolean;
    away?: boolean;
    /** Present, but not heard for about 10 seconds: the avatar fades in and out while they reconnect. */
    reconnecting?: boolean;
    /** Ringed, and brighter, while the member has a live share, for the rail. */
    sharing?: boolean;
    /** The colour behind the avatar, which the eye dot is cut out of. */
    ring?: string;
    class?: string;
  } = $props();

  const initial = $derived(
    ([...new Intl.Segmenter(language.locale).segment(name.trim())][0]?.segment ?? "?").toLocaleUpperCase(language.locale),
  );
</script>

<span
  class={cn("avatar", large && "large", away && "away", reconnecting && "reconnecting", sharing && "sharing", className)}
  style:--cutout={ring}
  aria-hidden="true"
>
  {initial}
  {#if followed}<i class="eye"></i>{/if}
</span>

<style>
  .avatar {
    position: relative;
    flex: none;
    display: grid;
    place-items: center;
    width: var(--avatar);
    height: var(--avatar);
    border-radius: 50%;
    background: var(--raised-2);
    color: var(--soft);
    font-size: var(--avatar-text);
    font-weight: 600;
    line-height: 1;
  }
  .large {
    width: var(--avatar-lg);
    height: var(--avatar-lg);
    font-size: var(--avatar-lg-text);
  }
  /* A live share: a 1.5px ring in foreground, held 2px off the circle by what is behind the
     avatar, as the eye is cut out of it. The initial brightens with it. */
  .sharing {
    color: var(--fg);
    box-shadow:
      0 0 0 2px var(--cutout),
      0 0 0 3.5px var(--fg);
  }
  .away {
    background: transparent;
    box-shadow: inset 0 0 0 1px var(--raised-2);
    color: var(--dim);
  }
  /* Present but not heard: still a filled circle, breathing slowly instead of gone. */
  .reconnecting {
    animation: reconnecting 1.6s ease-in-out infinite alternate;
  }
  @keyframes reconnecting {
    to {
      opacity: 0.4;
    }
  }
  .eye {
    --eye-from: 0;
    --eye-fade: 1;
    position: absolute;
    inset-inline-end: -2px;
    bottom: -2px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--eye);
    box-shadow: 0 0 0 2px var(--cutout);
    animation: light 220ms var(--ease-out);
  }
  .large .eye {
    width: 11px;
    height: 11px;
  }
  /* The eye lights from a point; under reduced motion it fades in where it is instead. The
     query changes only what the keyframe reads, never its name, so switching reduced motion
     while the eye is shown does not light it again. */
  @keyframes light {
    from {
      transform: scale(var(--eye-from));
      opacity: var(--eye-fade);
    }
  }
  /* A reconnecting avatar holds still under reduced motion, between the two. */
  @media (prefers-reduced-motion: reduce) {
    .eye {
      --eye-from: 1;
      --eye-fade: 0;
    }
    .reconnecting {
      animation: none;
      opacity: 0.55;
    }
  }
  /* Forced colours drop the fill and the shadows: the circle is drawn as a line (grey for
     someone not here), a live share as a second line outside it, and the eye keeps its fill
     in the system's highlight, cut out of the canvas. */
  @media (forced-colors: active) {
    .avatar {
      outline: 1px solid CanvasText;
      outline-offset: -1px;
    }
    .away {
      outline-color: GrayText;
    }
    .sharing {
      outline: 1.5px solid CanvasText;
      outline-offset: 2px;
      border: 1px solid CanvasText;
    }
    .eye {
      forced-color-adjust: none;
      background: Highlight;
      box-shadow: 0 0 0 2px Canvas;
    }
  }
</style>
