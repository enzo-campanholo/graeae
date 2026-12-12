<script lang="ts">
	// A tick: a raised box inside an edge, which fills with the foreground and shows a check when ticked.
	// The edge is a shadow, which forced colours drop, so there a 1.5px border draws the box.
	import { Checkbox as CheckboxPrimitive } from "bits-ui";
	import Check from "@lucide/svelte/icons/check";
	import { cn, type WithoutChildrenOrChild } from "$lib/utils.js";

	let {
		ref = $bindable(null),
		checked = $bindable(false),
		class: className,
		...restProps
	}: WithoutChildrenOrChild<CheckboxPrimitive.RootProps> = $props();
</script>

<CheckboxPrimitive.Root
	bind:ref
	bind:checked
	data-slot="checkbox"
	class={cn(
		"bg-raised-2 inset-ring-[1.5px] inset-ring-edge forced-colors:border-[1.5px] data-[state=checked]:bg-fg data-[state=checked]:text-ground data-[state=checked]:inset-ring-fg focus-visible:ring-ring focus-visible:ring-offset-stage grid size-[18px] shrink-0 place-items-center rounded-[4px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40",
		className
	)}
	{...restProps}
>
	{#snippet children({ checked })}
		{#if checked}<Check class="size-3.5 stroke-[2.5]" aria-hidden="true" />{/if}
	{/snippet}
</CheckboxPrimitive.Root>
