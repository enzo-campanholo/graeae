<script lang="ts">
  // A line that says what went wrong, or what a form still needs: soft text after a
  // circle-alert in foreground, so it differs from a hint (muted, no icon) by its shape and
  // not by red, which stays for removing. Where it must be heard as it appears it is mounted
  // all along with a `live` role, and holds nothing until there is something to say.
  import CircleAlert from "@lucide/svelte/icons/circle-alert";
  import type { ClassValue } from "svelte/elements";
  import type { Part } from "$lib/i18n/index.svelte.js";
  import BdiParts from "./BdiParts.svelte";
  import CodeParts from "./CodeParts.svelte";

  let {
    id,
    live,
    text,
    code = false,
    class: className,
  }: {
    id?: string;
    /** Read out as it appears: "alert" for a failure, "status" for a polite one. */
    live?: "alert" | "status";
    /** What it says; nothing while there is nothing wrong. */
    text: string | readonly Part[] | null | undefined | false;
    /** The pieces set apart in it are literal (a secret's name, a file), not names people typed. */
    code?: boolean;
    class?: ClassValue | false;
  } = $props();
</script>

<p {id} role={live} class={["text-soft flex gap-2 text-xs text-pretty", className]}>
  {#if text}
    <!-- As tall as the first line, so the icon sits on it however many lines the text takes. -->
    <span class="flex h-lh shrink-0 items-center"><CircleAlert class="text-fg size-icon-xs" aria-hidden="true" /></span>
    {#if typeof text === "string"}<span class="min-w-0">{text}</span>{:else}<span class="min-w-0">{#if code}<CodeParts parts={text} />{:else}<BdiParts parts={text} />{/if}</span>{/if}
  {/if}
</p>
