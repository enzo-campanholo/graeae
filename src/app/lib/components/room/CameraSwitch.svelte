<script lang="ts">
  // The way to another camera, beside Stop on your own webcam's unit while there is more than
  // one: one press for the other of two, or for the other side of a phone, and a menu of their
  // names, the live one ticked, for more. Off while the switch is under way (`aria-disabled`,
  // so it keeps the focus).
  import Check from "@lucide/svelte/icons/check";
  import SwitchCamera from "@lucide/svelte/icons/switch-camera";
  import { DropdownMenu } from "bits-ui";
  import { Button } from "$lib/components/ui/button/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { CameraChoice, CameraWanted } from "$lib/media/index.js";
  import IconButton from "../IconButton.svelte";

  let {
    choice,
    off = false,
    onchoose,
  }: {
    choice: CameraChoice;
    off?: boolean;
    onchoose?: (wanted: CameraWanted) => void;
  } = $props();

  const words = $derived(t().room.ownShare.camera);
  const label = $derived(
    choice.by === "turn" ? words.turn(choice.to) : choice.by === "other" && choice.to.name ? words.switchTo(choice.to.name) : words.switch,
  );
</script>

{#if choice.by === "list"}
  <DropdownMenu.Root>
    <Tooltip.Root>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          <DropdownMenu.Trigger {...props} disabled={off}>
            {#snippet child({ props: { disabled, ...props } })}
              <Button {...props} variant="ghost" size="icon-xs" class="hover:bg-raised-2 aria-expanded:bg-raised-2" aria-label={label} aria-disabled={disabled ? "true" : undefined}>
                <SwitchCamera />
              </Button>
            {/snippet}
          </DropdownMenu.Trigger>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Content side="top">{label}</Tooltip.Content>
    </Tooltip.Root>
    <DropdownMenu.Portal>
      <!-- As the You Menu is, over the preview. -->
      <DropdownMenu.Content
        side="top"
        align="end"
        sideOffset={6}
        class="bg-raised text-fg shadow-lift data-[state=open]:arrive-pop z-50 max-h-(--bits-dropdown-menu-content-available-height) w-56 overflow-y-auto overscroll-contain rounded-menu origin-(--bits-dropdown-menu-content-transform-origin) p-1 outline-none forced-colors:border"
      >
        <DropdownMenu.RadioGroup value={choice.live ?? ""} onValueChange={(id) => onchoose?.({ id })} class="grid gap-0.5">
          <DropdownMenu.GroupHeading class="text-dim px-2 pt-1 pb-0.5 text-xs font-medium">{words.title}</DropdownMenu.GroupHeading>
          {#each choice.cameras as camera, i (camera.id)}
            <DropdownMenu.RadioItem
              value={camera.id}
              class="text-soft data-highlighted:bg-raised-2 data-highlighted:text-fg flex min-h-control-sm pointer-coarse:min-h-control-lg cursor-default items-center gap-2.5 rounded-md px-2 py-1 text-sm outline-none select-none forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:outline-solid forced-colors:data-highlighted:-outline-offset-2"
            >
              {#snippet children({ checked })}
                <span class="grid size-icon-sm shrink-0 place-items-center">{#if checked}<Check class="size-icon-sm" />{/if}</span>
                <bdi class="min-w-0 wrap-anywhere">{camera.name || words.numbered(i + 1)}</bdi>
              {/snippet}
            </DropdownMenu.RadioItem>
          {/each}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
{:else}
  <IconButton
    {label}
    size="icon-xs"
    side="top"
    disabled={off}
    class="hover:bg-raised-2"
    onclick={() => onchoose?.(choice.by === "turn" ? { facing: choice.to } : { id: choice.to.id })}
  >
    <SwitchCamera />
  </IconButton>
{/if}
