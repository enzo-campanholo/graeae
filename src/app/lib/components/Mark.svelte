<script lang="ts" module>
  // Persona 4's TV mark: three frames of static for the loading screen, then a red flash
  // (design Bible §7). Each frame is rows of streaks, as the Midnight Channel's static;
  // they are drawn once, from a fixed seed, so every load looks the same.
  const SCREEN = { x: 5, y: 11, width: 17.5, height: 14 };
  const ROWS = 7;
  const SHADES = ["#d9e6e6", "#8fb3b5", "#5b8a8f", "#ffffff", "#3d6c73"];

  function staticFrame(seed: number) {
    let state = seed;
    const next = () => (state = (Math.imul(state, 1103515245) + 12345) >>> 0) / 2 ** 32;
    const rowHeight = SCREEN.height / ROWS;
    const streaks: { x: number; y: number; width: number; height: number; fill: string }[] = [];
    for (let row = 0; row < ROWS; row++) {
      let x = SCREEN.x - next() * 3;
      while (x < SCREEN.x + SCREEN.width) {
        const width = 1.2 + next() * 6;
        if (next() > 0.3)
          streaks.push({ x, y: SCREEN.y + row * rowHeight, width, height: rowHeight * (0.55 + next() * 0.45), fill: SHADES[Math.floor(next() * SHADES.length)]! });
        x += width + next() * 2.5;
      }
    }
    return streaks;
  }

  const FRAMES = [staticFrame(7), staticFrame(19), staticFrame(43)];
</script>

<script lang="ts">
  // The three sisters' mark: three grey dots, the middle one lit with the eye. As the
  // small loader the lit dot is passed along from sister to sister.
  //
  // Under Persona 4 it is a TV set instead: an ink set with a yellow screen and colour
  // bars; as the loader its screen cycles static, then flashes red. Its styles are in
  // src/app/themes/persona4/marks.css, keyed off `data-slot="mark"`.
  import { theme } from "$lib/theme.svelte.js";
  import { cn } from "$lib/utils.js";

  let {
    size = "md",
    loading = false,
    class: className,
  }: { size?: "sm" | "md" | "lg"; loading?: boolean; class?: string } = $props();

  const uid = $props.id();
  const screen = `p4-screen-${uid}`;
</script>

{#if theme.persona4}
  <svg
    data-slot="mark"
    data-size={size}
    data-loading={loading || undefined}
    class={className}
    viewBox="0 0 32 32"
    aria-hidden="true"
  >
    <defs>
      <clipPath id={screen}><rect {...SCREEN} rx="2.4" /></clipPath>
    </defs>
    <g class="halo">
      <path d="M14 8.5L9.5 2.8M18 8.5L22.5 2.8" class="antennae" />
      <rect x="2.5" y="8.5" width="27" height="19" rx="4.8" />
      <path d="M6 26h4.5v3.5H6zM21.5 26H26v3.5h-4.5z" />
    </g>
    <g class="set">
      <path d="M14 8.5L9.5 2.8M18 8.5L22.5 2.8" class="antennae" />
      <circle cx="9.5" cy="2.8" r="1.7" />
      <circle cx="22.5" cy="2.8" r="1.7" />
      <rect x="2.5" y="8.5" width="27" height="19" rx="4.8" />
      <path d="M6 26h4.5v3.5H6zM21.5 26H26v3.5h-4.5z" />
    </g>
    <g clip-path="url(#{screen})">
      <rect {...SCREEN} class="screen" />
      <rect x="13.6" y="11" width="2.9" height="14" class="bar-cyan" />
      <rect x="16.5" y="11" width="2.9" height="14" class="bar-green" />
      <rect x="19.4" y="11" width="3.1" height="14" class="bar-magenta" />
      {#if loading}
        {#each FRAMES as streaks, i (i)}
          <g class="frame" style:--frame={i}>
            <rect {...SCREEN} class="noise" />
            {#each streaks as streak, j (j)}<rect {...streak} />{/each}
          </g>
        {/each}
        <g class="frame flash" style:--frame={3}>
          <rect {...SCREEN} />
        </g>
      {/if}
    </g>
    <circle cx="26" cy="14" r="1.6" class="knob" />
    <circle cx="26" cy="19" r="1.6" class="knob-2" />
    <path d="M24.5 22.4h3v1.1h-3zM24.5 24.2h3v1.1h-3z" class="grille" />
  </svg>
{:else}
  <span class={cn("mark", size, loading && "loading", className)} aria-hidden="true">
    <i></i><i></i><i></i>
  </span>
{/if}

<style>
  .mark {
    display: inline-flex;
    align-items: center;
    flex: none;
    --dot: 7px;
    gap: 5px;
  }
  .sm {
    --dot: 5px;
    gap: 3px;
  }
  .lg {
    --dot: 14px;
    gap: 11px;
  }
  i {
    width: var(--dot);
    height: var(--dot);
    border-radius: 50%;
    background: var(--mark-dot);
  }
  i:nth-child(2) {
    background: var(--eye);
  }
  .loading i {
    animation: pass 1.2s var(--ease-out) infinite;
  }
  .loading i:nth-child(1) {
    animation-delay: -0.8s;
  }
  .loading i:nth-child(2) {
    animation-delay: -0.4s;
  }
  .loading i:nth-child(3) {
    animation-delay: 0s;
  }
  /* Each dot holds the eye for a third of the loop, then hands it on. */
  @keyframes pass {
    0%,
    100% {
      background: var(--mark-dot);
    }
    8%,
    30% {
      background: var(--eye);
    }
    42% {
      background: var(--mark-dot);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .loading i {
      animation: none;
    }
  }
</style>
