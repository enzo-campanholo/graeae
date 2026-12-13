<script lang="ts">
	// A field: raised, inside a 1px edge (a shadow; under forced colours, which drop shadows, a border).
	// Invalid, the edge and a 2px outline outside it turn stop red.
	import { cn, type WithElementRef } from "$lib/utils.js";
	import type { HTMLInputAttributes, HTMLInputTypeAttribute } from "svelte/elements";

	type InputType = Exclude<HTMLInputTypeAttribute, "file">;

	type Props = WithElementRef<
		Omit<HTMLInputAttributes, "type"> &
			({ type: "file"; files?: FileList | null } | { type?: InputType; files?: undefined })
	>;

	let {
		ref = $bindable(null),
		value = $bindable(),
		type,
		files = $bindable(),
		class: className,
		"data-slot": dataSlot = "input",
		...restProps
	}: Props = $props();
</script>

{#if type === "file"}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(
			"bg-input text-fg h-control w-full min-w-0 rounded-md px-2.5 text-sm transition-colors duration-150 inset-ring inset-ring-edge placeholder:text-muted-foreground hover:bg-raised-2 focus-visible:bg-raised-2 focus-visible:outline-offset-0 aria-invalid:outline-2 aria-invalid:outline-solid aria-invalid:outline-destructive aria-invalid:inset-ring-destructive forced-colors:border disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-40 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
			className
		)}
		type="file"
		bind:files
		bind:value
		{...restProps}
	/>
{:else}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(
			"bg-input text-fg h-control w-full min-w-0 rounded-md px-2.5 text-sm transition-colors duration-150 inset-ring inset-ring-edge placeholder:text-muted-foreground hover:bg-raised-2 focus-visible:bg-raised-2 focus-visible:outline-offset-0 aria-invalid:outline-2 aria-invalid:outline-solid aria-invalid:outline-destructive aria-invalid:inset-ring-destructive forced-colors:border disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-40 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
			className
		)}
		{type}
		bind:value
		{...restProps}
	/>
{/if}
