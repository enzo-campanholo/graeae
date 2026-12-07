<script lang="ts">
  // Persona 4's icons, marks and avatars, for `pnpm capture` to shoot
  // (scripts/capture/marks.capture.ts). Each view fills one screen:
  // - "icons": all 30 icons, large and at the app's sizes, then in every state a control
  //   gives them, each state on its own recipe (design Bible §4, §6, §7);
  // - "marks": the TV mark at its sizes and on both grounds, the loading slot as the app
  //   draws it (`role="status"`), its four frames side by side, and the tab icon;
  // - "avatars": the party badges in every state, the eight accents, and real rows.
  // Under Dark and Light the same sheet shows the Lucide icons and the grey ones' marks.
  // Only `pnpm dev` can load it: nothing in the app imports it.
  import Avatar from "$lib/components/Avatar.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import Mark from "$lib/components/Mark.svelte";
  import PersonRow from "$lib/components/room/PersonRow.svelte";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { ICON_NAMES } from "$lib/icons.js";
  import { PARTY, partyAccent, type PartyAccent } from "$lib/party.js";

  let { view }: { view: "icons" | "marks" | "avatars" } = $props();

  const STATES = [
    { key: "base", label: "base" },
    { key: "skill", label: "skill tile" },
    { key: "hover", label: "hover" },
    { key: "pressed", label: "pressed" },
    { key: "watching", label: "watching" },
    { key: "reconnecting", label: "reconnecting" },
    { key: "reconnecting-b", label: "reconnecting · blink phase" },
    { key: "warning", label: "warning" },
    { key: "destructive", label: "destructive" },
    { key: "disabled", label: "disabled" },
  ] as const;

  // One member per accent: the first `member-n` id that lands on it.
  const NAMES = ["Ana", "Bia", "Caio", "Duda", "Edu", "Fê", "Gabi", "Hugo"];
  const party: { id: string; name: string; accent: PartyAccent }[] = PARTY.map((accent, i) => {
    let n = 0;
    while (partyAccent(`member-${n}`) !== accent) n++;
    return { id: `member-${n}`, name: NAMES[i]!, accent };
  });
  const [ana, bia, caio, duda, edu, fe] = party as [typeof party[0], typeof party[0], typeof party[0], typeof party[0], typeof party[0], typeof party[0]];

  const FRAMES = [
    { at: "0ms", what: "static" },
    { at: "120ms", what: "static" },
    { at: "240ms", what: "static" },
    { at: "360ms", what: "red flash" },
  ];
</script>

<Tooltip.Provider>
<div class="sheet" data-view={view}>
  {#if view === "icons"}
    <header>
      <h1>Icons <small>30 · 24px grid · currentColor</small></h1>
      <ol class="legend">
        {#each STATES as state (state.key)}
          <li><span class="chip" data-state={state.key} data-signal={state.key === "reconnecting" ? "reconnecting" : undefined}><Icon name="monitor" /></span>{state.label}</li>
        {/each}
      </ol>
    </header>
    <div class="icons">
      {#each ICON_NAMES as name (name)}
        <article>
          <div class="head">
            <Icon {name} class="big" />
            <Icon {name} size={20} />
            <Icon {name} size={16} />
            <span class="name">{name}</span>
          </div>
          <div class="chips">
            {#each STATES as state (state.key)}
              <span class="chip" data-state={state.key} data-signal={state.key === "reconnecting" ? "reconnecting" : undefined}><Icon {name} /></span>
            {/each}
          </div>
        </article>
      {/each}
    </div>
  {:else if view === "marks"}
    <div class="marks">
      <section class="panel">
        <h2>TV mark</h2>
        <div class="grounds">
          <div class="ground field">
            <span class="caption">field · sm md lg</span>
            <div class="line"><Mark size="sm" /><Mark /><Mark size="lg" /></div>
            <div class="wordmark"><Mark />graeae</div>
          </div>
          <div class="ground ink" data-slot="stage">
            <span class="caption">ink · sm md lg</span>
            <div class="line"><Mark size="sm" /><Mark /><Mark size="lg" /></div>
            <div class="wordmark"><Mark />graeae</div>
          </div>
        </div>
        <h2>Tab icon</h2>
        <div class="favicons">
          <div class="tabs">
            <span class="tab light"><img src="/src/app/themes/persona4/favicon.svg" alt="" width="16" height="16" />graeae</span>
            <span class="tab dark"><img src="/src/app/themes/persona4/favicon.svg" alt="" width="16" height="16" />graeae</span>
            <span class="tab light off"><img src="/src/app/favicon.svg" alt="" width="16" height="16" />graeae <em>outside Persona 4</em></span>
          </div>
          <div class="line">
            {#each [16, 32, 48, 96] as px (px)}
              <figure><img src="/src/app/themes/persona4/favicon.svg" alt="" width={px} height={px} /><figcaption>{px}</figcaption></figure>
            {/each}
          </div>
        </div>
      </section>
      <section class="panel">
        <h2>Loading <small>hold-back 300ms · role="status"</small></h2>
        <div class="grounds">
          <div class="ground field slot"><span class="caption">page slot</span><Loading /></div>
          <div class="ground ink slot" data-slot="stage"><span class="caption">on the stage</span><Mark loading /><span class="note"><Mark size="sm" loading /> Reconnecting…</span></div>
        </div>
        <h2>Loading, frame by frame <small>4 × 120ms, looping</small></h2>
        <div class="strip">
          {#each FRAMES as frame, i (i)}
            <figure data-frame={i}><Mark size="lg" loading class="huge" /><figcaption>{frame.at} · {frame.what}</figcaption></figure>
          {/each}
          <figure data-frame="still"><Mark size="lg" class="huge" /><figcaption>reduced motion · still</figcaption></figure>
        </div>
      </section>
    </div>
  {:else}
    <div class="avatars">
      <section class="panel">
        <h2>Party badges</h2>
        <table>
          <thead>
            <tr><th></th><th>row · field</th><th>rail · field</th><th>row · ink</th><th>rail · ink</th></tr>
          </thead>
          <tbody>
            {#each [
              { label: "present", props: {} },
              { label: "followed", props: { followed: true } },
              { label: "watching: followed, live", props: { followed: true, sharing: true } },
              { label: "live share", props: { sharing: true } },
              { label: "reconnecting", props: { reconnecting: true } },
              { label: "absent", props: { away: true } },
            ] as row (row.label)}
              <tr>
                <th>{row.label}</th>
                {#each ["field", "ink"] as ground (ground)}
                  {#each [false, true] as large (large)}
                    <td class="ground {ground}" data-slot={ground === "ink" ? "stage" : undefined}>
                      {#each [ana, caio, edu] as member (member.id)}<Avatar name={member.name} id={member.id} {large} {...row.props} />{/each}
                    </td>
                  {/each}
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
        <h2>Eight accents <small>palette[fnv1a32(member id) % 8]</small></h2>
        <div class="palette">
          {#each party as member (member.id)}
            <figure><Avatar name={member.name} id={member.id} large /><figcaption>{member.accent}<br /><code>{member.id}</code></figcaption></figure>
          {/each}
        </div>
        <h2>Close up <small>rail size ×2</small></h2>
        <div class="close">
          {#each [
            { label: "present", props: {} },
            { label: "followed", props: { followed: true } },
            { label: "watching", props: { followed: true, sharing: true } },
            { label: "live share", props: { sharing: true } },
            { label: "reconnecting", props: { reconnecting: true } },
            { label: "absent", props: { away: true } },
          ] as state (state.label)}
            <figure><Avatar name={bia.name} id={bia.id} large {...state.props} /><figcaption>{state.label}</figcaption></figure>
          {/each}
          <figure class="ground ink" data-slot="stage"><Avatar name={caio.name} id={caio.id} large followed sharing /><figcaption>on ink</figcaption></figure>
        </div>
      </section>
      <section class="panel bar">
        <h2>In a row</h2>
        <div class="rows">
          <PersonRow id={bia.id} name={bia.name} screen={{ watched: false }} />
          <PersonRow id={caio.id} name={caio.name} followed screen={{ watched: true }} webcam={{ watched: true }} />
          <PersonRow id={duda.id} name={duda.name} reconnecting webcam={{ watched: true, reconnecting: true }} />
          <PersonRow id={ana.id} name={ana.name} you />
          <PersonRow id={edu.id} name={edu.name} away />
          <PersonRow id={fe.id} name={fe.name} away />
        </div>
      </section>
    </div>
  {/if}
</div>
</Tooltip.Provider>

<style>
  .sheet {
    --ink: var(--p4-ink, #161616);
    --card: var(--p4-pale, var(--raised));
    min-height: 100dvh;
    padding: 20px 24px;
    background: var(--p4-field, var(--ground));
    color: var(--fg);
    font-family: var(--sans);
  }
  h1 {
    margin: 0;
    font: 900 34px/1 var(--display);
  }
  h2 {
    margin: 0 0 10px;
    font: 800 19px/1.1 var(--p4-cond, var(--sans));
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  small {
    margin-left: 10px;
    color: var(--soft);
    font: 600 12px/1 var(--mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    margin-bottom: 14px;
  }
  .legend {
    display: flex;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
    font: 600 12px/1 var(--mono);
    text-transform: uppercase;
  }
  .legend li {
    display: grid;
    justify-items: center;
    gap: 4px;
  }

  /* The icon grid: six cards a row, five rows, one screen at both sizes. */
  .icons {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 10px;
  }
  article {
    display: grid;
    gap: 8px;
    padding: 9px 10px 10px;
    background: var(--card);
    box-shadow: inset 0 0 0 2px var(--ink);
  }
  .head {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .head :global(.big) {
    width: 36px;
    height: 36px;
  }
  /* A long name breaks at its hyphen rather than running into the 16px sample. */
  .name {
    flex: 1 1 0;
    min-width: 0;
    font: 600 12px/1.15 var(--mono);
    text-align: right;
  }
  /* Chips grow with the screen, so the grid fills 1080p as it fills a laptop. */
  .sheet {
    --chip: clamp(30px, 2.1vw, 40px);
  }
  .chips {
    display: grid;
    grid-template-columns: repeat(5, var(--chip));
    justify-content: space-between;
    row-gap: calc(var(--chip) / 6);
  }
  .chip {
    display: grid;
    place-items: center;
    width: var(--chip);
    height: calc(var(--chip) - 2px);
  }
  .chip :global(svg) {
    width: calc(var(--chip) * 0.6);
    height: calc(var(--chip) * 0.6);
  }
  .legend .chip {
    width: 30px;
    height: 28px;
  }
  .legend .chip :global(svg) {
    width: 18px;
    height: 18px;
  }
  .close {
    display: flex;
    align-items: start;
    gap: 34px;
    padding: 8px 0 0 14px;
  }
  .close :global([data-slot="avatar"]),
  .close :global(.avatar) {
    zoom: 2;
  }
  /* The follow rings and pips reach past the badge (zoomed ×2), so the caption clears them. */
  .close figure {
    gap: 18px;
  }
  .close .ground {
    margin-left: auto;
    padding: 16px 22px 10px;
  }
  /* Each state on its own recipe (§4, §7): a skill tile (R41), the ghost's white plate
     under the pointer (ink-edged, lifted on an ink offset), the selection pair pressed, a
     watched share's cell, a share in trouble (a red-tint cell with a 2px red keyline; its
     glyph blinks red and ink, both phases shown), the level plate's amber and red as
     rounded tiles with a white inner keyline, olive. */
  .chip[data-state="base"] {
    color: var(--ink);
  }
  .chip[data-state="skill"] {
    border-radius: 6px;
    background: var(--p4-tile, #f26200);
    box-shadow:
      0 0 0 2px var(--ink),
      inset 0 0 0 2px #fff,
      inset 0 -4px 0 2px rgb(120 30 0 / 0.25);
    color: #fff;
  }
  .chip[data-state="hover"] {
    position: relative;
    isolation: isolate;
    color: var(--ink);
    filter: drop-shadow(2px 2px 0 var(--ink));
  }
  .chip[data-state="hover"]::before,
  .chip[data-state="hover"]::after {
    content: "";
    position: absolute;
    z-index: -1;
    clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
  }
  .chip[data-state="hover"]::before {
    inset: 0;
    background: var(--ink);
  }
  .chip[data-state="hover"]::after {
    inset: 2px 2.5px;
    background: #fff;
  }
  .chip[data-state="pressed"] {
    background: var(--ink);
    clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
    color: var(--p4-yellow, #fdf01c);
  }
  .chip[data-state="watching"] {
    background: var(--ink);
    box-shadow: inset 0 0 0 1.5px var(--p4-cyan, #31dcfd);
    color: var(--p4-cyan, #31dcfd);
  }
  .chip[data-state^="reconnecting"] {
    background: #ffe0da;
    box-shadow: inset 0 0 0 2px var(--p4-red, #d40100);
  }
  .chip[data-state="reconnecting-b"] {
    color: var(--ink);
  }
  .chip[data-state="warning"] {
    border-radius: 3px;
    background: var(--p4-amber, #f7a200);
    box-shadow:
      0 0 0 1.5px var(--ink),
      inset 0 0 0 1.5px rgb(255 255 255 / 0.75);
    color: var(--ink);
  }
  .chip[data-state="destructive"] {
    border-radius: 3px;
    background: var(--p4-red, #d40100);
    box-shadow:
      0 0 0 1.5px var(--ink),
      inset 0 0 0 1.5px #fff;
    color: #fff;
  }
  .chip[data-state="disabled"] {
    background: var(--p4-off-face, transparent);
    box-shadow: inset 0 0 0 1.5px var(--p4-off, #7a6a10);
    color: var(--p4-off, #7a6a10);
  }

  /* Marks and avatars: panels side by side. */
  .marks,
  .avatars {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    align-items: start;
  }
  .avatars {
    grid-template-columns: minmax(0, 1fr) 340px;
  }
  .panel {
    display: grid;
    gap: 6px;
    padding: 16px 18px 18px;
    background: var(--card);
    box-shadow: inset 0 0 0 2px var(--ink);
  }
  .panel h2:not(:first-child) {
    margin-top: 10px;
  }
  .grounds {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .ground {
    display: grid;
    gap: 12px;
    padding: 12px 14px;
    background: var(--ground);
    color: var(--fg);
  }
  .ground.field {
    box-shadow: inset 0 0 0 1.5px var(--ink);
  }
  .caption {
    color: var(--muted-text);
    font: 600 12px/1 var(--mono);
    text-transform: uppercase;
  }
  .line {
    display: flex;
    align-items: center;
    gap: 18px;
  }
  .wordmark {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 800;
  }
  .slot {
    min-height: 120px;
    align-content: start;
    justify-items: center;
  }
  .slot .caption {
    justify-self: start;
  }
  .note {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
  }
  .favicons {
    display: grid;
    gap: 12px;
  }
  .tabs {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .tab {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border-radius: 8px 8px 0 0;
    font: 500 13px/1 system-ui, sans-serif;
  }
  .tab.light {
    background: #fff;
    color: #1f1f1f;
  }
  .tab.dark {
    background: #35363a;
    color: #e8eaed;
  }
  .tab em {
    color: #5f6368;
    font-style: normal;
  }
  figure {
    display: grid;
    justify-items: center;
    gap: 6px;
    margin: 0;
  }
  figcaption {
    font: 600 12px/1.3 var(--mono);
    text-align: center;
    text-transform: uppercase;
  }
  .strip {
    display: flex;
    justify-content: space-between;
    gap: 8px;
  }
  .strip :global(.huge) {
    width: clamp(88px, 7.4vw, 142px);
    height: clamp(88px, 7.4vw, 142px);
  }
  /* The strip holds each frame still: frame n shown, the others hidden. */
  .strip :global([data-slot="mark"] .frame) {
    animation: none;
    opacity: 0;
  }
  .strip [data-frame="0"] :global(.frame[style*="--frame: 0"]),
  .strip [data-frame="1"] :global(.frame[style*="--frame: 1"]),
  .strip [data-frame="2"] :global(.frame[style*="--frame: 2"]),
  .strip [data-frame="3"] :global(.frame[style*="--frame: 3"]) {
    opacity: 1;
  }

  /* Avatars. */
  table {
    border-collapse: separate;
    border-spacing: 6px;
    margin: -6px;
  }
  th {
    color: var(--soft);
    font: 600 12px/1 var(--mono);
    text-align: left;
    text-transform: uppercase;
    white-space: nowrap;
  }
  td.ground {
    display: table-cell;
    padding: 9px 14px;
  }
  td :global([data-slot="avatar"]),
  td :global(.avatar) {
    display: inline-grid;
    margin-right: 14px;
    vertical-align: middle;
  }
  .palette {
    display: flex;
    justify-content: space-between;
    gap: 6px;
  }
  .palette code {
    font: 500 11px/1 var(--mono);
    text-transform: none;
  }
  .bar .rows {
    display: grid;
    gap: 4px;
    width: 300px;
    padding: 8px;
    background: var(--ground);
    box-shadow: inset 0 0 0 1.5px var(--ink);
  }
</style>
