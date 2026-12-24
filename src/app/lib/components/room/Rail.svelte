<script lang="ts" module>
  export interface RailPerson {
    id: string;
    name: string;
    followed: boolean;
    sharing: boolean;
    /** Present, but the room has not heard from them for about 10 seconds. */
    reconnecting: boolean;
  }
</script>

<script lang="ts">
  // The bar folded into a thin rail: the present members' initials, still one click to
  // follow someone, and the share buttons at the foot, under which your avatar keeps the
  // header's menu. A member with a live share has a ring around their initial, and says so
  // in its tooltip and name.
  import PanelLeftOpen from "@lucide/svelte/icons/panel-left-open";
  import type { Snippet } from "svelte";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { scrollEdges } from "$lib/scroll-edges.js";
  import { keyShortcuts } from "$lib/shortcuts.svelte.js";
  import { t, textOf } from "$lib/i18n/index.svelte.js";
  import Avatar from "../Avatar.svelte";
  import IconButton from "../IconButton.svelte";


  let {
    people,
    onexpand,
    onfollow,
    beside,
    news,
    buttons,
    foot,
  }: {
    /** Present members other than you. */
    people: readonly RailPerson[];
    onexpand: (event: MouseEvent) => void;
    onfollow?: (id: string) => void;
    /** What the share buttons ask, beside the foot, over the stage. */
    beside?: Snippet;
    /** What happened to a share: over the stage too, but above the buttons, as it stays there and their tooltips open beside them. */
    news?: Snippet;
    /** The share buttons. */
    buttons?: Snippet;
    foot?: Snippet;
  } = $props();
</script>

<aside class="relative flex w-rail shrink-0 flex-col items-center pb-1" aria-label={t().room.bar.peopleLabel}>
  <div class="grid h-header place-items-center">
    <IconButton id="bar-show" label={t().room.bar.show} key={keyShortcuts.on ? "[" : undefined} side="right" onclick={onexpand}><PanelLeftOpen /></IconButton>
  </div>
  <!-- As in the bar, the people scroll under a 16px fade at each edge with more beyond it, which the padding lets the last one clear.
       The list takes the rail's whole width, so a focused member's outline is not cut by its scroll. -->
  <ul class="scroll-fade flex min-h-0 flex-1 flex-col items-center self-stretch gap-1 overflow-y-auto overscroll-contain pt-3 pb-4" {@attach scrollEdges}>
    {#each people as person (person.id)}
      <li>
        <Tooltip.Root>
          <Tooltip.Trigger>
            {#snippet child({ props })}
              <button
                {...props}
                type="button"
                class={[
                  "grid size-control-lg place-items-center rounded-md transition-colors duration-150 focus-visible:outline-offset-0",
                  person.followed ? "bg-raised" : "hover:bg-raised",
                ]}
                aria-label={textOf(t().room.bar.follow(person.name, person))}
                aria-pressed={person.followed}
                onclick={() => onfollow?.(person.id)}
              >
                <Avatar
                  name={person.name}
                  large
                  followed={person.followed}
                  sharing={person.sharing}
                  reconnecting={person.reconnecting}
                  ring={person.followed ? "var(--raised)" : "var(--ground)"}
                />
              </button>
            {/snippet}
          </Tooltip.Trigger>
          <Tooltip.Content side="right">
            <!-- One block of words, so a long name and its tags wrap together in the tooltip. The spaces sit between the nodes, since Svelte trims one at the start of an element or block. -->
            <span class="min-w-0"><bdi>{person.name}</bdi> {#if person.sharing}<span class="text-muted-foreground">· {t().room.bar.sharingTag}</span>{/if} {#if person.reconnecting}<span class="text-muted-foreground">· {t().room.bar.reconnectingTag}</span>{/if}</span>
          </Tooltip.Content>
        </Tooltip.Root>
      </li>
    {/each}
  </ul>
  {@render floating("bottom-1", beside)}
  <div class="relative flex flex-col items-center self-stretch">
    {@render floating("bottom-[calc(100%+0.5rem)]", news)}
    {@render buttons?.()}
  </div>
  {@render foot?.()}
</aside>

<!-- As wide as the bar's inside, or less in a window under 380px. -->
{#snippet floating(at: string, what: Snippet | undefined)}
  <div class={["absolute inset-s-[calc(var(--rail)+0.5rem)] z-20 grid w-[calc(var(--bar)-1rem)] max-w-[calc(100vw-var(--rail)-1rem)] gap-2", at]}>{@render what?.()}</div>
{/snippet}
