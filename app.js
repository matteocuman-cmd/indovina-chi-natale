// Indovina chi di Natale: web app per il pranzo.
// Il conduttore apre la partita su un telefono, tablet o TV; gli altri entrano con il codice
// e votano dal proprio telefono, che diventa la paletta. La connessione è diretta tra i
// dispositivi (PeerJS); nessun account e nessun server nostro.
{
const PFX = "indovinachi-natale-v1-";
const app = document.getElementById("app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LS = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { console.warn(e); return false; } }
};
const SHORT = ["Erano solo 4 lettere, riprova!", "Quattro lettere, non una di più e non una di meno. Riprova!", "Anche le renne sanno contare fino a 4. Riprova!"];
const NOTFOUND = ["Codice «%» sconosciuto: nemmeno Babbo Natale lo trova sulla sua lista. Riprova!", "Ehi, la partita «%» non esiste nemmeno al Polo Nord! Controlla il codice e riprova.", "Gli elfi hanno cercato ovunque, ma la partita «%» non c'è. Riprova!"];
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uid = () => Math.random().toString(36).slice(2, 9);

// ---------- ritratti ----------
function look() {
  return { skin: rnd(["#f3cfb3","#e3a982","#c98b62","#f7d7bf","#d99c77","#8d5a3b"]), hair: rnd(["#2b1d14","#6b3e26","#e2b450","#b8441e","#9a9a9a","#dcdcdc"]),
    st: rnd(["short","long","curly","bun","bald"]), bg: rnd(["#ffd6e0","#cfe8ff","#fff1b8","#d7f0dd","#ffe0c2","#e8dcff","#d4f1f4"]),
    sw: rnd(["#c41e3a","#1d5c3a","#2a4a8a","#8f1028"]), gl: Math.random() < .3 ? 1 : 0, be: Math.random() < .2 ? 1 : 0, hat: Math.random() < .3 ? 1 : 0 };
}
function face(p) {
  if (!p) return "";
  if (p.photo) return `<img class="av" alt="${esc(p.n)}" src="${esc(p.photo)}">`;
  const h = p.hair, s = p.skin; let back = "", front = "";
  if (p.st === "long") back = `<path d="M24 50C20 18 80 18 76 50L80 88C66 94 34 94 20 88Z" fill="${h}"/>`;
  if (p.st === "curly") back = [[26,40],[24,58],[28,74],[74,40],[76,58],[72,74]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${h}"/>`).join("");
  if (p.st === "short" || p.st === "long") front = `<path d="M27 46C25 20 75 20 73 46C66 33 44 30 27 46Z" fill="${h}"/>`;
  if (p.st === "bun") front = `<circle cx="50" cy="20" r="10" fill="${h}"/><path d="M27 46C25 22 75 22 73 46C64 36 36 36 27 46Z" fill="${h}"/>`;
  if (p.st === "curly") front = [[32,30],[42,24],[54,23],[65,28],[72,38],[28,40]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${h}"/>`).join("");
  if (p.st === "bald") front = `<ellipse cx="29" cy="43" rx="4" ry="8" fill="${h}"/><ellipse cx="71" cy="43" rx="4" ry="8" fill="${h}"/>`;
  const gl = p.gl ? `<g fill="none" stroke="#2a2a2a" stroke-width="2"><circle cx="41" cy="48" r="6.5"/><circle cx="59" cy="48" r="6.5"/><path d="M47.5 48h5"/></g>` : "";
  const be = p.be ? `<path d="M30 52C31 80 69 80 70 52C64 67 36 67 30 52Z" fill="${h}"/>` : "";
  const mu = p.be ? `<path d="M41 58Q50 53 59 58Q50 61 41 58Z" fill="${h}"/>` : "";
  const hat = p.hat ? `<path d="M25 34C30 8 64 2 82 20L74 32Z" fill="#c41e3a"/><rect x="22" y="28" width="56" height="10" rx="5" fill="#fff"/><circle cx="83" cy="20" r="6" fill="#fff"/>` : "";
  return `<svg class="av" viewBox="0 0 100 100" role="img" aria-label="${esc(p.n)}"><clipPath id="cl"><circle cx="50" cy="50" r="50"/></clipPath><g clip-path="url(#cl)"><rect width="100" height="100" fill="${p.bg}"/>${back}<path d="M14 100C16 78 32 72 50 72C68 72 84 78 86 100Z" fill="${p.sw}"/><rect x="43" y="60" width="14" height="14" fill="${s}"/><circle cx="28" cy="50" r="5" fill="${s}"/><circle cx="72" cy="50" r="5" fill="${s}"/><ellipse cx="50" cy="47" rx="22" ry="25" fill="${s}"/><circle cx="36" cy="56" r="4" fill="#f07a7a" opacity=".4"/><circle cx="64" cy="56" r="4" fill="#f07a7a" opacity=".4"/><circle cx="41" cy="48" r="2.6" fill="#2a1a12"/><circle cx="59" cy="48" r="2.6" fill="#2a1a12"/><path d="M36 41q5-3 10 0M54 41q5-3 10 0" stroke="${h}" stroke-width="2.2" fill="none" stroke-linecap="round"/>${be}<path d="M43 61Q50 66 57 61" stroke="#8a3b2b" stroke-width="2.4" fill="none" stroke-linecap="round"/>${mu}${front}${gl}${hat}</g></svg>`;
}
const cleanP = p => p && typeof p === "object" ? { id: String(p.id).slice(0, 20), n: String(p.n || "").slice(0, 40),
  photo: typeof p.photo === "string" && p.photo.startsWith("data:image/") ? p.photo : undefined,
  skin: /^#[0-9a-f]{6}$/i.test(p.skin) ? p.skin : "#f3cfb3", hair: /^#[0-9a-f]{6}$/i.test(p.hair) ? p.hair : "#6b3e26",
  st: ["short","long","curly","bun","bald"].includes(p.st) ? p.st : "short", bg: /^#[0-9a-f]{6}$/i.test(p.bg) ? p.bg : "#ffd6e0",
  sw: /^#[0-9a-f]{6}$/i.test(p.sw) ? p.sw : "#c41e3a", gl: p.gl ? 1 : 0, be: p.be ? 1 : 0, hat: p.hat ? 1 : 0, nv: p.nv ? 1 : 0 } : null;

function imgFrom(file, max = 640) {
  return new Promise((ok, ko) => {
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement("canvas");
      cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
      const x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(u); ok(cv.toDataURL("image/jpeg", .72)); };
    im.onerror = ko; im.src = u;
  });
}
function photoFrom(file) {
  return new Promise((ok, ko) => {
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => { const z = 200, cv = document.createElement("canvas"); cv.width = cv.height = z; const m = Math.min(im.width, im.height);
      cv.getContext("2d").drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, z, z); URL.revokeObjectURL(u); ok(cv.toDataURL("image/jpeg", .8)); };
    im.onerror = ko; im.src = u;
  });
}

// ---------- stato ----------
const MODE_KEY = "icn-mode", HOST_KEY = "icn-host", PLAYER_KEY = "icn-player";
let mode = LS.get(MODE_KEY, "home");
const urlCode = (new URLSearchParams(location.search).get("c") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
if (urlCode) mode = "player";

function newCode() { return Array.from({ length: 4 }, () => rnd("ABCDEFGHJKLMNPQRSTUVWXYZ")).join(""); }
const H = LS.get(HOST_KEY, null) || { roster: [], ph: [], n: 15, code: newCode(), game: null, view: "setup", tab: "g", cat: "Tutte" };
// aggiunge le frasi della banca che mancano (per testo)
{ const bank = typeof FRASI !== "undefined" ? FRASI : [], bt = new Set(bank.map(f => f.t));
  H.del = Array.isArray(H.del) ? H.del : [];
  H.ph.forEach(f => { if (f.o === undefined && !f.u) f.o = bt.has(f.t) ? f.t : null; });
  const have = new Set(H.ph.map(f => f.o).filter(Boolean)), gone = new Set(H.del);
  bank.forEach(f => { if (!have.has(f.t) && !gone.has(f.t)) H.ph.push({ t: f.t, c: f.c, k: f.k, on: true, a: null, o: f.t }); }); }
const P = LS.get(PLAYER_KEY, null) || { code: "", me: null, roster: [] };
if (urlCode && urlCode !== P.code) { P.code = urlCode; }
let ui = { modal: null, paddle: null, status: "", online: false, solo: false, newImg: null, del: null, warn: "", img: null };
let pst = null; // stato ricevuto dal conduttore
const saveH = () => { if (!LS.set(HOST_KEY, H)) ui.warn = "Memoria del browser piena: togli qualche immagine o foto, altrimenti le ultime modifiche non restano salvate."; else ui.warn = ""; }, saveP = () => LS.set(PLAYER_KEY, P);
const hp = id => H.roster.find(p => p.id === id);
const pp = id => P.roster.find(p => p.id === id);

// ---------- conduttore: rete ----------
let peer = null, conns = new Map(), retryT = null;
function openRoom() {
  if (peer && !peer.destroyed) return;
  if (!window.Peer) { ui.status = "Libreria di rete non caricata: controlla la connessione."; render(); return; }
  ui.status = "Apro la stanza…";
  peer = new Peer(PFX + H.code, { debug: 0, ...(window.PEER_OPTS || {}) });
  peer.on("open", () => { ui.online = true; ui.status = "Stanza aperta"; render(); });
  peer.on("connection", c => {
    c.on("open", () => { conns.set(c, null); c.send({ type: "roster", roster: H.roster }); c.send(stateFor(null, c)); render(); });
    c.on("data", d => onGuest(c, d));
    c.on("close", () => { conns.delete(c); render(); });
    c.on("error", () => { conns.delete(c); render(); });
  });
  peer.on("disconnected", () => { ui.online = false; ui.status = "Riconnessione…"; render(); try { peer.reconnect(); } catch {} });
  peer.on("error", e => {
    ui.online = false;
    if (e.type === "unavailable-id") { ui.status = "La stanza si sta liberando, riprovo tra poco…"; peer.destroy(); peer = null; clearTimeout(retryT); retryT = setTimeout(openRoom, 4000); }
    else if (e.type === "network" || e.type === "server-error" || e.type === "socket-error") { ui.status = "Rete assente: riprovo…"; peer.destroy(); peer = null; clearTimeout(retryT); retryT = setTimeout(openRoom, 5000); }
    else ui.status = "Problema di rete (" + e.type + ")";
    render();
  });
}
function closeRoom() {
  clearTimeout(retryT);
  if (peer) { try { peer.destroy(); } catch {} peer = null; }
  conns.clear(); ui.online = false; ui.status = "";
}
function onGuest(c, d) {
  if (!d || typeof d !== "object") return;
  if (d.type === "hello") { const me = hp(String(d.me)) ? String(d.me) : null; conns.set(c, me); c.send(stateFor(me, c)); render(); return; }
  if (d.type === "vote") {
    const me = conns.get(c), v = String(d.v), g = H.game;
    if (!g || g.phase !== "vote" || !me || !hp(me) || !hp(v)) return;
    g.votes[me] = v; saveH(); broadcast(); render();
  }
}
function curPh() { const g = H.game; return g && g.deck[g.i] != null ? H.ph[g.deck[g.i]] : null; }
function stateFor(me, c) {
  const g = H.game, f = curPh();
  const s = { type: "state", phase: g ? g.phase : "lobby", i: g ? g.i : 0, n: g ? g.deck.length : 0, scores: g ? g.scores : {}, voted: g ? Object.keys(g.votes) : [] };
  if (g && f && ["vote", "pick", "reveal"].includes(g.phase)) {
    s.f = { t: f.t, k: f.k, c: f.c };
    // l'immagine viaggia una sola volta per telefono e per indizio
    if (f.img) { const key = g.i + ":" + f.img.length; if (!c || c._img !== key) { s.f.img = f.img; if (c) c._img = key; } }
    else { s.f.noimg = 1; if (c) c._img = null; }
  }
  if (g && me) s.mine = g.votes[me] || null;
  if (g && g.phase === "reveal") { s.ans = g.ans; s.votes = g.votes; }
  if (g) s.recv = g.recv || {};
  return s;
}
function broadcast(withRoster) {
  for (const [c, me] of conns) { if (!c.open) continue; try { if (withRoster) c.send({ type: "roster", roster: H.roster }); c.send(stateFor(me, c)); } catch {} }
}
const onlineIds = () => new Set([...conns.values()].filter(Boolean));

// ---------- conduttore: gioco ----------
function startGame(newRoom) {
  if (newRoom) { closeRoom(); H.code = newCode(); }
  const pool = H.ph.map((f, i) => i).filter(i => H.ph[i].on && H.ph[i].t.trim());
  H.game = { deck: shuffle(pool).slice(0, H.n || pool.length), i: -1, phase: "lobby", votes: {}, scores: {}, ans: [] };
  H.view = "board"; saveH(); openRoom(); broadcast(); keepAwake();
}
function nextRound() {
  const g = H.game; g.i++; g.votes = {}; g.ans = []; ui.hpad = null;
  g.phase = g.i < g.deck.length ? "vote" : "end"; saveH(); broadcast(); keepAwake();
}
function raise() {
  const g = H.game, f = curPh(); if (!f) return;
  reveal();
}
function reveal(ans) {
  const g = H.game; const cnt = {};
  Object.values(g.votes).forEach(v => cnt[v] = (cnt[v] || 0) + 1);
  // Nessuna risposta giusta: vince la persona più votata (anche a pari merito)
  // e prende un punto chi l'ha votata, cioè chi sta con la maggioranza.
  const m = Math.max(0, ...Object.values(cnt)); ans = m ? Object.keys(cnt).filter(k => cnt[k] === m) : [];
  g.ans = ans;
  Object.entries(g.votes).forEach(([who, v]) => { if (ans.includes(v)) g.scores[who] = (g.scores[who] || 0) + 1; });
  g.recv = g.recv || {}; Object.entries(cnt).forEach(([who, n]) => g.recv[who] = (g.recv[who] || 0) + n);
  g.phase = "reveal"; saveH(); broadcast();
}
let lock = null;
async function keepAwake() { try { if (!lock && navigator.wakeLock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => lock = null); } } catch {} }

// ---------- giocatore: rete ----------
let gpeer = null, gconn = null, gT = null;
function joinRoom() {
  if (!P.code) return;
  if (!window.Peer) { ui.status = "Libreria di rete non caricata: controlla la connessione."; render(); return; }
  if (!gpeer || gpeer.destroyed) {
    gpeer = new Peer({ debug: 0, ...(window.PEER_OPTS || {}) });
    gpeer.on("open", connectHost);
    gpeer.on("disconnected", () => { try { gpeer.reconnect(); } catch {} });
    gpeer.on("error", e => {
      ui.online = false;
      if (e.type === "peer-unavailable" && !P.roster.length && mode === "player") { notFound(); return; }
      ui.status = e.type === "peer-unavailable" ? "Il conduttore della partita " + P.code + " sembra scollegato. Riprovo…" : "Connessione in corso… (" + e.type + ")";
      render(); retryJoin();
    });
  } else if (gpeer.open) connectHost();
  ui.status = "Mi collego alla partita " + P.code + "…"; render();
  clearTimeout(ui.jt); ui.jt = setTimeout(() => { if (!ui.online && !P.roster.length && mode === "player") notFound(); }, 10000);
}
function notFound() {
  // codice mai visto: probabilmente sbagliato, torna all'inizio con un messaggio
  clearTimeout(gT); clearTimeout(ui.jt);
  ui.joinErr = rnd(NOTFOUND).replace("%", P.code); ui.badCode = P.code; P.code = ""; saveP();
  mode = "home"; LS.set(MODE_KEY, mode); history.replaceState(null, "", location.pathname);
  try { gpeer && gpeer.destroy(); } catch {} gpeer = null; gconn = null; ui.online = false; render();
}
function retryJoin() { clearTimeout(gT); gT = setTimeout(() => { if (!ui.online && mode === "player") { if (gpeer && gpeer.destroyed) gpeer = null; joinRoom(); } }, 3000); }
function connectHost() {
  try { gconn && gconn.close(); } catch {}
  gconn = gpeer.connect(PFX + P.code, { reliable: true });
  gconn.on("open", () => { ui.online = true; ui.status = ""; if (P.me) gconn.send({ type: "hello", me: P.me }); render(); });
  gconn.on("data", onHost);
  gconn.on("close", () => { ui.online = false; ui.status = "Connessione persa, riprovo…"; render(); retryJoin(); });
}
function onHost(d) {
  if (!d || typeof d !== "object") return;
  if (d.type === "closed") {
    clearTimeout(gT); clearTimeout(ui.jt);
    ui.joinErr = "Il conduttore ha chiuso la partita " + P.code + ". Grazie per aver giocato! Per giocare ancora inserisci il nuovo codice.";
    P.code = ""; P.me = null; P.roster = []; saveP(); pst = null;
    mode = "home"; LS.set(MODE_KEY, mode); history.replaceState(null, "", location.pathname);
    try { gconn && gconn.close(); } catch {} try { gpeer && gpeer.destroy(); } catch {} gconn = null; gpeer = null; ui.online = false; ui.paddle = null; ui.solo = false;
    render(); return;
  }
  if (d.type === "roster" && Array.isArray(d.roster)) { P.roster = d.roster.map(cleanP).filter(Boolean); if (P.me && !pp(P.me)) P.me = null; saveP(); }
  if (d.type === "state") {
    const prevI = pst && pst.i;
    if (d.f && typeof d.f.img === "string" && d.f.img.startsWith("data:image/")) ui.img = { i: d.i, src: d.f.img };
    if (d.f && d.f.noimg) ui.img = null;
    pst = d;
    if (d.i !== prevI || d.phase === "lobby") ui.paddle = null;
    if (d.phase === "vote" && d.mine && !ui.paddle) ui.paddle = null;
    if (d.phase !== "vote" && d.phase !== "pick") ui.paddle = null;
  }
  render();
}
function vote(v) { if (gconn && gconn.open) gconn.send({ type: "vote", v }); if (pst) pst.mine = v; ui.paddle = v; render(); }

// ---------- viste ----------
function render() {
  if (mode === "host") return H.view === "board" && H.game ? hostBoard() : hostSetup();
  if (mode === "player") return player();
  home();
}
let deferredInstall = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredInstall = e; if (mode === "home") render(); });

function home() {
  app.innerHTML = `
  <div class="hero"><img src="icon-192.png" alt=""><h1>Indovina chi…</h1><p class="sub">speciale Natale!</p><p>Il gioco del pranzo di Natale</p><svg class="scene" viewBox="0 0 400 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 60Q100 30 200 55T400 45V90H0Z" fill="#ffffff55"/><g fill="#1d5c3a"><path d="M40 70l18-44 18 44Z"/><path d="M46 52l12-30 12 30Z"/><path d="M330 72l20-50 20 50Z"/><path d="M337 52l13-32 13 32Z"/><path d="M300 76l13-30 13 30Z"/><path d="M80 76l11-26 11 26Z"/></g><g fill="#f2b705"><path d="M58 18l2 5 5 .5-4 3 1.5 5-4.5-3-4.5 3 1.5-5-4-3 5-.5Z"/><path d="M350 14l2 5 5 .5-4 3 1.5 5-4.5-3-4.5 3 1.5-5-4-3 5-.5Z"/></g><path d="M0 72Q120 56 220 70T400 64V90H0Z" fill="#fff"/></svg></div>
  <div class="panel stack"><h2>Entra in una partita</h2><p class="s">Scrivi il codice di 4 lettere che vedi sullo schermo del conduttore.</p>
    <input id="jcode" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="Es. NATA" value="${esc(ui.badCode || P.code)}" style="text-transform:uppercase;font-size:26px;letter-spacing:6px;text-align:center">
    ${ui.joinErr ? `<div class="jerr rise" role="alert">${esc(ui.joinErr)}</div>` : ""}
    <button class="go wide" data-act="join">Entra</button></div>
  <div class="panel stack"><h2>Organizzi tu?</h2><p class="s">Prepara giocatori, foto e indizi, poi apri la partita su questo dispositivo: meglio un tablet o un telefono collegato alla TV.</p>
    <button class="red wide" data-act="host">${H.game ? "Torna alla partita che conduci (" + esc(H.code) + ")" : "Crea una partita"}</button>
    ${H.game ? `<button class="ghost wide" style="color:var(--red)" data-act="newfromhome">Crea una partita nuova, con codice nuovo</button>` : ""}</div>
  <div class="panel"><h2>Installala sul telefono</h2>
    ${deferredInstall ? `<button class="green wide" data-act="install" style="margin:8px 0">Installa l'app</button>` : ""}
    <p class="s">iPhone: in Safari tocca Condividi, poi «Aggiungi alla schermata Home». Android: in Chrome apri il menu ⋮ e scegli «Installa app» o «Aggiungi a schermata Home».</p></div>`;
}

function flist() {
  const q = (H.q || "").trim().toLowerCase();
  const rows = H.ph.map((f, i) => [f, i]).filter(([f]) => (H.cat === "Tutte" || f.c === H.cat) && (!q || f.t.toLowerCase().includes(q)));
  rows.sort((a, b) => (b[0].u ? 1 : 0) - (a[0].u ? 1 : 0) || (a[0].u && b[0].u ? b[1] - a[1] : 0));
  if (!rows.length) return `<p class="s">Nessun indizio trovato.</p>`;
  return `<p class="s">${rows.length} indizi</p>` + rows.map(([f, i]) => `<div class="frow"><input type="checkbox" data-on="${i}" ${f.on ? "checked" : ""} aria-label="Usa questo indizio"><div>
    ${f.img ? `<img class="thumb big" src="${esc(f.img)}" alt="Immagine dell'indizio">` : ""}<textarea class="t" data-txt="${i}" rows="2" aria-label="Testo dell'indizio">${esc(f.t)}</textarea>
    <div class="m"><span>${esc(f.c)}</span><label class="btn green small up">${f.img ? "Cambia immagine" : "Immagine"}<input type="file" accept="image/*" data-fimg="${i}"></label>${f.img ? `<button class="x small" data-act="noimg" data-id="${i}">Togli immagine</button>` : ""}
    <button class="x small" data-act="delf" data-id="${i}">${ui.del === i ? "Sicuro? Tocca di nuovo" : "Elimina"}</button></div></div></div>`).join("");
}
function hostSetup() {
  const T = H.tab;
  const cats = ["Tutte", ...new Set(H.ph.map(f => f.c))];
  const on = H.ph.filter(f => f.on).length;
  const opts = a => `<option value="">${"Scelgo al momento"}</option>` + H.roster.map(p => `<option value="${esc(p.id)}"${p.id === a ? " selected" : ""}>${esc(p.n)}</option>`).join("");
  app.innerHTML = `
  <div class="top"><button class="ghost small" data-act="home">Indietro</button><b>Prepara la partita</b>${H.game ? `<button class="go small" data-act="board">Torna al gioco</button>` : "<span></span>"}</div>
  <div class="chips tabs" role="tablist"><button class="chip" aria-pressed="${T === "g"}" data-act="tab" data-v="g">Giocatori (${H.roster.length})</button><button class="chip" aria-pressed="${T === "f"}" data-act="tab" data-v="f">Indizi (${on} attivi)</button></div>
  ${T === "g" ? `
  <div class="panel"><h2>Giocatori</h2><p class="s">Aggiungi tutti quelli che saranno a tavola, anche chi non ha il telefono: per loro inserirai il voto tu. Tocca «Sono io» sulla tua faccia se giochi anche tu mentre conduci. Per i bambini piccoli tocca «Vota» e passa a «Non vota»: possono ricevere voti ma non votano e non vanno in classifica. Le foto restano su questo dispositivo e vengono mandate solo ai telefoni della partita.</p>
    <div class="list">${H.roster.map(p => `<div class="prow">${face(p)}<input data-name="${esc(p.id)}" value="${esc(p.n)}" aria-label="Nome"><div class="row"><label class="btn green small up">Foto<input type="file" accept="image/*" data-photo="${esc(p.id)}"></label><button class="chip small" aria-pressed="${H.me === p.id}" data-act="hostme" data-id="${H.me === p.id ? "" : esc(p.id)}">${H.me === p.id ? "Sono io ✓" : "Sono io"}</button><button class="chip small" aria-pressed="${!p.nv}" data-act="nv" data-id="${esc(p.id)}">${p.nv ? "Non vota" : "Vota"}</button><button class="x small" data-act="delp" data-id="${esc(p.id)}" aria-label="Rimuovi">Togli</button></div></div>`).join("") || `<p class="s">Ancora nessuno.</p>`}</div>
    <div class="row" style="margin-top:12px"><input id="newname" placeholder="Nome, es. Nonna Rosa" style="flex:1 1 200px"><button class="red" data-act="addp">Aggiungi</button></div></div>` : `
  <div class="panel"><h2>Indizi</h2><p class="s">Qui puoi aggiungere, correggere ed eliminare gli indizi anche quando l'app è già pronta, e pure durante la partita. A ogni indizio puoi abbinare un'immagine: comparirà sullo schermo del conduttore e su tutti i telefoni. Non c'è una risposta giusta: prende un punto chi vota la persona più votata.</p>
    <div class="addbox"><h3>Aggiungi un indizio</h3>
    <div class="stack" style="margin-top:8px"><textarea id="newf" rows="2" placeholder="Es. Ha portato il cane al cenone vestito da renna."></textarea>
    <div class="row"><select id="newc" style="flex:1 1 180px" aria-label="Gruppo">${[...new Set(["Le nostre", ...H.ph.map(f => f.c)])].map(c => `<option>${esc(c)}</option>`).join("")}</select>
      <label class="btn green small up">${ui.newImg ? "Cambia immagine" : "Aggiungi immagine"}<input type="file" accept="image/*" id="newimg"></label>
      ${ui.newImg ? `<img class="thumb" src="${esc(ui.newImg)}" alt="Anteprima"><button class="x small" data-act="nonewimg">Togli</button>` : ""}</div>
    <button class="red" data-act="addf">Aggiungi indizio</button>${H.game && H.game.phase !== "end" ? `<p class="s" style="margin:0">C'è una partita in corso: il nuovo indizio sarà il prossimo a uscire.</p>` : ""}</div></div>
    <h3 style="margin-top:18px">Tutti gli indizi</h3>
    <input type="search" id="fsearch" placeholder="Cerca un indizio" value="${esc(H.q || "")}" style="margin-top:8px">
    <div class="chips">${cats.map(c => `<button class="chip" aria-pressed="${H.cat === c}" data-act="cat" data-v="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    <div class="row"><button class="ghost small" style="color:var(--felt)" data-act="allon">Attiva tutti</button><button class="ghost small" style="color:var(--soft)" data-act="alloff">Disattiva tutti</button></div>
    <div id="flist">${flist()}</div></div>`}
  ${ui.warn ? `<div class="panel" style="border:3px solid var(--red)"><b>${esc(ui.warn)}</b></div>` : ""}
  <div class="panel stack"><h2>Dal computer al tablet</h2><p class="s">Prepari tutto sul computer e giochi da un altro dispositivo? Scarica la preparazione (giocatori, foto, indizi e immagini) e caricala sul dispositivo del conduttore.</p>
    <div class="row"><button class="green" data-act="export">Scarica la preparazione</button><label class="btn ghost up" style="color:var(--felt)">Carica una preparazione<input type="file" accept=".json,application/json" id="importf"></label></div></div>
  <div class="panel stack"><h2>Pronti?</h2>
    <label>Indizi per partita <select id="ncount">${[10, 15, 20, 30, 50, 999].map(n => `<option value="${n}"${H.n === n ? " selected" : ""}>${n === 999 ? "Tutti gli attivi (" + on + ")" : n}</option>`).join("")}</select></label>
    <button class="go wide" data-act="start" ${H.roster.length < 2 || !on ? "disabled" : ""}>${H.game ? "Ricomincia una nuova partita" : "Apri la partita"}</button>
    ${H.roster.length < 2 ? `<p class="s">Servono almeno 2 giocatori.</p>` : ""}</div>`;
}

function qrSvg(text) { try { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch { return ""; } }
function scoreList(scores, roster, me) {
  const r = roster.filter(p => !p.nv).sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
  let pos = 0, last = null;
  return `<ol class="score">${r.map((p, k) => { const s = scores[p.id] || 0; if (s !== last) { pos = k + 1; last = s; } return `<li><span>${pos}°</span>${face(p)}<span>${esc(p.n)}${p.id === me ? " (tu)" : ""}</span><b>${s}</b></li>`; }).join("")}</ol>`;
}
function tally(votes, roster, ans) {
  const cnt = {}; Object.values(votes || {}).forEach(v => cnt[v] = (cnt[v] || 0) + 1);
  const max = Math.max(1, ...Object.values(cnt));
  return `<div class="tally">${roster.filter(p => cnt[p.id]).sort((a, b) => cnt[b.id] - cnt[a.id]).map(p => `<div><span>${esc(p.n)}</span><i class="${ans.includes(p.id) ? "ok" : ""}" style="width:${cnt[p.id] / max * 100}%"></i><b>${cnt[p.id]}</b></div>`).join("")}</div>`;
}
function winBlock(ps, label, sub) {
  return `<div class="win rise"><span class="lbl">${label}</span><div class="discs${ps.length > 1 ? " many" : ""}">${ps.map(p => `<div><div class="disc">${face(p)}</div><b>${esc(p.n)}</b></div>`).join("")}</div>${sub ? `<p>${sub}</p>` : ""}</div>`;
}
const pts = n => (n || 0) + ((n || 0) === 1 ? " punto" : " punti");
const topOf = (scores, roster) => { roster = roster.filter(p => !p.nv); const m = Math.max(0, ...roster.map(p => scores[p.id] || 0)); return roster.filter(p => (scores[p.id] || 0) === m); };
function phraseCard(f, i, n) {
  return `<div class="phrase">${f.img ? `<img class="pimg" src="${esc(f.img)}" alt="">` : ""}<small>Indizio ${i + 1} di ${n} · ${esc(f.c)}</small><q>${esc(f.t)}</q></div>`;
}

function hostBoard() {
  const g = H.game, f = curPh(), on = onlineIds(), hme = hp(H.me) && !hp(H.me).nv ? hp(H.me) : null;
  const link = location.href.split(/[?#]/)[0] + "?c=" + H.code;
  let main = "";
  if (g.phase === "lobby") main = `<div class="phrase"><small>Si entra così</small><q class="m">Apri il link o inquadra il codice, poi tocca la tua faccia.</q></div>
    <div class="voters">${H.roster.map(p => `<div class="voter${on.has(p.id) ? " ok" : ""}">${face(p)}${esc(p.n)}<span class="st"><span class="dot${on.has(p.id) ? " on" : ""}"></span>${p.nv ? "non vota" : on.has(p.id) ? "collegato" : "senza telefono?"}</span></div>`).join("")}</div>
    <p class="note">Chi non ha il telefono gioca con la paletta di carta: durante il voto tocca il suo nome e inserisci tu la faccia che alza.</p>
    <div class="panel" style="margin-top:14px"><h2>Giochi anche tu?</h2>${hme ? `<p>Giochi come <b>${esc(hme.n)}</b>: voterai da questo schermo con la tua paletta.</p><button class="ghost small" style="color:var(--red)" data-act="hostme" data-id="">Non gioco, conduco soltanto</button>` : `<p class="s">Tocca la tua faccia: voterai da questo schermo e entrerai in classifica.</p><div class="faces">${H.roster.filter(p => !p.nv).map(p => `<button class="face" data-act="hostme" data-id="${esc(p.id)}">${face(p)}${esc(p.n)}</button>`).join("")}</div>`}</div>
    <div class="row" style="margin-top:14px"><button class="go" data-act="next">Primo indizio</button></div>`;
  if (g.phase === "vote") main = phraseCard(f, g.i, g.deck.length) + (hme ? `<div class="panel"><h2>Il tuo voto, ${esc(hme.n)}</h2><p class="s">${g.votes[hme.id] ? "Hai votato. Puoi cambiare finché non si alzano le palette." : "Tocca la faccia: diventerà la tua paletta."}</p>
    <div class="faces">${H.roster.map(p => `<button class="face" aria-pressed="${g.votes[hme.id] === p.id}" data-act="hostvote" data-id="${esc(p.id)}">${face(p)}${esc(p.n)}</button>`).join("")}</div>
    ${g.votes[hme.id] ? `<button class="green small" style="margin-top:10px" data-act="hostpad">Mostra la mia paletta</button>` : ""}</div>` : "") + `
    <div class="row" style="justify-content:space-between"><b>Hanno votato ${Object.keys(g.votes).length} su ${H.roster.filter(p => !p.nv).length}</b><button class="go" data-act="raise" ${Object.keys(g.votes).length ? "" : "disabled"}>Tre, due, uno… palette su!</button></div>
    <div class="voters">${H.roster.filter(p => !p.nv).map(p => `<button class="voter${g.votes[p.id] ? " ok" : ""}" data-act="manual" data-id="${esc(p.id)}">${face(p)}${esc(p.n)}${hme && hme.id === p.id ? " (tu)" : ""}<span class="st"><span class="dot${on.has(p.id) ? " on" : ""}"></span>${g.votes[p.id] ? "ha votato" : on.has(p.id) ? "sta pensando" : "tocca per votare"}</span></button>`).join("")}</div>`;
  if (g.phase === "pick") main = phraseCard(f, g.i, g.deck.length) + `<div class="panel"><h2>Chi era davvero?</h2><p class="s">Tocca la persona giusta per svelarla a tutti.</p>
    <div class="faces">${H.roster.map(p => `<button class="face" data-act="pick" data-id="${esc(p.id)}">${face(p)}${esc(p.n)}</button>`).join("")}</div></div>`;
  if (g.phase === "reveal") {
    const a = g.ans.map(hp).filter(Boolean), cnt = {};
    Object.values(g.votes).forEach(v => cnt[v] = (cnt[v] || 0) + 1);
    const right = H.roster.filter(p => g.ans.includes(g.votes[p.id]));
    main = phraseCard(f, g.i, g.deck.length) + winBlock(a, a.length > 1 ? "Le più votate, a pari merito" : "La più votata", `${a.length ? cnt[a[0].id] + (cnt[a[0].id] === 1 ? " voto" : " voti") + ". " : ""}${right.length ? "Un punto a " + right.map(p => esc(p.n)).join(", ") : ""}`) + `
    ${hme ? `<p class="myv">${!g.votes[hme.id] ? "Non hai votato." : g.ans.includes(g.votes[hme.id]) ? "Hai votato con la maggioranza: un punto per te!" : "Questa volta non eri con la maggioranza."} ${(() => { const by = H.roster.filter(p => g.votes[p.id] === hme.id); return by.length ? (by.length === 1 ? "Ti ha votato " : "Ti hanno votato in " + by.length + ": ") + by.map(p => esc(p.n)).join(", ") + "." : "Nessuno ti ha votato."; })()}</p>` : ""}
    ${tally(g.votes, H.roster, g.ans)}
    <p class="note">Chi ha votato chi:</p>
    <div class="voters">${H.roster.filter(p => g.votes[p.id]).map(p => `<div class="voter${g.ans.includes(g.votes[p.id]) ? " ok" : ""}">${face(hp(g.votes[p.id]))}<span class="st">da ${esc(p.n)}</span></div>`).join("")}</div>
    <div class="row" style="margin-top:14px"><button class="go" data-act="next">${g.i + 1 < g.deck.length ? "Prossimo indizio" : "Classifica finale"}</button></div>`;
  }
  if (g.phase === "end") {
    const r = H.roster.slice().sort((a, b) => (g.scores[b.id] || 0) - (g.scores[a.id] || 0)), w = r[0];
    const t = topOf(g.scores, H.roster);
    main = winBlock(t, t.length > 1 ? "Vincono la partita" : "Vince la partita", pts(g.scores[t[0]?.id])) + `<div class="row"><button class="go" data-act="restart">Rigioca con lo stesso codice</button><button class="red" data-act="closegame">${ui.closeAsk ? "Sicuro? Tocca di nuovo" : "Chiudi la partita"}</button><button class="ghost" data-act="setup">Cambia giocatori o indizi</button></div>`;
  }
  app.innerHTML = `<div class="top"><button class="ghost small" data-act="home">Esci</button><b>Stai conducendo la partita ${esc(H.code)}</b><button class="${ui.closeAsk ? "red" : "ghost"} small" data-act="closegame">${ui.closeAsk ? "Sicuro? Tocca di nuovo" : "Chiudi partita"}</button></div>
  <div class="board"><div>${main}</div>
    <div><div class="panel center"><p class="s" style="margin:0">Codice partita</p><div class="code">${esc(H.code)}</div><div class="qr">${qrSvg(link)}</div><p class="s" style="word-break:break-all">${esc(link)}</p>
      <p class="status"><span class="dot${ui.online ? " on" : ""}"></span>${esc(ui.status)} · ${on.size} telefoni collegati</p></div>
    <div class="panel"><h2>Classifica</h2>${scoreList(g.scores, H.roster, hme && hme.id)}</div>
    <div class="row"><button class="ghost small" data-act="setup">Giocatori e indizi</button>${g.phase !== "end" ? `<button class="ghost small" data-act="endgame">Termina partita</button>` : ""}</div></div></div>
    ${ui.hpad && hp(ui.hpad) && g.phase === "vote" ? `<div class="paddle"><p class="hv">Hai votato</p><div class="disc rise">${face(hp(ui.hpad))}</div><div class="stick"></div><h2>${esc(hp(ui.hpad).n)}</h2><p>Al «tre» alza il telefono!</p><button class="ghost" data-act="hostunpad" style="margin-top:14px">Torna al tabellone</button></div>` : ""}
    ${ui.modal ? `<div class="modal" data-act="close"><div class="panel" data-stop="1"><h2>Voto di ${esc(hp(ui.modal)?.n)}</h2><p class="s">Tocca la faccia sulla sua paletta.</p>
      <div class="faces">${H.roster.map(p => `<button class="face${g.votes[ui.modal] === p.id ? "" : ""}" aria-pressed="${g.votes[ui.modal] === p.id}" data-act="mv" data-id="${esc(p.id)}">${face(p)}${esc(p.n)}</button>`).join("")}</div>
      <div class="row" style="margin-top:12px"><button class="ghost small" style="color:var(--ink)" data-act="close">Chiudi</button>${g.votes[ui.modal] ? `<button class="x small" data-act="unvote">Togli il voto</button>` : ""}</div></div></div>` : ""}`;
}

function paddleView(id, note) {
  const p = pp(id); if (!p) return "";
  return `<div class="paddle"><p class="hv">${ui.solo ? "La tua paletta" : "Hai votato"}</p><div class="disc rise">${face(p)}</div><div class="stick"></div><h2>${esc(p.n)}</h2><p>${note}</p>
    <button class="ghost" data-act="unpaddle" style="margin-top:14px">${pst && pst.phase === "vote" && !ui.solo ? "Cambia voto" : "Chiudi"}</button></div>`;
}

function player() {
  const me = pp(P.me);
  const head = `<div class="top"><button class="ghost small" data-act="leave">Esci</button><span class="pill"><span class="dot${ui.online ? " on" : ""}"></span>Partita ${esc(P.code)}</span>${me ? `<span class="pill">${esc(me.n)}</span>` : "<span></span>"}</div>`;
  if (ui.solo) {
    app.innerHTML = head + `<div class="phrase"><small>Solo paletta</small><q class="m">Tocca una faccia e alza il telefono.</q></div>
      <div class="faces">${P.roster.map(p => `<button class="face" data-act="solo" data-id="${esc(p.id)}">${face(p)}${esc(p.n)}</button>`).join("")}</div>
      <div class="row" style="margin-top:14px"><button class="ghost" data-act="unsolo">Torna alla partita</button></div>` + (ui.paddle ? paddleView(ui.paddle, "Alza il telefono!") : "");
    return;
  }
  if (!P.roster.length) {
    app.innerHTML = head + `<div class="panel center"><h2>Collegamento…</h2><p class="s">${esc(ui.status || "Attendi qualche secondo.")}</p><p class="s">Se non entra, controlla che il codice sia lo stesso dello schermo del conduttore e che il telefono sia connesso a internet.</p></div>`;
    return;
  }
  if (!me) {
    app.innerHTML = head + `<div class="phrase"><small>Benvenuto!</small><q class="m">Chi sei? Tocca la tua faccia.</q></div>
      <div class="faces">${P.roster.filter(p => !p.nv).map(p => `<button class="face" data-act="iam" data-id="${esc(p.id)}">${face(p)}${esc(p.n)}</button>`).join("")}</div>`;
    return;
  }
  const s0 = pst || { phase: "lobby", scores: {} };
  const s = s0.f ? { ...s0, f: { ...s0.f, img: ui.img && ui.img.i === s0.i ? ui.img.src : null } } : s0;
  const myScore = (s.scores || {})[P.me] || 0;
  let body = "";
  if (!ui.online) body += `<div class="panel"><p class="s" style="margin:0">${esc(ui.status || "Connessione persa, riprovo…")}</p><button class="green small" data-act="gosolo" style="margin-top:8px">Usa solo come paletta</button></div>`;
  if (s.phase === "lobby") body += `<div class="phrase center"><small>Ciao ${esc(me.n)}!</small><q class="m">Si comincia tra poco. Tieni il telefono a portata di mano.</q></div>`;
  if (s.phase === "vote" && s.f) {
    body += phraseCard(s.f, s.i, s.n) + `<p class="center"><b>Chi è?</b> Tocca la faccia: diventerà la tua paletta.</p>
      <div class="faces">${P.roster.map(p => `<button class="face" aria-pressed="${s.mine === p.id}" data-act="vote" data-id="${esc(p.id)}">${face(p)}${esc(p.n)}</button>`).join("")}</div>`;
  }
  if (s.phase === "pick") body += phraseCard(s.f, s.i, s.n) + `<div class="phrase center"><q class="m">Palette giù! Il conduttore sta per svelare.</q></div>`;
  if (s.phase === "reveal" && s.f) {
    const a = (s.ans || []).map(pp).filter(Boolean), mv = (s.votes || {})[P.me], ok = (s.ans || []).includes(mv);
    const byMe = P.roster.filter(p => (s.votes || {})[p.id] === P.me), tot = (s.recv || {})[P.me] || 0;
    const mine = byMe.length ? (byMe.length === 1 ? "Ti ha votato " : `Ti hanno votato in ${byMe.length}: `) + `<b>${byMe.map(p => esc(p.n)).join(", ")}</b>.` : "Questa volta nessuno ti ha votato.";
    const totTxt = `In tutta la partita hai ricevuto ${tot} vot${tot === 1 ? "o" : "i"}.`;
    body += phraseCard(s.f, s.i, s.n) + `<div class="winover" data-act="seen" data-i="${s.i}" ${ui.seen === s.i ? "hidden" : ""}>${winBlock(a, a.length > 1 ? "Le più votate" : "La più votata", `${!mv ? "Non hai votato." : ok ? "Hai votato con la maggioranza: un punto per te!" : "Questa volta non eri con la maggioranza."}`)}<p class="myv">${mine}<br>${totTxt}</p><button class="go" data-act="seen" data-i="${s.i}">Vedi i voti</button></div>` + tally(s.votes, P.roster, s.ans || []) + `<div class="panel"><h2>I tuoi voti</h2><div class="row">${byMe.map(face).join("")}</div><p>${mine}</p><p class="s">${totTxt}</p></div>`;
  }
  if (s.phase === "end") { const t = topOf(s.scores || {}, P.roster); body += winBlock(t, t.length > 1 ? "Vincono la partita" : "Vince la partita", `${pts((s.scores || {})[t[0]?.id])}. Grazie per aver giocato!`); }
  body += `<div class="panel"><h2>Classifica · tu hai ${myScore} punt${myScore === 1 ? "o" : "i"}</h2>${scoreList(s.scores || {}, P.roster, P.me)}</div>`;
  if (ui.online) body += `<button class="ghost small" data-act="gosolo">Usa solo come paletta</button>`;
  const showPad = ui.paddle && (s.phase === "vote" || s.phase === "pick");
  app.innerHTML = head + body + (showPad ? paddleView(ui.paddle, s.phase === "pick" ? "Palette giù! Si svela…" : "Al «tre» alza il telefono!") : "");
}

// ---------- eventi ----------
app.addEventListener("click", async e => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  if (el.dataset.act === "close" && e.target.closest("[data-stop]") && !e.target.closest("button[data-act=close]")) return;
  const a = el.dataset.act, id = el.dataset.id;
  switch (a) {
    case "home": mode = "home"; LS.set(MODE_KEY, mode); closeRoom(); break;
    case "host": mode = "host"; LS.set(MODE_KEY, mode); if (H.game) { H.view = "board"; openRoom(); } break;
    case "install": if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; } break;
    case "join": { const c = (document.getElementById("jcode").value || "").toUpperCase().replace(/[^A-Z]/g, ""); if (c.length !== 4) { ui.joinErr = rnd(SHORT); ui.badCode = c; break; } ui.joinErr = ""; if (c !== P.code) { P.code = c; P.me = null; P.roster = []; } saveP(); mode = "player"; LS.set(MODE_KEY, mode); joinRoom(); break; }
    case "tab": H.tab = el.dataset.v; break;
    case "allon": case "alloff": H.ph.forEach(f => { if (H.cat === "Tutte" || f.c === H.cat) f.on = a === "allon"; }); break;
    case "addp": { const i = document.getElementById("newname"), n = i.value.trim(); if (!n) { i.focus(); return; } H.roster.push({ id: uid(), n, ...look() }); broadcast(true); break; }
    case "hostme": H.me = id || null; break;
    case "hostvote": if (H.game && H.game.phase === "vote" && hp(H.me)) { H.game.votes[H.me] = id; ui.hpad = id; broadcast(); } break;
    case "hostpad": ui.hpad = H.game.votes[H.me]; break;
    case "hostunpad": ui.hpad = null; break;
    case "nv": { const p = hp(id); if (p) p.nv = p.nv ? 0 : 1; broadcast(true); break; }
    case "cat": H.cat = el.dataset.v; ui.del = null; break;
    case "delp": H.roster = H.roster.filter(p => p.id !== id); H.ph.forEach(f => { if (f.a === id) f.a = null; }); broadcast(true); break;
    case "addf": {
      const ta = document.getElementById("newf"), t = ta.value.trim(); if (!t) { ta.focus(); return; }
      H.ph.push({ t, c: document.getElementById("newc").value || "Le nostre", k: "gruppo", on: true, a: null, u: 1, img: ui.newImg || null });
      const k = H.ph.length - 1, g = H.game;
      if (g && g.phase !== "end") g.deck.splice(g.i + 1, 0, k);
      ui.newImg = null; H.q = ""; H.cat = "Tutte"; break;
    }
    case "delf": {
      const k = +id; if (ui.del !== k) { ui.del = k; break; }
      ui.del = null; const f = H.ph[k]; if (!f) break;
      if (f.o) H.del.push(f.o);
      H.ph.splice(k, 1);
      const g = H.game;
      if (g) { const pos = g.deck.indexOf(k); if (pos > -1 && pos < g.i) g.i--; if (pos === g.i && ["vote", "pick", "reveal"].includes(g.phase)) { g.phase = "lobby"; g.i--; g.votes = {}; } g.deck = g.deck.filter(x => x !== k).map(x => x > k ? x - 1 : x); broadcast(); }
      break;
    }
    case "noimg": H.ph[+id].img = null; broadcast(); break;
    case "nonewimg": ui.newImg = null; break;
    case "export": {
      const data = JSON.stringify({ app: "indovina-chi-natale", v: 1, roster: H.roster, ph: H.ph, del: H.del, n: H.n });
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      a.download = "indovina-chi-preparazione.json"; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); return;
    }
    case "start": startGame(true); break;
    case "newfromhome": mode = "host"; LS.set(MODE_KEY, mode); H.view = "setup"; H.game = null; closeRoom(); break;
    case "restart": startGame(false); break;
    case "closegame": {
      if (!ui.closeAsk) { ui.closeAsk = true; break; }
      ui.closeAsk = false;
      for (const [c] of conns) { try { c.open && c.send({ type: "closed" }); } catch {} }
      const old = H.code;
      setTimeout(closeRoom, 600);
      H.game = null; H.view = "setup"; H.code = newCode(); mode = "home"; LS.set(MODE_KEY, mode);
      ui.joinErr = "Hai chiuso la partita " + old + ". Puoi crearne una nuova con un codice nuovo, o entrare in un'altra."; break;
    }
    case "board": H.view = "board"; openRoom(); break;
    case "setup": H.view = "setup"; break;
    case "endgame": H.game.phase = "end"; broadcast(); break;
    case "next": nextRound(); break;
    case "raise": raise(); break;
    case "pick": reveal([id]); break;
    case "manual": ui.modal = id; break;
    case "mv": H.game.votes[ui.modal] = id; ui.modal = null; broadcast(); break;
    case "unvote": delete H.game.votes[ui.modal]; ui.modal = null; broadcast(); break;
    case "close": ui.modal = null; break;
    case "iam": P.me = id; saveP(); if (gconn && gconn.open) gconn.send({ type: "hello", me: id }); break;
    case "vote": vote(id); return;
    case "seen": ui.seen = +el.dataset.i; break;
    case "unpaddle": ui.paddle = null; break;
    case "gosolo": ui.solo = true; ui.paddle = null; break;
    case "unsolo": ui.solo = false; ui.paddle = null; break;
    case "solo": ui.paddle = id; break;
    case "leave": if (P.me) { P.me = null; saveP(); if (gconn && gconn.open) gconn.send({ type: "hello", me: null }); } else { mode = "home"; LS.set(MODE_KEY, mode); history.replaceState(null, "", location.pathname); clearTimeout(gT); try { gconn && gconn.close(); } catch {} try { gpeer && gpeer.destroy(); } catch {} gconn = null; gpeer = null; pst = null; ui.online = false; ui.solo = false; ui.paddle = null; } break;
  }
  if (mode === "host") saveH();
  render();
});
app.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset.name) { const p = hp(t.dataset.name); if (p) { p.n = t.value; saveH(); clearTimeout(t._b); t._b = setTimeout(() => broadcast(true), 600); } }
  if (t.dataset.txt) { H.ph[+t.dataset.txt].t = t.value; saveH(); clearTimeout(t._b); t._b = setTimeout(() => broadcast(), 800); }
  if (t.id === "fsearch") { H.q = t.value; const l = document.getElementById("flist"); if (l) l.innerHTML = flist(); }
});
app.addEventListener("change", async e => {
  const t = e.target;
  if (t.dataset.on != null) { H.ph[+t.dataset.on].on = t.checked; saveH(); render(); }
  if (t.dataset.ans != null) { H.ph[+t.dataset.ans].a = t.value || null; saveH(); }
  if (t.id === "ncount") { H.n = +t.value; saveH(); }
  if (t.dataset.fimg && t.files[0]) { try { H.ph[+t.dataset.fimg].img = await imgFrom(t.files[0]); saveH(); broadcast(); } catch { ui.warn = "Questa immagine non si riesce ad aprire."; } render(); }
  if (t.id === "newimg" && t.files[0]) { const keep = document.getElementById("newf").value; try { ui.newImg = await imgFrom(t.files[0]); } catch { ui.warn = "Questa immagine non si riesce ad aprire."; } render(); const nf = document.getElementById("newf"); if (nf) nf.value = keep; }
  if (t.id === "importf" && t.files[0]) {
    try {
      const d = JSON.parse(await t.files[0].text());
      if (d.app !== "indovina-chi-natale" || !Array.isArray(d.roster) || !Array.isArray(d.ph)) throw 0;
      H.roster = d.roster.map(cleanP).filter(Boolean);
      H.ph = d.ph.filter(f => f && typeof f.t === "string").map(f => ({ t: f.t.slice(0, 400), c: String(f.c || "Le nostre").slice(0, 40), k: "gruppo", on: !!f.on, a: null, u: f.u ? 1 : 0, o: typeof f.o === "string" ? f.o : null, img: typeof f.img === "string" && f.img.startsWith("data:image/") ? f.img : null }));
      H.del = Array.isArray(d.del) ? d.del.filter(x => typeof x === "string") : [];
      if (d.n) H.n = +d.n || 15;
      H.game = null; saveH(); ui.warn = ui.warn || ""; ui.status = "";
      alertMsg("Preparazione caricata: " + H.roster.length + " giocatori e " + H.ph.length + " indizi.");
    } catch { alertMsg("Questo file non è una preparazione di Indovina chi."); }
    render();
  }
  if (t.dataset.photo && t.files[0]) { try { hp(t.dataset.photo).photo = await photoFrom(t.files[0]); saveH(); broadcast(true); } catch { alertBox("Questa foto non si riesce ad aprire."); } render(); }
});
function alertBox(msg) { ui.status = msg; }
function alertMsg(msg) { ui.warn = msg; }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { if (mode === "host" && H.game) { lock = null; keepAwake(); openRoom(); } if (mode === "player" && !ui.online) joinRoom(); } });

// ---------- avvio ----------
if (mode === "player") { if (!P.code) { mode = "home"; } else { saveP(); joinRoom(); } }
if (mode === "host" && H.game && H.view === "board") openRoom();
saveH(); render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
