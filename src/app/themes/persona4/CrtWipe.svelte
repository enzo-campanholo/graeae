<script lang="ts">
  // The CRT channel-switch wipe's one layer (./wipe.svelte.ts; drawn by ./overlays.css).
  // It goes as its sweep ends. A still that pauses the sweep keeps it on screen; anything
  // else that stops the sweep from ending (a tab in the background) leaves it at most a
  // second, past the right edge where it shows nothing.
  import { wipe } from "./wipe.svelte.js";

  function onanimationend(event: AnimationEvent, id: number) {
    if (event.animationName === "p4-chev-sweep") wipe.end(id);
  }

  $effect(() => {
    const current = wipe.current;
    if (!current) return;
    const timer = setTimeout(() => {
      const paused = document.querySelector("[data-slot=crt-wipe] .p4-chev")?.getAnimations().some((a) => a.playState === "paused");
      if (!paused) wipe.end(current.id);
    }, 1000);
    return () => clearTimeout(timer);
  });
</script>

{#if wipe.current}
  {#key wipe.current.id}
    {@const id = wipe.current.id}
    <div data-slot="crt-wipe" data-kind={wipe.current.kind} aria-hidden="true">
      <div class="p4-chev" onanimationend={(event) => onanimationend(event, id)}>
        <b class="p4-static"><i class="s8"></i><i class="s7"></i><i class="s6"></i><i class="s5"></i><i class="s4"></i><i class="s3"></i><i class="s2"></i><i class="s1"></i></b>
        <i class="c-yellow"></i><i class="c-olive"></i><i class="c-maroon"></i><i class="c-cream"></i><i class="c-amber"></i>
      </div>
    </div>
  {/key}
{/if}
