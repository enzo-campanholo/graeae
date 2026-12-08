<script lang="ts">
  // Your own avatar as a menu: your name, the way to "You", and the appearance, the one
  // "You" setting worth having in reach without leaving the page. It sits in the bar's
  // header, at the rail's foot and on the list of rooms, the same for the owner and a
  // member; the owner's gear stays beside it, so the owner page is still one click.
  import Icon from "$lib/components/Icon.svelte";
  import { DropdownMenu } from "bits-ui";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { theme, THEME_VALUES, type Theme } from "$lib/theme.svelte.js";
  import Avatar from "./Avatar.svelte";

  let {
    name,
    id,
    owner = false,
    side = "bottom",
    large = false,
    align = "end",
    offset = 6,
  }: {
    /** Your display name, or null while it is still loading: then a plain person icon. */
    name: string | null;
    /** Your member id, for your avatar's party accent under Persona 4, where the page knows it. */
    id?: string;
    owner?: boolean;
    /** Where the menu and the tooltip open: under the header, or beside the rail. */
    side?: "bottom" | "right";
    /** The rail's size. */
    large?: boolean;
    /** Which end of the trigger the menu lines up with. */
    align?: "start" | "end";
    /** Its distance from the trigger, in pixels. */
    offset?: number;
  } = $props();

  const itemClass =
    "text-soft data-highlighted:bg-raised-2 data-highlighted:text-fg flex h-control-sm cursor-default items-center gap-2.5 rounded-md px-2 text-sm outline-none select-none [&_svg]:size-icon-sm [&_svg]:shrink-0";
</script>

<DropdownMenu.Root>
  <Tooltip.Root>
    <Tooltip.Trigger>
      {#snippet child({ props })}
        <DropdownMenu.Trigger
          {...props}
          class={[
            "hover:bg-raised data-[state=open]:bg-raised grid place-items-center rounded-md transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
            large ? "size-control-lg" : "size-control-sm",
          ]}
          aria-label={t().common.you}
        >
          {#if name === null}<Icon name="user-round" class="size-icon-sm" />{:else}<Avatar {name} {id} {large} />{/if}
        </DropdownMenu.Trigger>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Content {side}>{t().common.you}</Tooltip.Content>
  </Tooltip.Root>
  <DropdownMenu.Portal>
    <DropdownMenu.Content
      data-slot="avatar-menu"
      {side}
      {align}
      sideOffset={offset}
      class="bg-raised text-fg shadow-lift z-50 grid w-56 gap-0.5 rounded-xl p-1"
    >
      <div class="flex items-center gap-2.5 p-2">
        {#if name !== null}<Avatar {name} {id} ring="var(--raised)" />{/if}
        <span class="grid min-w-0">
          <span class="text-fg truncate text-sm font-medium">{name ?? t().common.you}</span>
          <span data-slot="avatar-menu-role" class="text-dim text-xs">{owner ? t().common.owner : t().common.member}</span>
        </span>
      </div>
      <DropdownMenu.Item class={itemClass}>
        {#snippet child({ props })}
          <a {...props} href="/you"><Icon name="user-round" />{t().common.you}</a>
        {/snippet}
      </DropdownMenu.Item>
      <DropdownMenu.Separator class="bg-raised-2 m-1 h-px" />
      <DropdownMenu.RadioGroup value={theme.current} onValueChange={(value) => theme.set(value as Theme)}>
        <DropdownMenu.GroupHeading class="text-dim px-2 pt-1 pb-0.5 text-xs font-medium">{t().you.appearance.title}</DropdownMenu.GroupHeading>
        {#each THEME_VALUES as value (value)}
          <DropdownMenu.RadioItem {value} class={itemClass} closeOnSelect={false}>
            {#snippet children({ checked })}
              <span data-slot="menu-check" class="grid size-icon-sm place-items-center">{#if checked}<Icon name="check" />{/if}</span>
              {t().you.appearance.options[value]}
            {/snippet}
          </DropdownMenu.RadioItem>
        {/each}
      </DropdownMenu.RadioGroup>
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>
