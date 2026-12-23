<script lang="ts">
  // Your own avatar as a menu: your name, the way to "You", and the appearance, the one
  // "You" setting worth having in reach without leaving the page. It sits in the bar's
  // header, at the rail's foot and on the list of rooms, the same for the owner and a
  // member; the owner's gear stays beside it, so the owner page is still one click.
  import Check from "@lucide/svelte/icons/check";
  import UserRound from "@lucide/svelte/icons/user-round";
  import { DropdownMenu } from "bits-ui";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { theme, THEME_VALUES, type Theme } from "$lib/theme.svelte.js";
  import Avatar from "./Avatar.svelte";

  let {
    name,
    owner = false,
    side = "bottom",
    large = false,
    open = $bindable(false),
  }: {
    /** Your display name, or null while it is still loading: then a plain person icon. */
    name: string | null;
    owner?: boolean;
    /** Where the menu and the tooltip open: under the header, or beside the rail. */
    side?: "bottom" | "right";
    /** The rail's size. */
    large?: boolean;
    open?: boolean;
  } = $props();

  const itemClass =
    "text-soft data-highlighted:bg-raised-2 data-highlighted:text-fg flex min-h-control-sm pointer-coarse:min-h-control-lg cursor-default items-center gap-2.5 rounded-md px-2 py-1 text-sm outline-none select-none forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:outline-solid forced-colors:data-highlighted:-outline-offset-2 [&_svg]:size-icon-sm [&_svg]:shrink-0";
</script>

<DropdownMenu.Root bind:open>
  <Tooltip.Root>
    <Tooltip.Trigger>
      {#snippet child({ props })}
        <DropdownMenu.Trigger
          {...props}
          class={[
            "hover:bg-raised data-[state=open]:bg-raised grid place-items-center rounded-md transition-colors duration-150 focus-visible:outline-offset-0",
            large ? "size-control-lg" : "size-control-sm",
          ]}
          aria-label={t().common.you}
        >
          {#if name === null}<UserRound class="size-icon-sm" />{:else}<Avatar {name} {large} />{/if}
        </DropdownMenu.Trigger>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Content {side}>{t().common.you}</Tooltip.Content>
  </Tooltip.Root>
  <DropdownMenu.Portal>
    <!-- It grows in from 97% at its button (`arrive-pop`), and goes at once: the focus goes back
         to the button, or on to "You", at the press. On a window too short for it (a phone, its
         button under the stage) it scrolls. -->
    <DropdownMenu.Content
      {side}
      align="end"
      sideOffset={6}
      class="bg-raised text-fg shadow-lift data-[state=open]:arrive-pop z-50 grid max-h-(--bits-dropdown-menu-content-available-height) w-56 gap-0.5 overflow-y-auto overscroll-contain rounded-menu origin-(--bits-dropdown-menu-content-transform-origin) p-1 outline-none forced-colors:border"
    >
      <div class="flex items-center gap-2.5 p-2">
        {#if name !== null}<Avatar {name} ring="var(--raised)" />{/if}
        <span class="grid min-w-0">
          <span class="text-fg truncate text-sm font-medium" title={name ?? undefined}>{#if name !== null}<bdi>{name}</bdi>{:else}{t().common.you}{/if}</span>
          <span class="text-dim text-xs">{owner ? t().common.owner : t().common.member}</span>
        </span>
      </div>
      <DropdownMenu.Item class={itemClass}>
        {#snippet child({ props })}
          <a {...props} href="/you"><UserRound />{t().common.you}</a>
        {/snippet}
      </DropdownMenu.Item>
      <DropdownMenu.Separator class="bg-raised-2 m-1 h-px" />
      <DropdownMenu.RadioGroup value={theme.current} onValueChange={(value) => theme.set(value as Theme)}>
        <DropdownMenu.GroupHeading class="text-dim px-2 pt-1 pb-0.5 text-xs font-medium">{t().you.appearance.title}</DropdownMenu.GroupHeading>
        {#each THEME_VALUES as value (value)}
          <DropdownMenu.RadioItem {value} class={itemClass} closeOnSelect={false}>
            {#snippet children({ checked })}
              <span class="grid size-icon-sm place-items-center">{#if checked}<Check />{/if}</span>
              {t().you.appearance.options[value]}
            {/snippet}
          </DropdownMenu.RadioItem>
        {/each}
      </DropdownMenu.RadioGroup>
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>
