<script lang="ts">
  // A member's initial in a grey circle. The shares carry the colour, so the only colour
  // an avatar ever shows is the eye: the lit dot on the member you follow.
  //
  // Under Persona 4 it is a party badge instead (design Bible §2.5): a white disc ringed in
  // the member's party accent, chosen from their id ($lib/party.ts). Its styles are in
  // src/app/themes/persona4/avatars.css, keyed off `data-slot="avatar"`.
  import { language } from "$lib/i18n/index.svelte.js";
  import { partyAccent } from "$lib/party.js";
  import { theme } from "$lib/theme.svelte.js";
  import { cn } from "$lib/utils.js";

  let {
    name,
    id,
    large = false,
    followed = false,
    away = false,
    reconnecting = false,
    sharing = false,
    ring = "var(--ground)",
    class: className,
  }: {
    name: string;
    /** The member's id, which picks their party accent under Persona 4. Without one (the sample room) the name does. */
    id?: string;
    /** The rail's and the owner page's size, rather than a row's. */
    large?: boolean;
    followed?: boolean;
    away?: boolean;
    /** Present, but not heard for about 10 seconds: the avatar fades in and out while they reconnect. */
    reconnecting?: boolean;
    /** Brighter while the member has a live share, for the rail. */
    sharing?: boolean;
    /** The colour behind the avatar, which the eye dot is cut out of. */
    ring?: string;
    class?: string;
  } = $props();

  const initial = $derived(
    ([...new Intl.Segmenter(language.locale).segment(name.trim())][0]?.segment ?? "?").toLocaleUpperCase(language.locale),
  );
</script>

{#if theme.persona4}
  <!-- Followed adds the yellow ring and the cyan pip; reconnecting adds a broken red ring
       outside the badge (`.p4-signal`), keeping the accent; away is the static grey; sharing
       (the rail) carries an "on air" dot. -->
  <span
    data-slot="avatar"
    data-party={partyAccent(id ?? name)}
    data-size={large ? "lg" : undefined}
    data-followed={followed || undefined}
    data-away={away || undefined}
    data-reconnecting={reconnecting || undefined}
    data-sharing={sharing || undefined}
    class={className}
    aria-hidden="true"
  >
    {initial}
    {#if reconnecting}<i class="p4-signal"></i>{/if}
  </span>
{:else}
  <span
    class={cn("avatar", large && "large", away && "away", reconnecting && "reconnecting", sharing && "sharing", className)}
    style:--cutout={ring}
    aria-hidden="true"
  >
    {initial}
    {#if followed}<i class="eye"></i>{/if}
  </span>
{/if}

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
  .sharing {
    color: var(--fg);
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
    position: absolute;
    right: -2px;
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
  @keyframes light {
    from {
      transform: scale(0);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .eye {
      animation: none;
    }
    .reconnecting {
      animation: none;
      opacity: 0.55;
    }
  }
</style>
