// graeae, Persona 4 theme: prototype behaviour.
// Query parameters pick a state for review:
//   view=room|owner|you|confirm|icons   which surface is open (room is always underneath)
//   menu=avatar                          the avatar menu open
//   stage=empty                          the empty stage (SMPTE standby with choice cards)
//   stage=empty&feeds=0                  the empty stage with no shares at all ("No signal yet.")
//   reconnecting=1  budget=1             stage alerts and the reconnecting share
//   wipe=start|mid|end                   freeze the CRT channel-switch wipe at 30%, 50% or 70%
//   lang=pt                              Brazilian Portuguese strings (label fit)
//   motion=0                             no entrance animations (for stills)
const q = new URLSearchParams(location.search);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- strings (Persona 4 copy overrides marked P4) ----------
const pt = {
  party: "Equipe", /* P4 */ notHere: "Ausentes", you: "você", reconnecting: "reconectando",
  onAir: "No ar" /* P4 */, webcam: "Webcam", screen: "Tela", stop: "Parar", and: "e", watching: "assistindo",
  shareScreen: "Transmitir tela" /* P4 */, muted: "sem som", noSignal: "Sem sinal ainda." /* P4 */,
  pickHint: "Escolha uma transmissão para assistir, ou assista a tudo.", everything: "Assistir a tudo",
  people: "Pessoas", invites: "Convites", rooms: "Salas", usage: "Uso",
  // the band's help zone (one short line per section) and the sheets' instructions are different strings
  peopleNav: "Todo mundo que você deixou entrar, e o que cada um alcança.",
  invitesNav: "Deixe alguém novo entrar no graeae.",
  roomsNav: "As salas onde todo mundo se encontra.",
  usageNav: "O que os membros assistiram neste mês, em relação ao seu orçamento de uso.",
  invitesDesc: "Convide alguém pelo nome e veja os convites que ninguém usou ainda.",
  roomsDesc: "Renomeie uma sala ou crie uma nova. O endereço de uma sala nunca muda.",
  pickPerson: "Escolha alguém para mudar as salas, ver os dispositivos, deixar entrar de novo ou remover.",
  ownerSub: "O dono, com acesso a todas as salas", hereTag: "aqui", devices: "Dispositivos", hereNow: "Aqui agora",
  forget: "Esquecer", removeFrom: "Remover do graeae", close: "Fechar", back: "Voltar", youTitle: "Você",
  tabName: "Nome", appearance: "Aparência", language: "Idioma", displayName: "Nome de exibição",
  displayNameDesc: "O nome que todo mundo vê nas suas salas.", save: "Salvar",
  devicesDesc: "Os navegadores que o graeae lembra como seus.", thisDevice: "Este dispositivo",
  addDevice: "Adicionar dispositivo", dark: "Escuro", light: "Claro", system: "Seguir sistema",
  matchBrowser: "Seguir navegador", owner: "Dono", cancel: "Cancelar", remove: "Remover",
  removeTitle: "Remover Cal do graeae?",
  removeP1: "Cal está em Movie night agora. Em cerca de 2 segundos, todas as páginas dessa pessoa vão dizer “Nada por aqui”.",
  removeP2: "Perde acesso a Movie night e Racing. Os 2 dispositivos dessa pessoa são esquecidos. Voltar exige um novo convite.",
  removeP3: "A transmissão de tela termina para todo mundo que está assistindo.",
  hide: "Ocultar a barra", ownerPage: "Página do dono", watch: "Assistir", webcams: "Assistir a todas as webcams",
  nothing: "Não assistir a nada", hidePreview: "Ocultar prévia",
  notUsedYet: "Ainda não usado", copyLink: "Copiar link", noOneHere: "Ninguém aqui", thisMonth: "Este mês",
  usedSoFar: "Usado até agora", projected: "Previsto até o fim do mês", usageBudget: "Orçamento de uso",
  included: "Incluído pela Cloudflare", costSoFar: "Custo até agora", nextReset: "Próxima renovação",
  newInvite: "Novo convite", nameH: "Nome", namePh: "O nome que todo mundo vai ver", createCopy: "Criar e copiar link",
  roomName: "Nome da sala", rename: "Renomear", address: "Endereço", access: "Acesso", usageSettings: "Configurações de uso",
  gbMonth: "GB por mês", addsNote: "Isso pode somar até US$ 5,00 por mês na sua fatura da Cloudflare.", resetDay: "Dia de renovação",
  resetDate: "1 de janeiro", dayOfMonth: "Dia do mês", resetHint: "Use a mesma data da sua fatura da Cloudflare. Um mês sem esse dia renova no último dia.",
  // plurals, relative times, numbers and currency (Intl in the app; literal here)
  ownerTag: "dono", dev0: "Nenhum dispositivo", dev1: "1 dispositivo", dev2: "2 dispositivos", dev3: "3 dispositivos",
  days3: "há 3 dias", weeks2: "há 2 semanas", months2: "há 2 meses", left6: "faltam 6 dias", left2: "faltam 2 dias",
  gb1000: "1.000 GB", cost0: "US$ 0,00", chromeWin: "Chrome no Windows", firefoxLinux: "Firefox no Linux",
  sharesOnAir: "3 transmissões no ar" /* P4 */, threeShares: "3 transmissões", noShares: "Ninguém está transmitindo ainda.",
  volume: "Volume", hearOnly: "Ouvir só esta", quality: "Qualidade", focus: "Focar", fullscreen: "Tela cheia", stopWatching: "Parar de assistir",
  now: "Agora", legendUsed: "Usado", legendProj: "Previsto",
  nameHelp: "Digite um novo nome e salve.", devicesHelp: "Esqueça um navegador que você não usa mais, ou adicione outro.",
  appearanceHelp: "Escolha como o graeae aparece neste navegador.", languageHelp: "Escolha o idioma que o graeae usa aqui.",
};
const en = {
  peopleNav: "Everyone you have let in, and what they can reach.",
  invitesNav: "Let someone new into graeae.",
  roomsNav: "The rooms everyone meets in.",
  usageNav: "What members have watched this month, against your usage budget.",
  noShares: "No one is sharing yet.",
  devicesHelp: "Forget a browser you no longer use, or add another.",
  appearanceHelp: "Pick how graeae looks in this browser.", languageHelp: "Pick the language graeae uses here.",
};
const lang = q.get("lang") === "pt" ? "pt" : "en";
const T = (k) => (lang === "pt" ? pt[k] : en[k]);
if (lang === "pt") {
  document.documentElement.lang = "pt-BR";
  for (const el of $$("[data-t]")) if (pt[el.dataset.t]) el.textContent = pt[el.dataset.t];
  for (const el of $$("[data-t-label]")) {
    const v = pt[el.dataset.tLabel];
    if (!v) continue;
    el.setAttribute("aria-label", v);
    if (el.dataset.tip) el.dataset.tip = v;
  }
}
for (const el of $$("[data-t]")) if (!en[el.dataset.t]) en[el.dataset.t] = el.textContent;
if (lang === "pt") for (const el of $$("[data-t-ph]")) el.placeholder = pt[el.dataset.tPh];

if (q.get("motion") === "0") document.documentElement.style.setProperty("--t-wipe", "0ms");

// ---------- CRT channel-switch wipe ----------
// The chevrons sweep over the whole screen. Entering (`entering`), the new screen is revealed behind them
// (its edge is the yellow field's own chevron) and the old one still shows ahead of them; the static is a
// feathered chevron band right behind the yellow field, so it only covers screen the sweep has already passed.
// wipe=start|mid|end freezes it at 30%, 50% or 70% of its 240ms for stills.
const wipe = $("#wipe");
const freezeAt = { start: 0.3, mid: 0.5, end: 0.7 }[q.get("wipe")];
function runWipe(ov, entering = false) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || q.get("motion") === "0") return;
  if (freezeAt !== undefined) {
    document.documentElement.style.setProperty("--wipe-at", `calc(var(--t-wipe) * -${freezeAt})`);
    wipe.classList.add("run", "freeze");
    if (ov) { ov.classList.add("wiping", "freeze"); ov.classList.toggle("entering", entering); }
    return;
  }
  wipe.classList.remove("run");
  if (ov) ov.classList.remove("wiping", "entering");
  void wipe.offsetWidth;
  wipe.classList.add("run");
  if (ov) { ov.classList.add("wiping"); ov.classList.toggle("entering", entering); }
  setTimeout(() => { wipe.classList.remove("run"); if (ov) ov.classList.remove("wiping", "entering"); }, 260);
}

// ---------- overlays ----------
let returnFocus = null;
function open(id, focusSel) {
  returnFocus = document.activeElement;
  const ov = $(id);
  ov.classList.add("open");
  if (q.get("motion") === "0") $$(".panel-in", ov).forEach((p) => (p.style.animation = "none"));
  if (ov.classList.contains("confirm")) document.body.classList.add("confirm-open");
  else runWipe(ov, true); // confirms take no wipe
  const f = focusSel && $(focusSel, ov);
  if (f) f.focus();
}
function close(ov) {
  ov.classList.remove("open");
  if (ov.classList.contains("confirm")) document.body.classList.remove("confirm-open");
  if (returnFocus && returnFocus.focus) returnFocus.focus();
}
for (const b of $$("[data-close]")) b.addEventListener("click", () => close(b.closest(".ov")));
for (const ov of $$(".ov")) ov.addEventListener("click", (e) => { if (e.target === ov) close(ov); });

// owner sections: the selected label grows inside its own fixed slot; the description
// stays in the band's lower zone, above the meter, and only its text changes
const nav = $("#owner-nav");
function showSection(sec) {
  const b = $(`.navlabel[data-sec="${sec}"]`, nav);
  for (const n of $$(".navlabel", nav)) n.removeAttribute("aria-current");
  b.setAttribute("aria-current", "page");
  $("#navdesc").textContent = T(sec + "Nav");
  $("#sheet-title .out").textContent = $(".out", b).textContent;
  for (const s of $$("#ov-owner .sec")) s.hidden = s.dataset.sec !== sec;
}
nav.addEventListener("click", (e) => {
  const b = e.target.closest(".navlabel");
  if (!b || b.getAttribute("aria-current") === "page") return;
  showSection(b.dataset.sec);
  runWipe($("#ov-owner"));
});
if (q.get("sec")) showSection(q.get("sec"));

$("#to-owner").addEventListener("click", (e) => { e.preventDefault(); open("#ov-owner", ".navlabel[aria-current]"); });
$("#remove-cal").addEventListener("click", () => open("#ov-confirm", "#opt-cancel"));
$("#opt-cancel").addEventListener("click", () => close($("#ov-confirm")));
$(".choicebar").addEventListener("keydown", (e) => {
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  (document.activeElement === $("#opt-cancel") ? $("#opt-remove") : $("#opt-cancel")).focus();
});

// ---------- avatar menu ----------
const menu = $("#menu");
const avatarBtn = $("#avatar-btn");
function placeMenu() {
  const r = avatarBtn.getBoundingClientRect();
  menu.style.top = `${r.bottom + 6}px`;
  menu.style.left = `${Math.max(8, r.right - 260)}px`;
}
function openMenu() {
  placeMenu();
  menu.classList.add("open");
  avatarBtn.setAttribute("aria-expanded", "true");
}
function closeMenu() {
  menu.classList.remove("open");
  avatarBtn.setAttribute("aria-expanded", "false");
}
avatarBtn.addEventListener("click", () => (menu.classList.contains("open") ? closeMenu() : openMenu()));
menu.addEventListener("mousemove", (e) => {
  const mi = e.target.closest(".mi");
  if (!mi) return;
  for (const m of $$(".mi", menu)) m.removeAttribute("data-highlighted");
  mi.setAttribute("data-highlighted", "");
});
menu.addEventListener("keydown", (e) => {
  const items = $$(".mi", menu);
  const i = items.findIndex((m) => m.hasAttribute("data-highlighted"));
  const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
  if (!d) return;
  e.preventDefault();
  for (const m of items) m.removeAttribute("data-highlighted");
  const n = items[(i + d + items.length) % items.length];
  n.setAttribute("data-highlighted", "");
  n.focus();
});
for (const mi of $$('.mi[role="menuitemradio"]', menu)) {
  mi.addEventListener("click", () => {
    for (const m of $$('.mi[role="menuitemradio"]', menu)) m.setAttribute("aria-checked", String(m === mi));
  });
}
$('.mi[role="menuitem"]', menu).addEventListener("click", () => { closeMenu(); open("#ov-you"); });
document.addEventListener("click", (e) => {
  if (menu.classList.contains("open") && !menu.contains(e.target) && !avatarBtn.contains(e.target)) closeMenu();
});

// ---------- keyboard ----------
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (menu.classList.contains("open")) { closeMenu(); avatarBtn.focus(); return; }
  const top = $$(".ov.open").pop();
  if (top) close(top);
});

// You: one location cue. The orange tab, the ink row and the help line all follow the section
// that holds focus (or the tab last clicked); nothing else marks a section as current.
const youHelp = $("#you-help");
function currentSection(id) {
  for (const t of $$("#ov-you .tab")) {
    if (t.getAttribute("href") === `#${id}`) t.setAttribute("aria-current", "true");
    else t.removeAttribute("aria-current");
  }
  youHelp.textContent = T(id.slice(2) + "Help");
}
$("#ov-you .cfg").addEventListener("focusin", (e) => { const row = e.target.closest(".crow"); if (row) currentSection(row.id); });
for (const t of $$("#ov-you .tab")) t.addEventListener("click", () => currentSection(t.getAttribute("href").slice(1)));

// segmented controls and checkboxes behave
for (const seg of $$(".seg")) {
  seg.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    for (const x of $$("button", seg)) x.setAttribute("aria-checked", String(x === b));
  });
}
for (const c of $$(".check")) c.addEventListener("click", () => c.setAttribute("aria-checked", String(c.getAttribute("aria-checked") !== "true")));
for (const c of $$(".chip, .sg")) c.addEventListener("click", () => c.setAttribute("aria-pressed", String(c.getAttribute("aria-pressed") !== "true")));

// ---------- tooltips: ink chip, yellow key ----------
const tip = $("#tip");
function showTip(el) {
  if (!el.dataset.tip) return;
  tip.textContent = el.dataset.tip;
  if (el.dataset.key) {
    const k = document.createElement("span");
    k.className = "kbd";
    k.textContent = el.dataset.key;
    tip.append(k);
  }
  tip.classList.add("open");
  const r = el.getBoundingClientRect();
  const t = tip.getBoundingClientRect();
  let x = r.left + r.width / 2 - t.width / 2;
  let y = r.bottom + 8;
  if (el.dataset.tipSide === "right") {
    // the watch chips sit between the room ribbon and the first row, and Broadcast screen sits under the own
    // share's watchers line: their tips open out onto the stage, level with the trigger, clear of the bar's
    // candy edge, never over the ribbon, the "YOU" tag or who is watching
    x = el.closest(".bar").getBoundingClientRect().right + 24;
    y = r.top + r.height / 2 - t.height / 2;
  } else if (y + t.height > innerHeight - 8) y = r.top - t.height - 8;
  x = Math.min(Math.max(8, x), innerWidth - t.width - 8);
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
}
const hideTip = () => tip.classList.remove("open");
for (const el of $$("[data-tip]")) {
  el.addEventListener("mouseenter", () => showTip(el));
  el.addEventListener("mouseleave", hideTip);
  el.addEventListener("focus", () => { if (el.matches(":focus-visible")) showTip(el); });
  el.addEventListener("blur", hideTip);
}

// ---------- stage states ----------
if (q.get("stage") === "empty") {
  $("#tiles").hidden = true;
  $("#standby").hidden = false;
  for (const s of $$(".row .sg")) s.setAttribute("aria-pressed", "false");
  $("#row-cal").classList.remove("followed");
  // "No signal yet." is reserved for a room with no shares at all (feeds=0)
  if (q.get("feeds") === "0") {
    $("#standby-h").textContent = lang === "pt" ? pt.noSignal : "No signal yet.";
    $("#standby .standby-copy p").textContent = T("noShares");
    $("#standby .choices").hidden = true;
    for (const s of $$(".row .shares")) s.remove();
    $(".own").remove();
  }
}
if (q.get("reconnecting") === "1") {
  const a = document.createElement("div");
  a.className = "alert recon";
  a.setAttribute("role", "status");
  a.innerHTML = `<i class="spin"></i><span>${lang === "pt" ? "Reconectando…" : "Reconnecting…"}</span>`;
  $("#alerts").append(a);
  $(".recon-tag").hidden = false;
  $("#eli-share").classList.add("recon");
}
if (q.get("budget") === "1") {
  const a = document.createElement("div");
  a.className = "alert";
  a.innerHTML = `<span class="stampin">OFF AIR</span><span>${lang === "pt" ? "O orçamento de uso deste mês acabou." : "This month's usage budget is used up."}</span><a href="?view=owner">${lang === "pt" ? "Aumentar em Uso" : "Raise it in Usage"}</a>`;
  $("#alerts").append(a);
}

// ---------- icon sheet ----------
if (q.get("view") === "icons") {
  const grid = $("#igrid");
  for (const sym of $$("svg symbol")) {
    const cell = document.createElement("div");
    cell.className = "icell";
    const st = ["base", "skill", "hover", "watch", "danger", "off"]
      .map((s) => `<span class="st ${s}"><svg class="i l"><use href="#${sym.id}"/></svg></span>`).join("");
    cell.innerHTML = `<svg class="i xl"><use href="#${sym.id}"/></svg><div class="states">${st}</div><div class="states"><span class="st base"><svg class="i s"><use href="#${sym.id}"/></svg></span><span class="st base"><svg class="i"><use href="#${sym.id}"/></svg></span></div><code>${sym.id}</code>`;
    grid.append(cell);
  }
  $("#iconsheet").classList.add("open");
  document.body.classList.add("icons-open"); // the sheet scrolls with the page, so a full-page capture holds every row
}

// ---------- initial view ----------
const view = q.get("view");
if (view === "owner") open("#ov-owner");
if (view === "you") open("#ov-you"); // a page: nothing is focused until the user moves
if (view === "confirm") { $("#ov-owner").classList.add("open"); open("#ov-confirm", "#opt-cancel"); }
if (q.get("menu") === "avatar") openMenu();
