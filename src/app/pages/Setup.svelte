<script lang="ts">
  // `/setup`: the page that makes this browser the owner's device. `/setup#<secret>` sends
  // the setup secret at once; the part after the `#` never leaves the browser in an
  // address, and the page takes it out of the address bar and history first. With none, and
  // no owner yet, it asks for one, and for the owner's display name, which may be left empty:
  // every address of a fresh instance leads here. Once there is an owner, anything but the
  // right secret is "nothing here".
  //
  // The browser is the owner's from the instance's answer on. Then the media values are
  // checked, and any that is missing or that Cloudflare refuses is named, with where to fix it.
  import { MEDIA_SECRETS, REFUSED_MARK, type MediaCheckAnswer, type MediaPart, type MediaSecret, type SetupAnswer } from "../../shared/api.ts";
  import CodeParts from "$lib/components/CodeParts.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import Mark from "$lib/components/Mark.svelte";
  import PageTitle from "$lib/components/PageTitle.svelte";
  import Problem from "$lib/components/Problem.svelte";
  import { Announcer } from "$lib/announce.svelte.js";
  import { ask } from "$lib/api.js";
  import { focusHeading } from "$lib/focus-heading.js";
  import { focusInvalid } from "$lib/focus.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { navigate } from "../router/router.svelte.ts";
  import NothingHere from "./NothingHere.svelte";

  /** Each part's page in the owner's dashboard, by Cloudflare's own name for it, which no language translates. */
  const DASHBOARD: Record<MediaPart, { page: string; href: string }> = {
    "media server": { page: "Serverless SFU", href: "https://dash.cloudflare.com/?to=/:account/realtime/sfu" },
    relay: { page: "TURN", href: "https://dash.cloudflare.com/?to=/:account/realtime/turn" },
  };

  const NAME_MAX = 40;

  type State =
    | { state: "working" }
    | { state: "refused" }
    | { state: "asking" }
    | { state: "media"; to: string; found: MediaCheckAnswer };

  // The instance answers this address with a refusal once it has an owner.
  const owned = document.documentElement.hasAttribute(REFUSED_MARK);

  let current = $state<State>({ state: "working" });
  // While it works there is nothing to see: the move goes on into the room.
  holdUntil(() => current.state !== "working");

  // The form, on an instance with no owner.
  let secret = $state("");
  let name = $state("");
  let sending = $state(false);
  let problem = $state<"empty" | "wrong" | "unusable" | "unreached" | null>(null);
  let field = $state<HTMLInputElement | null>(null);
  const wanting = $derived(problem === "empty" ? t().setup.secretEmpty : problem === "wrong" ? t().setup.secretWrong : null);
  const failed = $derived(problem === "unusable" ? t().setup.secretUnusable("SETUP_SECRET", ".secrets") : problem === "unreached" ? t().invite.unreached : null);
  const said = new Announcer();

  // The media values, once the browser is the owner's.
  let checking = $state(false);
  let checked = $state<"again" | "unreached" | null>(null);

  fromAddress();

  /** Sends the secret in the address, if there is one. Typed after the page has opened, it loads no page, so it is read then too. */
  function fromAddress() {
    const given = readSecret();
    history.replaceState(history.state, "", window.location.pathname);
    if (given !== "") void setUp(given);
    else if (current.state === "working") current = { state: owned ? "refused" : "asking" };
  }

  function readSecret(): string {
    try {
      return decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return "";
    }
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (sending) return;
    problem = secret.trim() === "" ? "empty" : null;
    if (problem === null) await setUp(secret, name.trim());
    else await pointOut();
  }

  /** The focus to the field, when it is what the page is waiting on. */
  async function pointOut() {
    if (wanting !== null) await focusInvalid(field, (text) => said.say(text), wanting);
  }

  async function setUp(offered: string, named = "") {
    if (sending) return;
    sending = true;
    problem = null;
    const reply = await ask<SetupAnswer>("/api/setup", { secret: offered, name: named });
    if (reply.state === "refused" || (reply.state === "unreached" && owned)) current = { state: "refused" };
    else if (reply.state === "unreached") problem = "unreached";
    else if ("problem" in reply.data) problem = reply.data.problem;
    else await goOn(reply.data);
    sending = false;
    if (problem !== null && current.state === "working") current = { state: "asking" };
    await pointOut();
  }

  /** How long setup waits for the first check: Cloudflare may take 10 seconds not to answer it. "Check again" waits it out. */
  const CHECK_MS = 3_000;

  /** Into the room, unless the media values need the owner first. A check with no answer, or a slow one, holds nobody up. */
  async function goOn({ to, missing }: { to: string; missing: MediaSecret[] }) {
    const reply = await Promise.race([
      ask<MediaCheckAnswer>("/api/owner/media-check", {}),
      new Promise<null>((resolve) => setTimeout(resolve, CHECK_MS, null)),
    ]);
    const found = reply?.state === "answered" ? reply.data : { missing, refused: [] };
    if (isWell(found)) return navigate(to, { replace: true });
    current = { state: "media", to, found };
    // The form's button, which had the focus, went with it.
    await focusHeading(document, { ifLost: true });
  }

  async function checkAgain() {
    if (checking || current.state !== "media") return;
    checking = true;
    checked = null;
    const reply = await ask<MediaCheckAnswer>("/api/owner/media-check", {});
    checking = false;
    if (reply.state !== "answered") checked = "unreached";
    else if (isWell(reply.data)) navigate(current.to, { replace: true });
    else {
      current.found = reply.data;
      checked = "again";
    }
  }

  function isWell({ missing, refused }: MediaCheckAnswer): boolean {
    return missing.length === 0 && refused.length === 0;
  }

  /** Each part with something wrong: the names to look at, and whether they are missing or refused. */
  function wrongIn({ missing, refused }: MediaCheckAnswer): { part: MediaPart; names: readonly MediaSecret[]; isRefused: boolean }[] {
    return (Object.keys(MEDIA_SECRETS) as MediaPart[]).flatMap((part) => {
      const pair = MEDIA_SECRETS[part];
      const unset = pair.filter((name) => missing.includes(name));
      if (unset.length > 0) return { part, names: unset, isRefused: false };
      return refused.includes(part) ? { part, names: pair, isRefused: true } : [];
    });
  }
</script>

<svelte:window onhashchange={fromAddress} />

{#if current.state === "media"}
  <PageTitle title={t().common.pageTitle(t().setup.mediaTitle)} />
{:else if current.state === "asking"}
  <PageTitle title={t().common.pageTitle(t().setup.title)} />
{:else if current.state === "working"}
  <PageTitle title="graeae" />
{/if}

{#if current.state === "refused"}
  <NothingHere />
{:else if current.state === "asking"}
  <main class="grid min-h-dvh place-items-center p-6">
    <p class="sr-only" role="status">{said.text}</p>
    <div class="grid w-full max-w-72 min-w-0 justify-items-center gap-6">
      <Mark size="lg" />
      <div class="grid justify-items-center gap-1.5 text-center">
        <h1 class="text-base font-medium text-balance">{t().setup.heading}</h1>
        <p id="setup-body" class="text-muted-foreground text-balance">{t().setup.body}</p>
      </div>
      <form class="grid w-full gap-4" onsubmit={submit} aria-label={t().setup.heading} novalidate>
        <div class="grid gap-1.5">
          <label class="grid gap-1.5">
            <span class="text-muted-foreground text-xs">{t().setup.secret}</span>
            <!-- A password's field, so the secret never shows and a password manager can keep it for this address. -->
            <Input
              bind:ref={field}
              bind:value={secret}
              type="password"
              autocomplete="current-password"
              spellcheck={false}
              aria-invalid={wanting !== null || undefined}
              aria-describedby={wanting !== null ? "setup-wanting" : "setup-body"}
              oninput={() => (problem = null)}
            />
          </label>
          {#if wanting !== null}<Problem id="setup-wanting" text={wanting} />{/if}
        </div>
        <div class="grid gap-1.5">
          <label class="grid gap-1.5">
            <span class="text-muted-foreground text-xs">{t().you.displayName.title}</span>
            <Input bind:value={name} maxlength={NAME_MAX} autocomplete="nickname" spellcheck={false} aria-describedby="setup-name-hint" />
          </label>
          <p id="setup-name-hint" class="text-dim text-xs text-pretty">{t().setup.nameHint}</p>
        </div>
        <div class="grid gap-2">
          <Button type="submit" size="lg" aria-disabled={sending ? "true" : undefined}>{t().setup.submit}</Button>
          <Problem live="alert" class="empty:sr-only" text={failed} code />
        </div>
      </form>
    </div>
  </main>
{:else if current.state === "media"}
  {const { to, found } = $derived(current)}
  <main class="grid min-h-dvh place-items-center p-6">
    <div class="grid w-full max-w-[420px] min-w-0 justify-items-center gap-6">
      <Mark size="lg" />
      <h1 class="text-base font-medium text-center text-balance">{t().setup.mediaHeading}</h1>
      <ul class="grid w-full gap-2">
        {#each wrongIn(found) as { part, names, isRefused } (part)}
          <li class="bg-raised grid gap-2 rounded-xl p-4 forced-colors:border">
            <h2 class="font-medium">{t().setup.parts[part]}</h2>
            <ul class="text-fg grid gap-1 font-mono text-xs" translate="no" aria-label={t().setup.secretsLabel}>
              {#each names as name (name)}
                <li><code class="select-all">{name}</code></li>
              {/each}
            </ul>
            <p class="text-soft text-pretty">
              {isRefused ? t().setup.refused[part] : t().setup.unset(names.length)}
              {#if isRefused && part === "media server"}{t().setup.takesAMinute}{/if}
            </p>
            <a
              class="text-fg w-fit rounded-sm text-xs font-medium underline underline-offset-4"
              href={DASHBOARD[part].href}
              target="_blank"
              rel="noreferrer">{t().setup.openPage(DASHBOARD[part].page)}</a
            >
          </li>
        {/each}
      </ul>
      <p class="text-muted-foreground text-pretty">
        <CodeParts parts={t().setup.whereToFix(".secrets")} />
      </p>
      <div class="grid w-full gap-2">
        <div class="flex flex-wrap justify-center gap-2">
          <Button class="min-w-40" aria-disabled={checking ? "true" : undefined} onclick={checkAgain}>{t().setup.checkAgain}</Button>
          <!-- A link, as it goes somewhere; it leaves no way back to setup, which only refuses
               once its secret is spent. -->
          <Button
            variant="secondary"
            class="min-w-40"
            href={to}
            onclick={(event: MouseEvent) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              navigate(to, { replace: true });
            }}
          >
            {to === "/" ? t().setup.goToRooms : t().setup.goToRoom}
          </Button>
        </div>
        <Problem
          live="alert"
          class="justify-center empty:sr-only"
          text={checked === "again" ? t().setup.stillWrong : checked === "unreached" && t().invite.unreached}
        />
      </div>
    </div>
  </main>
{:else}
  <main class="grid min-h-dvh place-items-center p-6">
    <Loading />
  </main>
{/if}
