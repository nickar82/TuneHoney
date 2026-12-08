/* TuneHoney — live music wiki on Deezer data (sister site of Flickhoney, BingeHoney and LevelHoney) */
(() => {
"use strict";

/* ---------- settings ---------- */
const SKEY = "tunehoney.settings.v1", DBKEY = "tunehoney.db.v1", LKEY = "tunehoney.pro.v1";
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const base = window.TUNEHONEY_CONFIG || {};
const cfg = Object.assign({ FLICKHONEY_URL: "https://flickhoney.com", BINGEHONEY_URL: "https://bingehoney.com", LEVELHONEY_URL: "https://levelhoney.com" }, base);

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Deezer pictures: we keep only the picture's id (md5) and ask the CDN for the size we need
const IMG = (md5, size = 500, type = "cover") => !md5 ? "" : /^https?:/.test(md5) ? md5 : `https://e-cdns-images.dzcdn.net/images/${type}/${md5}/${size}x${size}-000000-80-0-0.jpg`;
const AIMG = (md5, size = 500) => IMG(md5, size, "artist");
const apic = (a, size = 500) => a.md5_image ? AIMG(a.md5_image, size) : (size > 500 ? a.picture_xl : size > 250 ? a.picture_big : a.picture_medium) || a.picture || "";
const year = d => (d || "").slice(0, 4);
const pad = n => String(n).padStart(2, "0");
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const daysAgo = n => { const d = new Date(Date.now() - n * 864e5); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const THIS_YEAR = new Date().getFullYear();
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtNum = n => Number(n || 0).toLocaleString("en-US");
const mmss = s => s ? `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}` : "";
const hm = s => { s = Math.round(s || 0); const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} h ${m} min` : `${m} min`; };
const longDate = s => { if (!s || s.length < 10) return s ? s.slice(0, 4) : ""; const [y, mo, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, mo - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }); };
const TYPE = { album: "Album", ep: "EP", single: "Single", compile: "Compilation" };
const ICON = {
  up: '<svg class="i" viewBox="0 0 24 24"><path d="M2 21h4V9H2v12zm20-11a2 2 0 0 0-2-2h-6.3l1-4.6v-.3c0-.4-.2-.8-.4-1.1L13.2 1 6.6 7.6C6.2 8 6 8.5 6 9v10a2 2 0 0 0 2 2h9c.8 0 1.5-.5 1.8-1.2l3-7.1c.1-.2.2-.5.2-.7v-2z"/></svg>',
  down: '<svg class="i" viewBox="0 0 24 24" style="transform:rotate(180deg)"><path d="M2 21h4V9H2v12zm20-11a2 2 0 0 0-2-2h-6.3l1-4.6v-.3c0-.4-.2-.8-.4-1.1L13.2 1 6.6 7.6C6.2 8 6 8.5 6 9v10a2 2 0 0 0 2 2h9c.8 0 1.5-.5 1.8-1.2l3-7.1c.1-.2.2-.5.2-.7v-2z"/></svg>',
  to: '<svg class="i" viewBox="0 0 24 24"><path d="M17 3H7a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2z"/></svg>',
  on: '<svg class="i" viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-9 9v7a2 2 0 0 0 2 2h2a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1H5a7 7 0 0 1 14 0h-2a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2a2 2 0 0 0 2-2v-7a9 9 0 0 0-9-9z"/></svg>',
  seen: '<svg class="i" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 6.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm0 2.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM12 4.5A7.5 7.5 0 0 0 4.6 11h1.6A5.9 5.9 0 0 1 12 6.1z"/></svg>',
  heart: '<svg class="i" viewBox="0 0 24 24"><path d="M12 21.4 10.6 20C5.4 15.4 2 12.3 2 8.5 2 5.4 4.4 3 7.5 3c1.7 0 3.4.8 4.5 2.1A6 6 0 0 1 16.5 3C19.6 3 22 5.4 22 8.5c0 3.8-3.4 6.9-8.6 11.5z"/></svg>',
  share: '<svg class="i" viewBox="0 0 24 24"><path d="M18 16a3 3 0 0 0-2.2 1l-7-4.1a3 3 0 0 0 0-1.8l7-4A3 3 0 1 0 15 5.1l-7 4.1a3 3 0 1 0 0 5.6l7 4.1A3 3 0 1 0 18 16z"/></svg>',
  list: '<svg class="i" viewBox="0 0 24 24"><path d="M3 6h12v2H3zm0 5h12v2H3zm0 5h8v2H3zm14-2v-3h2v3h3v2h-3v3h-2v-3h-3v-2z"/></svg>',
  lock: '<svg class="i" viewBox="0 0 24 24" style="width:14px;height:14px"><path d="M17 9V7A5 5 0 0 0 7 7v2H5v13h14V9zM9 7a3 3 0 0 1 6 0v2H9z"/></svg>',
  check: '<svg class="i" viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
  stats: '<svg class="i" viewBox="0 0 24 24"><path d="M4 20h4V10H4zm6 0h4V4h-4zm6 0h4v-7h-4z"/></svg>',
  play: '<svg class="i" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg class="i" viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
  next: '<svg class="i" viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>',
  prev: '<svg class="i" viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>',
  cal: '<svg class="i" viewBox="0 0 24 24"><path d="M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zM5 9h14v11H5z"/></svg>',
  user: '<svg class="i" viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-5 0-9 2.5-9 5.5V22h18v-2.5c0-3-4-5.5-9-5.5z"/></svg>',
  radar: '<svg class="i" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 10 10h-2a8 8 0 1 1-8-8zm0 4a6 6 0 1 0 6 6h-2a4 4 0 1 1-4-4zm0 4a2 2 0 1 0 2 2l6.4-6.4-1.4-1.4L12.6 10.6A2 2 0 0 0 12 10z"/></svg>',
  gift: '<svg class="i" viewBox="0 0 24 24"><path d="M20 7h-2.2A3 3 0 0 0 12 3.5 3 3 0 0 0 6.2 7H4a1 1 0 0 0-1 1v3h8V7h2v4h8V8a1 1 0 0 0-1-1zM9 7a1 1 0 1 1 1-1v1zm5 0V6a1 1 0 1 1 1 1zM4 13v7a1 1 0 0 0 1 1h6v-8zm9 8h6a1 1 0 0 0 1-1v-7h-7z"/></svg>',
  star: '<svg class="i" viewBox="0 0 24 24" style="width:14px;height:14px"><path d="M12 17.3l6.2 3.7-1.6-7 5.4-4.7-7.2-.6L12 2 9.2 8.7 2 9.3l5.4 4.7-1.6 7z"/></svg>',
  note: '<svg class="i" viewBox="0 0 24 24"><path d="M12 3v10.6A4 4 0 1 0 14 17V7h4V3z"/></svg>',
  x: '<svg class="i" viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg>'
};
const nm = m => m.title || m.t || m.name || "";
const artistOf = m => m.artist?.name || m.a || "";

let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 1800); }

/* ---------- API: Deezer (no key, loaded as script tags), MusicBrainz, Wikipedia ---------- */
const cache = new Map();
const CNAME = "tunehoney-dz-v1";
const ttlFor = path => /^\/genre/.test(path) ? 7 * 864e5 : /^\/(album|artist)\/\d+$/.test(path) ? 864e5 : /^\/artist\/\d+\/(albums|related)/.test(path) ? 864e5 : 3 * 36e5;
let jsonpN = 0;
function jsonp(url) {
  return new Promise((res, rej) => {
    const cb = "__th" + (++jsonpN) + "_" + Date.now().toString(36), s = document.createElement("script");
    const done = () => { clearTimeout(t); window[cb] = () => {}; s.remove(); };
    const t = setTimeout(() => { done(); rej(Object.assign(new Error("Deezer timeout"), { status: 0 })); }, 15000);
    window[cb] = d => { done(); res(d); };
    s.onerror = () => { done(); rej(Object.assign(new Error("Deezer unreachable"), { status: 0 })); };
    s.src = url + (url.includes("?") ? "&" : "?") + "output=jsonp&callback=" + cb;
    document.head.appendChild(s);
  });
}
// Deezer allows about 50 calls every 5 seconds: keep a few in flight and retry when it says "quota"
const dzQ = []; let dzActive = 0;
function dzPump() { while (dzActive < 6 && dzQ.length) { const [url, res, rej, tries] = dzQ.shift(); dzActive++; jsonp(url).then(d => {
  if (d && d.error) {
    if (d.error.code === 4 && tries < 4) { setTimeout(() => { dzQ.push([url, res, rej, tries + 1]); dzPump(); }, 1500 * (tries + 1)); return; }
    rej(Object.assign(new Error(d.error.message || "Deezer error"), { status: d.error.code === 800 ? 404 : d.error.code === 4 ? 429 : 500 }));
  } else res(d);
}, rej).finally(() => { dzActive--; dzPump(); }); } }
const dzFetch = url => new Promise((res, rej) => { dzQ.push([url, res, rej, 0]); dzPump(); });
async function fromCache(key, path) {
  if (!("caches" in window)) return null;
  try {
    const c = await caches.open(CNAME), hit = await c.match(key); if (!hit) return null;
    const age = Date.now() - +(hit.headers.get("x-at") || 0), data = await hit.json();
    if (age > ttlFor(path)) dzFetch(key).then(d => toCache(key, d)).catch(() => {});
    return data;
  } catch { return null; }
}
function toCache(key, data) {
  if (!("caches" in window)) return;
  caches.open(CNAME).then(c => c.put(key, new Response(JSON.stringify(data), { headers: { "content-type": "application/json", "x-at": String(Date.now()) } }))).catch(() => {});
}
function dz(path, params = {}) {
  const u = new URL("https://api.deezer.com" + path);
  for (const [k, v] of Object.entries(params)) if (v !== "" && v != null) u.searchParams.set(k, v);
  const key = u.toString();
  if (cache.has(key)) return cache.get(key);
  const pr = fromCache(key, path).then(d => d || dzFetch(key).then(d2 => { toCache(key, d2); return d2; }));
  cache.set(key, pr);
  pr.catch(() => cache.delete(key));
  return pr;
}
const soft = pr => pr.catch(() => ({ data: [] }));
const list = d => (d && d.data) || [];
// MusicBrainz: original release date and links (1 request a second is their rule)
let mbLast = 0;
async function mb(path) {
  const wait = Math.max(0, mbLast + 1100 - Date.now()); mbLast = Date.now() + wait;
  if (wait) await new Promise(r => setTimeout(r, wait));
  const key = "mb:" + path; if (cache.has(key)) return cache.get(key);
  const url = "https://musicbrainz.org/ws/2" + path + (path.includes("?") ? "&" : "?") + "fmt=json";
  const pr = (async () => {
    for (let i = 0; i < 4; i++) { // MusicBrainz answers 503 when it's busy: wait a little and ask again
      const r = await fetch(url);
      if (r.ok) return r.json();
      if (r.status !== 503 || i === 3) throw new Error("MB " + r.status);
      await new Promise(res => setTimeout(res, 1600 * (i + 1)));
    }
  })();
  cache.set(key, pr); pr.catch(() => cache.delete(key)); return pr;
}
// Wikipedia: a short description for an album or artist
async function wikiSummary(query, mustInclude) {
  const key = "wk:" + query; if (cache.has(key)) return cache.get(key);
  const pr = (async () => {
    const s = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=6&format=json&origin=*`).then(r => r.json());
    const norm = x => String(x || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
    const hits = s.query?.search || [], want = norm(mustInclude), kind = /\((band|musician|singer|rapper|group|duo|album|ep|soundtrack|[a-z ]*album|[a-z ]*band|[a-z ]*musician|[a-z ]*singer)\)/i;
    const hit = !mustInclude ? hits[0]
      : hits.find(h => norm(h.title.replace(/\s*\(.*\)$/, "")) === want && (!/\(/.test(h.title) || kind.test(h.title)))
        || hits.find(h => norm(h.title).startsWith(want) && kind.test(h.title));
    if (!hit) return null;
    const p = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.title.replace(/ /g, "_"))}`).then(r => r.ok ? r.json() : null);
    return p && p.type !== "disambiguation" && p.extract ? { title: p.title, text: p.extract, url: p.content_urls?.desktop?.page } : null;
  })().catch(() => null);
  cache.set(key, pr); return pr;
}
// start loading an album page when the pointer rests on its card
let hoverT;
document.addEventListener("pointerover", e => {
  const a = e.target.closest && e.target.closest('a[href^="#album/"]'); clearTimeout(hoverT); if (!a) return;
  hoverT = setTimeout(() => { dz(`/album/${a.getAttribute("href").slice(7)}`).catch(() => {}); }, 150);
});

/* ---------- my lists database (saved in this browser) ---------- */
// db.albums[id] = { id, t: title, a: artist, aid: artist id, p: cover id, y: year, rt: album/ep/single, n: tracks, d: seconds,
//   g: genres, lb: label, w: "to" (to listen) | "on" (on repeat) | "seen" (listened), v: 1 / -1, own: {...},
//   my: { rating, date, times, fav, fmt, notes } }
// db.tracks[id] = { id, t, a, aid, al: album title, alid, p, d, prev, at }   (songs you hearted)
let db = store.get(DBKEY, { albums: {} });
if (!db.albums) db = { albums: {} };
if (!db.lists) db.lists = {};
if (!db.tracks) db.tracks = {};
const MOV = new Map(); // id -> saved info for albums seen on screen, so buttons can save it
const remember = m => {
  if (!m || !m.id) return;
  const info = { t: m.title || m.t, a: m.artist?.name || m.a, aid: m.artist?.id || m.aid, p: m.md5_image || m.p, y: year(m.release_date) || m.y,
    rt: m.record_type || m.rt, n: m.nb_tracks ?? m.n, d: m.duration ?? m.d, g: m.genres?.data ? m.genres.data.map(g => g.name) : m.g, lb: m.label || m.lb, x: m.explicit_lyrics ?? m.x };
  const old = MOV.get(String(m.id)) || {};
  for (const k in info) if (info[k] === undefined || info[k] === null || info[k] === "" || (Array.isArray(info[k]) && !info[k].length && old[k])) delete info[k];
  MOV.set(String(m.id), Object.assign(old, info));
};
const inLists = id => Object.values(db.lists).some(l => l.ids.includes(String(id)));
const st = id => db.albums[id] || {};
const saveDb = () => store.set(DBKEY, db);
function setState(id, patch) {
  id = String(id);
  const info = MOV.get(id) || {};
  const cur = Object.assign({ id }, db.albums[id] || {}, info, patch, { at: Date.now() });
  if (cur.my && !Object.values(cur.my).some(v => v !== undefined && v !== "" && v !== 0)) delete cur.my;
  if (!cur.v && !cur.w && !cur.own && !cur.my && !inLists(id)) delete db.albums[id]; else db.albums[id] = cur;
  saveDb();
  syncButtons(id); counts();
  if (!$("#home").hidden) renderList();
}
const WMSG = { to: ["Added to To listen", "Removed from To listen"], on: ["On repeat", "Removed from On repeat"], seen: ["Marked as listened", "Unmarked as listened"] };
function act(id, a) {
  const s = st(id);
  if (a === "up" || a === "down") {
    const v = a === "up" ? 1 : -1, nv = s.v === v ? 0 : v;
    setState(id, { v: nv });
    toast(nv === 1 ? "Liked" : nv === -1 ? "Disliked" : "Rating removed");
  } else {
    const nw = s.w === a ? "" : a;
    setState(id, { w: nw });
    toast(WMSG[a][nw ? 0 : 1]);
  }
}
function pressed(id, a) { const s = st(id); return a === "up" ? s.v === 1 : a === "down" ? s.v === -1 : s.w === a; }
function syncButtons(id) {
  $$(`[data-act][data-id="${id}"]`).forEach(b => b.setAttribute("aria-pressed", pressed(id, b.dataset.act)));
  $$(`.card[data-mid="${id}"] .flag`).forEach(f => f.remove());
  const w = st(id).w;
  if (w) $$(`.card[data-mid="${id}"] .poster`).forEach(p => p.insertAdjacentHTML("beforeend", flag(w)));
}
const FLAG = { seen: "Listened", to: "To listen", on: "On repeat" };
const flag = w => w ? `<span class="flag${w === "on" ? " onf" : ""}">${FLAG[w]}</span>` : "";
function counts() {
  const all = Object.values(db.albums);
  $("#toCount").textContent = all.filter(m => m.w === "to" || m.w === "on").length;
}

/* ---------- cards ---------- */
const LABEL = { up: "Like", down: "Dislike", to: "To listen", on: "On repeat", seen: "Listened" };
const typeBadge = m => { const t = m.record_type || m.rt; return t && t !== "album" ? `<span class="badge tb">${esc(TYPE[t] || t)}</span>` : ""; };
function card(m, rmList) {
  remember(m);
  const id = m.id, t = nm(m), p = m.md5_image || m.p, a = artistOf(m), y = year(m.release_date) || m.y || "";
  const btns = ["up", "down", "to", "on", "seen"].map(k => `<button class="vb ${k}" data-act="${k}" data-id="${id}" aria-pressed="${pressed(String(id), k)}" aria-label="${LABEL[k]}" title="${LABEL[k]}">${ICON[k]}</button>`).join("");
  return `<a class="card" href="#album/${id}" data-mid="${id}"><div class="poster">${p ? `<img src="${esc(IMG(p, 500))}" alt="" loading="lazy">` : `<div class="noimg">${esc(t)}</div>`}${typeBadge(m)}${(m.explicit_lyrics ?? m.x) ? `<span class="badge ex" title="Explicit">E</span>` : ""}${flag(st(String(id)).w)}${ownOf(id) ? `<span class="ownf" title="${esc(ownLabel(ownOf(id)))}">${ICON.own}</span>` : ""}<div class="votes">${btns}</div>${rmList ? `<button class="rm" data-rm="${id}" data-list="${rmList}" aria-label="Remove from list" title="Remove from list">✕</button>` : ""}</div><h3>${esc(t)}</h3><span class="yr">${esc(a)}${a && y ? " · " : ""}${esc(y)}</span></a>`;
}
// an artist as a round photo (search results, similar artists, credits)
function artistCard(x, sub) {
  return `<a class="person artist" href="#artist/${x.id}"><div class="ph">${apic(x, 250) ? `<img src="${esc(apic(x, 250))}" alt="" loading="lazy">` : `<span class="initial">${esc((x.name || "?")[0])}</span>`}</div><div class="t"><b>${esc(x.name)}</b><small>${sub ?? (x.nb_fan ? fmtNum(x.nb_fan) + " fans" : "")}</small></div></a>`;
}
const skeletons = n => Array.from({ length: n }, () => `<div><div class="skel"></div></div>`).join("");
const errBox = e => `<div class="empty">${e && e.status === 404 ? "Not found on Deezer." : e && e.status === 429 ? "Too many requests right now. Wait a few seconds and try again." : "Couldn't load music right now. Check your internet connection and try again."}</div>`;

document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]");
  if (b) { e.preventDefault(); e.stopPropagation(); act(b.dataset.id, b.dataset.act); }
}, true);

/* ---------- songs: hearted tracks and the preview player ---------- */
// a track as we keep it
const trk = (t, al) => ({ id: t.id, t: t.title_short || t.title || t.t, v: t.title_version || "", a: t.artist?.name || t.a, aid: t.artist?.id || t.aid,
  al: (al || t.album)?.title || t.al, alid: (al || t.album)?.id || t.alid, p: (al || t.album)?.md5_image || t.p, d: t.duration ?? t.d, prev: t.preview || t.prev, x: t.explicit_lyrics ?? t.x, r: t.rank ?? t.r });
const QUEUES = new Map(); let qN = 0;
const queueKey = tracks => { const k = "q" + (++qN); QUEUES.set(k, tracks); return k; };
const hearted = id => !!db.tracks[String(id)];
function trackRows(tracks, opts = {}) {
  const k = queueKey(tracks);
  let disc = 0;
  return `<ol class="tracks${opts.compact ? " compact" : ""}" data-q="${k}">${tracks.map((t, i) => {
    let h = "";
    if (opts.discs && t.disk && t.disk !== disc) { disc = t.disk; if (opts.discs > 1) h = `<li class="disc">Disc ${disc}</li>`; }
    return h + `<li data-i="${i}"><button class="tplay" data-play="${i}" ${t.prev ? "" : "disabled"} aria-label="Play preview of ${esc(t.t)}">${ICON.play}</button>
      ${opts.num ? `<span class="tno">${t.no || i + 1}</span>` : opts.covers && t.p ? `<img class="tcov" src="${esc(IMG(t.p, 56))}" alt="" loading="lazy">` : ""}
      <span class="tn"><span>${esc(t.t)}${t.v ? ` <small class="tv">${esc(t.v)}</small>` : ""}${t.x ? ` <span class="ex sm" title="Explicit">E</span>` : ""}</span><small>${opts.noArtist ? "" : `<a href="#artist/${t.aid}">${esc(t.a)}</a>`}${opts.albums && t.alid ? `${opts.noArtist ? "" : " · "}<a href="#album/${t.alid}">${esc(t.al)}</a>` : ""}${t.feat ? ` · with ${esc(t.feat)}` : ""}</small></span>
      <a class="tlyr" href="https://genius.com/search?q=${qs(t.a + " " + t.t)}" target="_blank" rel="noopener" title="Lyrics of ${esc(t.t)} on Genius">Lyrics</a>
      <span class="tt">${mmss(t.d)}</span>
      <button class="theart" data-heart="${i}" aria-pressed="${hearted(t.id)}" aria-label="Save song" title="Save to my songs">${ICON.heart}</button></li>`;
  }).join("")}</ol>`;
}
function syncHearts(id) { $$(`.tracks li`).forEach(li => { const q = QUEUES.get(li.closest(".tracks").dataset.q), t = q && q[+li.dataset.i]; if (t && String(t.id) === String(id)) li.querySelector(".theart")?.setAttribute("aria-pressed", hearted(id)); }); }
document.addEventListener("click", e => {
  const pb = e.target.closest("[data-play]"), hb = e.target.closest("[data-heart]");
  if (!pb && !hb) return;
  const ol = (pb || hb).closest("[data-q]"), q = ol && QUEUES.get(ol.dataset.q); if (!q) return;
  e.preventDefault(); e.stopPropagation();
  if (pb) { const i = +pb.dataset.play; if (player.q === q && player.i === i && player.a) togglePlay(); else playQueue(q, i); return; }
  const t = q[+hb.dataset.heart], id = String(t.id);
  if (db.tracks[id]) { delete db.tracks[id]; toast("Removed from your songs"); }
  else { db.tracks[id] = Object.assign({}, t, { at: Date.now() }); toast("Saved to your songs"); window.honeyTrack?.("song_saved"); }
  saveDb(); syncHearts(id); renderTabsIfHome();
}, true);
function renderTabsIfHome() { if (!$("#home").hidden && typeof renderTabs === "function") { renderTabs(); if (tab === "songs") renderList(); } }

const player = { a: null, q: null, i: 0 };
function playQueue(q, i) {
  stopAudio(true);
  player.q = q; player.i = i;
  const t = q[i]; if (!t) return;
  const start = src => {
    const a = new Audio(src); player.a = a; a.volume = .85;
    a.play().catch(() => {});
    a.onended = () => { if (player.a === a) next(1); };
    a.onerror = async () => {
      if (player.a !== a || a.dataset.retried) return;
      try { const fresh = await dz(`/track/${t.id}`); if (fresh.preview && fresh.preview !== src) { t.prev = fresh.preview; if (db.tracks[t.id]) { db.tracks[t.id].prev = fresh.preview; saveDb(); } const b = new Audio(fresh.preview); b.dataset.retried = 1; player.a = b; b.onended = a.onended; b.play().catch(() => {}); b.ontimeupdate = progress; return; } } catch {}
      toast("This preview isn't available");
    };
    a.ontimeupdate = progress;
  };
  if (!t.prev) { dz(`/track/${t.id}`).then(f => { t.prev = f.preview; if (t.prev) start(t.prev); else toast("No preview for this song"); }).catch(() => toast("No preview for this song")); }
  else start(t.prev);
  showBar(); markPlaying();
}
function next(d) {
  const q = player.q; if (!q) return;
  let i = player.i + d;
  while (q[i] && !q[i].prev && !q[i].id) i += d;
  if (i < 0 || i >= q.length) { stopAudio(); return; }
  playQueue(q, i);
}
function togglePlay() { const a = player.a; if (!a) return; if (a.paused) a.play().catch(() => {}); else a.pause(); showBar(); markPlaying(); }
function stopAudio(keepBar) {
  if (player.a) { player.a.pause(); player.a.onended = null; player.a = null; }
  if (!keepBar) { player.q = null; const b = $("#playerBar"); if (b) b.hidden = true; }
  markPlaying();
}
function progress() { const a = player.a, bar = $("#pbProg"); if (a && bar && a.duration) bar.style.width = (a.currentTime / a.duration * 100) + "%"; }
function markPlaying() {
  $$(".tplay.on").forEach(x => { x.classList.remove("on"); x.innerHTML = ICON.play; });
  if (!player.q || !player.a) return;
  const playing = !player.a.paused;
  $$(".tracks").forEach(ol => { if (QUEUES.get(ol.dataset.q) === player.q) { const b = ol.querySelector(`[data-play="${player.i}"]`); if (b && playing) { b.classList.add("on"); b.innerHTML = ICON.pause; } } });
}
function showBar() {
  const t = player.q && player.q[player.i]; if (!t) return;
  let bar = $("#playerBar");
  if (!bar) { bar = document.createElement("div"); bar.id = "playerBar"; bar.className = "playerbar"; document.body.appendChild(bar); }
  const paused = !player.a || player.a.paused;
  bar.innerHTML = `${t.p ? `<a href="#album/${t.alid}"><img src="${esc(IMG(t.p, 120))}" alt=""></a>` : ""}<span class="pbt"><b>${esc(t.t)}</b><small>${esc(t.a)} · 30-second preview</small><span class="pbprog"><i id="pbProg"></i></span></span>
    <button class="pbb" id="pbPrev" aria-label="Previous">${ICON.prev}</button><button class="pbb main" id="pbPlay" aria-label="${paused ? "Play" : "Pause"}">${paused ? ICON.play : ICON.pause}</button><button class="pbb" id="pbNext" aria-label="Next">${ICON.next}</button><button class="pbb" id="pbClose" aria-label="Close player">${ICON.x}</button>`;
  bar.hidden = false;
  $("#pbPrev").onclick = () => next(-1); $("#pbNext").onclick = () => next(1); $("#pbPlay").onclick = togglePlay; $("#pbClose").onclick = () => stopAudio();
  if (player.a) { player.a.onplay = () => { showBar(); markPlaying(); }; player.a.onpause = () => { showBar(); markPlaying(); }; }
}
document.addEventListener("keydown", e => { if (e.code === "Space" && player.a && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement?.tagName)) { e.preventDefault(); togglePlay(); } });

/* ---------- genres (Deezer) ---------- */
let GENRES = [];
const GENRE_LIST = [[132, "Pop"], [116, "Rap/Hip Hop"], [152, "Rock"], [113, "Dance"], [165, "R&B"], [85, "Alternative"], [106, "Electro"], [466, "Folk"], [144, "Reggae"], [129, "Jazz"], [98, "Classical"], [173, "Films/Games"], [464, "Metal"], [169, "Soul & Funk"], [2, "African Music"], [16, "Asian Music"], [153, "Blues"], [75, "Brazilian Music"], [81, "Indian Music"], [95, "Kids"], [197, "Latin Music"], [84, "Country"]];
const gName = id => (GENRES.find(g => String(g.id) === String(id)) || {}).name || "";

/* ---------- hero: the albums at the top of the charts ---------- */
let heroTimer;
async function loadHero() {
  const rail = $("#heroRail");
  try {
    const d = await dz("/chart/0/albums", { limit: 10 });
    const items = list(d).filter(m => m.md5_image).slice(0, 8);
    items.forEach(remember);
    rail.innerHTML = items.map((m, i) => `<a class="slide" href="#album/${m.id}"><img class="blurbg" src="${esc(IMG(m.md5_image, 1000))}" alt="" ${i ? 'loading="lazy"' : ""}><div class="in"><img src="${esc(IMG(m.md5_image, 500))}" alt=""><div><div class="rank">#${i + 1} on the charts</div><h1 class="${m.title.length > 34 ? "xlong" : m.title.length > 18 ? "long" : ""}">${esc(m.title)}</h1><div class="facts">${[m.artist?.name, TYPE[m.record_type] || "", m.explicit_lyrics ? "Explicit" : ""].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join("")}</div><p class="hcta">${ICON.play} Open to hear the songs</p></div></div></a>`).join("");
  } catch (e) { rail.innerHTML = `<div class="slide"><div class="in solo"><div><h1>TuneHoney</h1><p>Couldn't load the charts right now.</p></div></div></div>`; }
  const step = d => { const w = rail.clientWidth, i = Math.round(rail.scrollLeft / w), n = rail.children.length; rail.scrollTo({ left: ((i + d + n) % n) * w, behavior: "smooth" }); };
  $("#heroPrev").onclick = () => step(-1);
  $("#heroNext").onclick = () => step(1);
  rail.onkeydown = e => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
  clearInterval(heroTimer);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let paused = false;
    $(".hero").onmouseenter = () => paused = true; $(".hero").onmouseleave = () => paused = false;
    heroTimer = setInterval(() => { if (!paused && !$("#home").hidden && document.visibilityState === "visible") step(1); }, 8000);
  }
}

/* ---------- discover ---------- */
let spinSrc = "pop";
/* fake slot-machine spin: flicks through covers already on the page, slowing down, then lands on the pick */
function spinReel(box) {
  if (!box || matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();
  const srcs = [...new Set([...document.querySelectorAll("#grid .poster img, .row .poster img, .card .poster img")]
    .map(i => i.currentSrc || i.src).filter(s => s && !s.startsWith("data:")))].sort(() => Math.random() - .5).slice(0, 16);
  if (srcs.length < 4) return Promise.resolve();
  srcs.forEach(s => { new Image().src = s; });
  box.classList.remove("landed"); box.classList.add("spinning");
  box.innerHTML = `<div class="spinreel"><div class="poster"><img alt=""></div></div><div><p class="small" style="margin:0">Spinning…</p><h3 class="reel-t">?</h3><div class="reel-bar"><i></i></div></div>`;
  const img = box.querySelector(".spinreel img"), fr = img.parentElement, t = box.querySelector(".reel-t");
  return (async () => {
    let d = 55;
    for (let i = 0; i < srcs.length; i++) {
      img.src = srcs[i]; fr.classList.remove("tick"); void fr.offsetWidth; fr.classList.add("tick");
      t.textContent = "?".repeat(1 + (i % 3));
      await new Promise(r => setTimeout(r, d)); d = Math.min(d * 1.17, 340);
    }
    box.classList.remove("spinning"); box.classList.add("landed");
  })();
}
async function spin() {
  window.honeyTrack?.("spin");
  const box = $("#spin"), src = isPro() ? spinSrc : "pop", lk = isPro() ? "" : " (Pro)";
  const reel = spinReel(box);
  const sel = `<label class="spinsrc">Pick from <select id="spinSrc"><option value="pop" ${src === "pop" ? "selected" : ""}>Popular albums</option><option value="to" ${src === "to" ? "selected" : ""}>My To-listen list${lk}</option><option value="fol" ${src === "fol" ? "selected" : ""}>Artists I follow${lk}</option><option value="new" ${src === "new" ? "selected" : ""}>New releases${lk}</option></select></label>`;
  try {
    let m;
    if (src === "to") {
      const pool = Object.values(db.albums).filter(x => x.w === "to");
      if (!pool.length) throw { msg: "Your To-listen list is empty. Add albums with the bookmark button first." };
      const r = pool[rnd(pool.length)];
      m = { id: +r.id, title: r.t, md5_image: r.p, artist: { id: r.aid, name: r.a }, release_date: r.y ? r.y + "-01-01" : "", record_type: r.rt };
    } else if (src === "fol") {
      const fol = Object.keys(db.people).filter(k => k.startsWith("a:"));
      if (!fol.length) throw { msg: "Follow some artists first (Follow button on an artist's page)." };
      const d = await dz(`/artist/${fol[rnd(fol.length)].slice(2)}/albums`, { limit: 50 });
      const pool = list(d).filter(x => x.record_type === "album" || !x.record_type);
      if (!pool.length) throw { msg: "No albums found. Spin again." };
      m = pool[rnd(pool.length)];
    } else {
      const g = GENRES.length ? (Math.random() < .5 ? 0 : GENRES[rnd(GENRES.length)].id) : 0;
      let pool = await (src === "new" ? newReleases(g) : topAlbums(g));
      if (!pool.length) pool = await topAlbums(0);
      if (!pool.length) throw { msg: "Nothing found. Spin again." };
      m = pool[rnd(pool.length)];
    }
    remember(m);
    await reel;
    box.innerHTML = `<a class="card" href="#album/${m.id}" data-mid="${m.id}"><div class="poster">${m.md5_image ? `<img src="${esc(IMG(m.md5_image, 500))}" alt="">` : `<div class="noimg">${esc(m.title)}</div>`}</div></a><div><p class="small" style="margin:0">Press play on</p><h3>${esc(m.title)}</h3><span class="mut">${esc(m.artist?.name || "")}${year(m.release_date) ? " · " + year(m.release_date) : ""}${TYPE[m.record_type] && m.record_type !== "album" ? " · " + TYPE[m.record_type] : ""}</span><div class="acts"><button class="btn" id="spinAgain">Spin again</button><a class="btn ghost" href="#album/${m.id}">Open album</a><button class="btn ghost" data-act="to" data-id="${m.id}" aria-pressed="${pressed(String(m.id), "to")}">${ICON.to}To listen</button></div>${sel}</div>`;
  } catch (e) { await reel; box.innerHTML = `<div class="spin-empty">${e && e.msg ? `<p class="mut">${esc(e.msg)}</p>` : errBox(e)}${sel}<div class="acts"><button class="btn" id="spinAgain">Spin again</button></div></div>`; }
  const sl = $("#spinSrc"); if (sl) sl.onchange = () => { if (sl.value !== "pop" && !isPro()) { sl.value = "pop"; return openPro("Smart spin is part of TuneHoney Pro."); } spinSrc = sl.value; spin(); };
  const ag = $("#spinAgain"); if (ag) ag.onclick = spin;
}
// moods mix the charts of two genres
const MOODS = [
  { n: "Feel-good", g: [132, 169] }, { n: "Late night", g: [165, 129] }, { n: "Workout", g: [113, 116] }, { n: "Focus", g: [98, 106] },
  { n: "Rock out", g: [152, 464] }, { n: "Chill & acoustic", g: [85, 466] }, { n: "Party", g: [113, 197] }, { n: "Movie & game scores", g: [173] }
];
let mood = 0;
async function loadMood() {
  $("#moods").innerHTML = MOODS.map((m, i) => `<button class="chip" data-mood="${i}" aria-pressed="${i === mood}">${m.n}</button>`).join("");
  const row = $("#moodRow"); row.innerHTML = skeletons(6);
  try {
    const ds = await Promise.all(MOODS[mood].g.map(g => topAlbums(g).catch(() => [])));
    const seen = new Set(), all = shuffle(ds.flat()).filter(m => !seen.has(m.id) && seen.add(m.id));
    row.innerHTML = all.slice(0, 14).map(m => card(m)).join("") || `<div class="empty">Nothing here right now.</div>`;
  } catch (e) { row.innerHTML = errBox(e); }
}
$("#moods").onclick = e => { const b = e.target.closest("[data-mood]"); if (b) { mood = +b.dataset.mood; loadMood(); } };

function loadGenreChips() {
  $("#genreChips").innerHTML = GENRES.map(g => `<button class="gchip" data-genre="${g.id}">${g.md5 ? `<img src="${esc(IMG(g.md5, 120, "misc"))}" alt="" loading="lazy">` : ""}<span>${esc(g.name)}</span></button>`).join("");
}
$("#genreChips").onclick = e => { const b = e.target.closest("[data-genre]"); if (b) { $("#fGenre").value = b.dataset.genre; $("#q").value = ""; browse(true); $("#browse").scrollIntoView(); } };

/* ---------- album pools: Deezer's album charts are short, so they're filled out with the albums of the top 100 songs ---------- */
const POOLS = new Map();
function topAlbums(g = 0) {
  const k = "top" + g; if (POOLS.has(k)) return POOLS.get(k);
  const pr = Promise.all([soft(dz(`/chart/${g}/albums`, { limit: 100 })), soft(dz(`/chart/${g}/tracks`, { limit: 100 }))]).then(([a, t]) => {
    const seen = new Set(), out = [];
    for (const x of list(a)) if (!seen.has(x.id)) { seen.add(x.id); out.push(x); }
    for (const tr of list(t)) { const al = tr.album; if (al && al.id && !seen.has(al.id) && al.md5_image) { seen.add(al.id); out.push(Object.assign({ artist: tr.artist, explicit_lyrics: tr.explicit_lyrics }, al)); } }
    return out;
  });
  POOLS.set(k, pr); pr.catch(() => POOLS.delete(k)); return pr;
}
// new releases: the latest albums, EPs and singles from the artists in the charts
function newReleases(g = 0) {
  const k = "new" + g; if (POOLS.has(k)) return POOLS.get(k);
  const pr = soft(dz(`/chart/${g}/tracks`, { limit: 100 })).then(async t => {
    const artists = [...new Map(list(t).map(tr => [tr.artist.id, tr.artist])).values()].slice(0, 40);
    const res = await Promise.all(artists.map(a => soft(dz(`/artist/${a.id}/albums`, { limit: 8 })).then(d => list(d).map(x => Object.assign({ artist: { id: a.id, name: a.name } }, x)))));
    const since = daysAgo(75), today = todayStr(), seen = new Set();
    return res.flat().filter(x => x.release_date && x.release_date >= since && x.release_date <= today && !seen.has(x.id) && seen.add(x.id)).sort((a, b) => b.release_date.localeCompare(a.release_date));
  });
  POOLS.set(k, pr); pr.catch(() => POOLS.delete(k)); return pr;
}

/* ---------- browse and search ---------- */
["#fGenre", "#fShow", "#fType", "#fFind"].forEach(s => $(s).onchange = () => browse(true));
let bPage = 0, bBusy = false, bAgain = false;
const PAGE = 30;
function filters() { return { q: $("#q").value.trim(), g: $("#fGenre").value || "0", show: $("#fShow").value, type: $("#fType").value, find: $("#fFind")?.value || "all" }; }
const typeOk = (m, t) => !t || (m.record_type || "album") === t;
async function browse(reset) {
  if (bBusy) { if (reset) bAgain = true; return; }
  bBusy = true;
  const f = filters(), grid = $("#grid"), more = $("#loadMore");
  if (reset) { bPage = 0; grid.style.minHeight = grid.offsetHeight + "px"; grid.innerHTML = skeletons(12); }
  try {
    let items = [], total = 0, hasMore = false;
    if (f.q) {
      const first = bPage === 0, mode = f.find, nrm = x => String(x || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim(), qn = nrm(f.q);
      if (first) { $("#searchPeople").innerHTML = ""; $("#searchSongs").innerHTML = ""; }
      if (mode === "track") {
        // songs only: full list, 30 a page
        const tr = await dz("/search/track", { q: f.q, index: bPage * PAGE, limit: PAGE });
        const songs = list(tr).map(t => trk(t)); total = tr.total || songs.length; hasMore = !!tr.next;
        $("#browseTitle").textContent = "Songs";
        if (first) $("#count").innerHTML = `<span>${fmtNum(total)}</span> songs for “${esc(f.q)}”`;
        const html = songs.length ? `<div class="gwide">${trackRows(songs, { covers: true, albums: true })}</div>` : `<div class="empty">No songs found.</div>`;
        if (reset) grid.innerHTML = html; else grid.insertAdjacentHTML("beforeend", html);
        more.hidden = !hasMore || bPage >= 20; grid.style.minHeight = ""; bBusy = false; if (bAgain) { bAgain = false; browse(true); }
        return;
      }
      if (mode === "artist") {
        const ar = await dz("/search/artist", { q: f.q, index: bPage * PAGE, limit: PAGE });
        const arts = list(ar); total = ar.total || arts.length; hasMore = !!ar.next;
        $("#browseTitle").textContent = "Artists";
        if (first) $("#count").innerHTML = `<span>${fmtNum(total)}</span> artists for “${esc(f.q)}”`;
        const html = arts.length ? `<div class="gwide"><div class="cast speople wrapall">${arts.map(a => artistCard(a, `${fmtNum(a.nb_album)} albums · ${fmtNum(a.nb_fan)} fans`)).join("")}</div></div>` : `<div class="empty">No artists found.</div>`;
        if (reset) grid.innerHTML = html; else grid.insertAdjacentHTML("beforeend", html);
        more.hidden = !hasMore || bPage >= 20; grid.style.minHeight = ""; bBusy = false; if (bAgain) { bAgain = false; browse(true); }
        return;
      }
      const [al, ar, tr] = await Promise.all([dz("/search/album", { q: f.q, index: bPage * PAGE, limit: PAGE }),
        first && mode === "all" ? soft(dz("/search/artist", { q: f.q, limit: 8 })) : null, first && mode === "all" ? soft(dz("/search/track", { q: f.q, limit: 10 })) : null]);
      items = list(al); total = al.total || items.length; hasMore = !!al.next;
      if (first && mode === "all") {
        const artists = list(ar).filter(a => a.nb_fan > 50 || nrm(a.name) === qn), tracks = list(tr), albums = items;
        // the best match, whatever kind it is: an exact name wins (artist, then song, then album);
        // otherwise the most popular of the first song and the first artist
        const exA = artists.find(a => nrm(a.name) === qn), exT = tracks.find(t => nrm(t.title_short || t.title) === qn), exL = albums.find(x => nrm(x.title.replace(/\s*[\(\[].*$/, "")) === qn);
        let top = exA && (!exT || exA.nb_fan > 20000 || nrm(exT.artist?.name) === qn) ? { k: "artist", v: exA }
          : exL && (exL.record_type || "album") === "album" && albums.indexOf(exL) < 3 && !tracks.some(t => nrm(t.title_short || t.title) === qn && t.artist?.id === exL.artist?.id && t.album?.id !== exL.id) ? { k: "album", v: exL }
          : exT ? { k: "song", v: exT } : exL ? { k: "album", v: exL }
          : tracks[0] && (!artists[0] || (tracks[0].rank || 0) > 300000) ? { k: "song", v: tracks[0] } : artists[0] ? { k: "artist", v: artists[0] } : albums[0] ? { k: "album", v: albums[0] } : null;
        const topHtml = !top ? "" : top.k === "artist"
          ? `<a class="topres" href="#artist/${top.v.id}"><img class="round" src="${esc(apic(top.v, 250))}" alt=""><span><small>Artist</small><b>${esc(top.v.name)}</b><em>${fmtNum(top.v.nb_album)} albums · ${fmtNum(top.v.nb_fan)} fans</em></span></a>`
          : top.k === "album"
          ? `<a class="topres" href="#album/${top.v.id}"><img src="${esc(IMG(top.v.md5_image, 250))}" alt=""><span><small>Album</small><b>${esc(top.v.title)}</b><em>${esc(top.v.artist?.name || "")}</em></span></a>`
          : `<div class="topres song"><img src="${esc(IMG(top.v.album?.md5_image, 250))}" alt=""><span><small>Song</small><b>${esc(top.v.title_short || top.v.title)}</b><em><a href="#artist/${top.v.artist?.id}">${esc(top.v.artist?.name || "")}</a> · <a href="#album/${top.v.album?.id}">${esc(top.v.album?.title || "")}</a></em></span>${trackRows([trk(top.v)], { compact: true, noArtist: true }).replace('<ol class="tracks compact"', '<ol class="tracks compact onlyplay"')}</div>`;
        const songs = tracks.map(t => trk(t));
        $("#searchSongs").innerHTML = `<div class="sres">${topHtml ? `<div><h3 class="subh">Top result</h3>${topHtml}</div>` : ""}${songs.length ? `<div><h3 class="subh">Songs <button class="linkbtn" data-find="track">See all</button></h3>${trackRows(songs.slice(0, 5), { covers: true, albums: true, compact: true })}</div>` : ""}</div>`;
        $("#searchPeople").innerHTML = artists.length ? `<h3 class="subh">Artists <button class="linkbtn" data-find="artist">See all</button></h3><div class="cast speople">${artists.slice(0, 8).map(a => artistCard(a, `${fmtNum(a.nb_album)} albums · ${fmtNum(a.nb_fan)} fans`)).join("")}</div>` : "";
        // when the top result is an artist, their own albums come first
        if (top?.k === "artist") {
          const byArtist = list(await soft(dz(`/artist/${top.v.id}/albums`, { limit: 24 }))).map(x => Object.assign({ artist: { id: top.v.id, name: top.v.name } }, x));
          const ids = new Set(byArtist.map(x => x.id));
          items = [...byArtist.filter(x => x.record_type === "album"), ...items.filter(x => !ids.has(x.id))];
        }
        $("#browseTitle").textContent = "Search results";
        $("#count").innerHTML = `Albums: <span>${fmtNum(total)}</span> for “${esc(f.q)}” <button class="linkbtn" data-find="album">albums only</button>`;
      } else if (first) {
        $("#browseTitle").textContent = "Albums";
        $("#count").innerHTML = `<span>${fmtNum(total)}</span> albums for “${esc(f.q)}”`;
      }
    } else {
      $("#searchPeople").innerHTML = ""; $("#searchSongs").innerHTML = "";
      const all = await (f.show === "new" ? newReleases(f.g) : topAlbums(f.g));
      items = all.slice(bPage * PAGE, (bPage + 1) * PAGE); total = all.length; hasMore = (bPage + 1) * PAGE < all.length;
      const gn = f.g !== "0" ? gName(f.g) + " " : "";
      $("#browseTitle").textContent = f.show === "new" ? `New ${gn}releases` : `Top ${gn}albums`;
      $("#count").innerHTML = f.show === "new" ? `<span>${fmtNum(total)}</span> new releases from the artists in the ${esc(gn.trim() ? gn.trim() + " " : "")}charts, newest first` : `<span>${fmtNum(total)}</span> of the most played ${esc(gn.trim() ? gn.trim() + " " : "")}albums right now`;
    }
    const shown = advClient(items.filter(m => typeOk(m, f.type)));
    const html = shown.map((m, i) => card(m) + ((i + 1) % 12 === 0 ? `<div class="adtile" data-ad="grid"></div>` : "")).join("");
    if (reset) grid.innerHTML = html || `<div class="empty">Nothing matches. Try other filters.</div>`;
    else grid.insertAdjacentHTML("beforeend", html);
    more.hidden = !hasMore || bPage >= 20;
    fillAds();
  } catch (e) { if (reset) grid.innerHTML = errBox(e); }
  grid.style.minHeight = "";
  bBusy = false;
  if (bAgain) { bAgain = false; browse(true); }
}
$("#loadMore").onclick = () => { bPage++; browse(false); };
document.addEventListener("click", e => { const b = e.target.closest?.("[data-find]"); if (!b || !$("#fFind")) return; $("#fFind").value = b.dataset.find; browse(true); $("#browse").scrollIntoView({ behavior: "smooth" }); });
let qT, qScrolled = false;
$("#q").oninput = () => {
  clearTimeout(qT);
  if (!qScrolled && $("#q").value.trim()) {
    qScrolled = true;
    if (/^#(album|artist|list)\//.test(location.hash)) go("browse");
    else { const r = $("#browse").getBoundingClientRect(); if (r.top > innerHeight * .6 || r.bottom < 0) $("#browse").scrollIntoView({ behavior: "smooth" }); }
  }
  if (!$("#q").value.trim()) qScrolled = false;
  qT = setTimeout(() => browse(true), 400);
};
$("#searchForm").onsubmit = e => { e.preventDefault(); clearTimeout(qT); go("browse"); browse(true); };

/* ---------- my lists ---------- */
let tab = "to";
const BASE_TABS = [["to", "To listen"], ["on", "On repeat"], ["seen", "Listened"], ["songs", "Songs"], ["up", "Liked"], ["down", "Disliked"], ["own", "Owned"]];
const TAB_ICON = { songs: "heart" };
const SPECIAL = { diary: ["Diary", "cal", () => diaryHTML()], people: ["Following", "user", () => peopleHTML()], radar: ["Release radar", "radar", () => radarHTML()], stats: ["My stats", "stats", () => statsHTML()], wrapped: ["Wrapped", "gift", () => wrappedHTML()] };
function renderTabs() {
  const all = Object.values(db.albums);
  const n = { to: 0, on: 0, seen: 0, songs: Object.keys(db.tracks).length, up: all.filter(m => m.v === 1).length, down: all.filter(m => m.v === -1).length, own: all.filter(m => m.own).length };
  all.forEach(m => { if (m.w in n) n[m.w]++; });
  const lock = isPro() ? "" : `<span class="protag">${ICON.lock}PRO</span>`;
  $("#tabs").innerHTML = BASE_TABS.map(([k, l]) => `<button class="chip" data-tab="${k}" aria-pressed="${tab === k}">${ICON[TAB_ICON[k] || k] || ""}${l} <b>${n[k]}</b></button>`).join("")
    + Object.entries(db.lists).sort((x, y) => x[1].at - y[1].at).map(([k, l]) => `<button class="chip" data-tab="L:${k}" aria-pressed="${tab === "L:" + k}">${ICON.list}${esc(l.name)} <b>${l.ids.length}</b></button>`).join("")
    + `<button class="chip ghostchip" data-newlist>+ New list ${lock}</button>`
    + `<span class="tabsep"></span>` + Object.entries(SPECIAL).map(([k, [l, ic]]) => `<button class="chip" data-tab="${k}" aria-pressed="${tab === k}">${ICON[ic]}${l} ${lock}</button>`).join("");
}
$("#tabs").onclick = e => {
  if (e.target.closest("[data-newlist]")) { if (!isPro()) return openPro("Custom lists are part of TuneHoney Pro."); return openListModal(null); }
  const b = e.target.closest("[data-tab]"); if (!b) return;
  if (b.dataset.tab === "own" && !isPro()) return openPro("Your owned collection is part of TuneHoney Pro.");
  if (SPECIAL[b.dataset.tab] && !isPro()) return openPro(`${SPECIAL[b.dataset.tab][0]} is part of TuneHoney Pro.`);
  tab = b.dataset.tab; renderList();
};
function renderList() {
  if (tab.startsWith("L:") && !db.lists[tab.slice(2)]) tab = "to";
  if ((SPECIAL[tab] || tab.startsWith("L:") || tab === "own") && !isPro()) tab = "to";
  renderTabs(); counts();
  const grid = $("#listGrid"), sb = $("#statsBox"), tools = $("#listTools");
  tools.innerHTML = ""; sb.hidden = !SPECIAL[tab] && tab !== "songs"; grid.hidden = !!SPECIAL[tab] || tab === "songs";
  if (SPECIAL[tab]) { sb.innerHTML = SPECIAL[tab][2](); if (tab === "wrapped") wireWrapped(); return; }
  if (tab === "songs") {
    const songs = Object.values(db.tracks).sort((a, b) => b.at - a.at);
    tools.innerHTML = songs.length ? `<div class="ltools"><span class="mut">${songs.length} songs · ${hm(songs.reduce((a, t) => a + (t.d || 0), 0))}</span><button class="btn ghost" id="playSongs">${ICON.play}Play previews</button><button class="btn ghost" id="shuffleSongs">Shuffle</button></div>` : "";
    sb.innerHTML = songs.length ? trackRows(songs, { covers: true, albums: true }) : `<div class="empty">No saved songs yet. Press the heart next to any song to keep it here.</div>`;
    const ps = $("#playSongs"); if (ps) ps.onclick = () => playQueue(QUEUES.get($("#statsBox .tracks").dataset.q), 0);
    const sh = $("#shuffleSongs"); if (sh) sh.onclick = () => playQueue(shuffle(songs), 0);
    return;
  }
  const lock = isPro() ? "" : ` <span class="protag">${ICON.lock}PRO</span>`;
  let all, empty, rm = null, name;
  if (tab.startsWith("L:")) {
    const L = db.lists[tab.slice(2)]; rm = tab.slice(2); name = L.name;
    all = L.ids.map(id => db.albums[id]).filter(Boolean);
    empty = "This list is empty. Open any album and press “Add to list”.";
    tools.innerHTML = `<div class="ltools"><span class="mut">${all.length} albums</span><button class="btn ghost" id="shareList">${ICON.share}Share list</button><button class="btn ghost" id="renameList">Rename</button><button class="btn ghost danger" id="delList">Delete list</button></div>`;
    $("#renameList").onclick = () => openListModal(null, rm);
    $("#delList").onclick = e => { const b = e.currentTarget; if (b.dataset.sure) { const ids = L.ids; delete db.lists[rm]; ids.forEach(id => setState(id, {})); saveDb(); tab = "to"; renderList(); toast("List deleted"); } else { b.dataset.sure = 1; b.textContent = "Click again to delete"; } };
  } else {
    name = BASE_TABS.find(t => t[0] === tab)[1];
    all = Object.values(db.albums).filter(m => tab === "own" ? !!m.own : tab === "up" ? m.v === 1 : tab === "down" ? m.v === -1 : m.w === tab).sort((a, b) => b.at - a.at);
    empty = { own: "Nothing in your collection yet. Open an album and press “Owned?” to add it with the format you own it on (vinyl, CD, cassette…).", to: "Nothing to listen to yet. Press the bookmark on any album to add it here.", on: "Nothing on repeat. Press the headphones on an album you can't stop playing.", seen: "No listened albums yet. Press the record button on an album you've heard.", up: "No liked albums yet.", down: "No disliked albums yet." }[tab];
    const mins = all.reduce((a, m) => a + (m.d || 0), 0);
    tools.innerHTML = all.length ? `<div class="ltools"><span class="mut">${all.length} albums${mins ? ` · ${hm(mins)} of music` : ""}</span><button class="btn ghost" id="shareList">${ICON.share}Share list${lock}</button></div>` : "";
  }
  const sh = $("#shareList"); if (sh) sh.onclick = () => shareListLink(name, all.map(m => m.id));
  grid.innerHTML = all.length ? all.map(m => card(m, rm)).join("") : `<div class="empty">${empty}</div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-rm]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const L = db.lists[b.dataset.list]; if (!L) return;
  L.ids = L.ids.filter(x => x !== b.dataset.rm); saveDb(); setState(b.dataset.rm, {}); toast(`Removed from ${L.name}`);
}, true);

/* custom lists modal (Pro) */
let lmMovie = null;
function openListModal(albumId, renameId) {
  lmMovie = albumId ? String(albumId) : null;
  const box = $("#listBox"), lists = Object.entries(db.lists).sort((x, y) => x[1].at - y[1].at);
  if (renameId) {
    box.innerHTML = `<button class="x" data-close aria-label="Close">✕</button><h2 class="mh">Rename list</h2><form id="lmForm" class="lmform"><input id="lmName" maxlength="40" required value="${esc(db.lists[renameId].name)}" aria-label="List name"><button class="btn">Save</button></form>`;
    $("#lmForm").onsubmit = e => { e.preventDefault(); db.lists[renameId].name = $("#lmName").value.trim() || db.lists[renameId].name; saveDb(); $("#listModal").hidden = true; renderList(); };
  } else {
    const info = lmMovie ? (MOV.get(lmMovie) || db.albums[lmMovie] || {}) : null;
    box.innerHTML = `<button class="x" data-close aria-label="Close">✕</button><h2 class="mh">${lmMovie ? "Add “" + esc(info.t || "album") + "” to a list" : "New list"}</h2>
      ${lmMovie ? (lists.length ? `<div class="lmlist">${lists.map(([k, l]) => `<label class="lmrow"><input type="checkbox" data-lk="${k}" ${l.ids.includes(lmMovie) ? "checked" : ""}><span>${esc(l.name)}</span><small>${l.ids.length}</small></label>`).join("")}</div>` : `<p class="mut">You have no lists yet. Make your first one:</p>`) : ""}
      <form id="lmForm" class="lmform"><input id="lmName" maxlength="40" required placeholder="List name, e.g. Desert island albums" aria-label="New list name"><button class="btn">${lmMovie ? "Create and add" : "Create list"}</button></form>`;
    $$("[data-lk]", box).forEach(c => c.onchange = () => {
      const L = db.lists[c.dataset.lk];
      L.ids = c.checked ? [...new Set([...L.ids, lmMovie])] : L.ids.filter(x => x !== lmMovie);
      saveDb(); setState(lmMovie, {}); toast(c.checked ? `Added to ${L.name}` : `Removed from ${L.name}`);
    });
    $("#lmForm").onsubmit = e => {
      e.preventDefault();
      const name = $("#lmName").value.trim(); if (!name) return;
      const k = "l" + Date.now().toString(36);
      db.lists[k] = { name, ids: lmMovie ? [lmMovie] : [], at: Date.now() };
      saveDb();
      if (lmMovie) { setState(lmMovie, {}); toast(`Added to ${name}`); openListModal(lmMovie); }
      else { $("#listModal").hidden = true; tab = "L:" + k; renderList(); toast("List created"); }
    };
  }
  $("#listModal").hidden = false; setTimeout(() => $("#lmName")?.focus(), 30);
}

/* stats (Pro) */
const timesOf = m => 1 + (+(m.my?.times || 0));
const countBy = (arr, f) => { const c = {}; arr.forEach(m => [].concat(f(m) || []).forEach(k => { if (k) c[k] = (c[k] || 0) + 1; })); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
const bars = rows => { const max = Math.max(1, ...rows.map(r => r[1])); return rows.length ? rows.map(([k, v]) => `<div class="sbar"><span>${esc(k)}</span><div class="track"><i style="width:${v / max * 100}%"></i></div><b>${v}</b></div>`).join("") : `<p class="mut">Mark albums as listened or on repeat to see this.</p>`; };
function statsHTML() {
  const all = Object.values(db.albums), heard = all.filter(m => m.w === "seen" || m.w === "on");
  const secs = heard.reduce((a, m) => a + (m.d || 0) * timesOf(m), 0);
  const ratings = heard.filter(m => m.my?.rating).map(m => m.my.rating);
  const liked = all.filter(m => m.v === 1), favG = countBy(liked, m => m.g)[0], owned = all.filter(m => m.own);
  return `<div class="stats">
    <div class="kpis">
      <div class="kpi"><b>${fmtNum(Math.round(secs / 3600))}<small>h</small></b><span>of albums listened (with repeats)</span></div>
      <div class="kpi"><b>${all.filter(m => m.w === "seen").length}<small> / ${all.filter(m => m.w === "on").length}</small></b><span>listened / on repeat</span></div>
      <div class="kpi"><b>${all.filter(m => m.w === "to").length}</b><span>waiting in To listen</span></div>
      <div class="kpi"><b>${Object.keys(db.tracks).length}</b><span>saved songs</span></div>
      <div class="kpi"><b>${owned.length}</b><span>albums you own</span></div>
      <div class="kpi"><b>${ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : "–"}</b><span>your average rating</span></div>
      <div class="kpi"><b>${liked.length}<small> / ${all.filter(m => m.v === -1).length}</small></b><span>liked / disliked</span></div>
      <div class="kpi"><b class="sm">${favG ? esc(favG[0]) : "–"}</b><span>genre you like most</span></div>
    </div>
    <div class="two"><div><h3>Artists you play most</h3>${bars(countBy(heard, m => m.a).slice(0, 8))}</div><div><h3>Top genres</h3>${bars(countBy(heard, m => m.g).slice(0, 8))}</div></div>
    <div class="two"><div><h3>Music by decade</h3>${bars(countBy(heard, m => m.y ? m.y.slice(0, 3) + "0s" : "").slice(0, 8))}</div><div><h3>Your collection by format</h3>${bars(countBy(owned, m => [...(m.own.p || []), ...(m.own.s || [])]).slice(0, 8))}</div></div>
    <p class="small">Genres and lengths are saved when you open an album page. Log how many times you've listened in each album's diary.</p>
  </div>`;
}
$("#csvBtn").onclick = () => exportCSV();
$("#csvLbl").onclick = e => { if (!isPro()) { e.preventDefault(); openPro("Importing your music is part of TuneHoney Pro."); } };
$("#csvFile").onchange = e => { const f = e.target.files[0]; if (f) importCSV(f); e.target.value = ""; };
$("#exportBtn").onclick = () => download(new Blob([JSON.stringify(db, null, 2)], { type: "application/json" }), `tunehoney-lists-${todayStr()}.json`);
$("#importFile").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data.albums) throw 0;
    Object.assign(db.albums, data.albums); Object.assign(db.tracks, data.tracks || {});
    for (const [k, l] of Object.entries(data.lists || {})) db.lists[k] = db.lists[k] ? { ...db.lists[k], ids: [...new Set([...db.lists[k].ids, ...l.ids])] } : l;
    Object.assign(db.people, data.people || {});
    saveDb(); counts(); renderList(); toast("Lists imported");
  } catch { toast("That file isn't a TuneHoney backup"); }
  e.target.value = "";
};
function download(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }

/* ---------- album page ---------- */
let curMovie = null; // the album (or artist) open right now
const qs = s => encodeURIComponent(s);
function listenLinks(q, dzUrl) {
  const L = [["Spotify", `https://open.spotify.com/search/${qs(q)}`, "#1db954"], ["Apple Music", `https://music.apple.com/search?term=${qs(q)}`, "#fa2d48"], ["YouTube Music", `https://music.youtube.com/search?q=${qs(q)}`, "#ff0000"],
    ["Deezer", dzUrl || `https://www.deezer.com/search/${qs(q)}`, "#a238ff"], ["Tidal", `https://listen.tidal.com/search?q=${qs(q)}`, "#111"], ["Amazon Music", `https://music.amazon.com/search/${qs(q)}`, "#25d1da"], ["SoundCloud", `https://soundcloud.com/search?q=${qs(q)}`, "#ff5500"]];
  return `<div class="provs">${L.map(([n, u, c]) => `<a class="prov" href="${esc(u)}" target="_blank" rel="noopener"><span class="sico" style="--sc:${c}">${esc(n[0])}</span>${esc(n)}</a>`).join("")}</div>`;
}
// lyrics are licensed, so TuneHoney links to the sites that have the rights instead of copying them
function lyricsLinks(q) {
  const L = [["Genius", `https://genius.com/search?q=${qs(q)}`, "#ffff64"], ["Musixmatch", `https://www.musixmatch.com/search?query=${qs(q)}`, "#ff6050"]];
  return `<div class="provs">${L.map(([n, u, c]) => `<a class="prov sm" href="${esc(u)}" target="_blank" rel="noopener"><span class="sico" style="--sc:${c};color:#111">${esc(n[0])}</span>${esc(n)}</a>`).join("")}</div>`;
}
function buyLinks(q) {
  const L = [["Bandcamp", `https://bandcamp.com/search?q=${qs(q)}`, "#1da0c3"], ["Discogs (vinyl, CD, cassette)", `https://www.discogs.com/search/?q=${qs(q)}&type=all`, "#333"], ["Amazon", `https://www.amazon.com/s?k=${qs(q + " vinyl")}`, "#ff9900"], ["eBay", `https://www.ebay.com/sch/i.html?_nkw=${qs(q + " vinyl")}`, "#0064d2"]];
  return `<div class="provs">${L.map(([n, u, c]) => `<a class="prov sm" href="${esc(u)}" target="_blank" rel="noopener"><span class="sico" style="--sc:${c}">${esc(n[0])}</span>${esc(n)}</a>`).join("")}</div>`;
}
async function showAlbum(id) {
  const pg = $("#moviePage");
  pg.innerHTML = `<div class="mhero"><div class="in"><div class="skel"></div><div><h1>Loading…</h1></div></div></div>`;
  window.scrollTo(0, 0);
  let m;
  try { m = await dz(`/album/${id}`); }
  catch (e) { pg.innerHTML = `<div class="sec">${errBox(e)}<p><a class="btn" href="#">Back to TuneHoney</a></p></div>`; return; }
  curMovie = m; remember(m);
  if (db.albums[m.id]) { Object.assign(db.albums[m.id], MOV.get(String(m.id))); saveDb(); }
  const art = m.artist || {}, ttl = m.title, yr = year(m.release_date);
  document.title = `${ttl} by ${art.name} (${yr}) · TuneHoney`;
  const tracks = list(m.tracks).map(t => Object.assign(trk(t, m), { disk: t.disk_number, no: t.track_position }));
  const discs = new Set(tracks.map(t => t.disk).filter(Boolean)).size;
  const others = (m.contributors || []).filter(c => c.id !== art.id);
  const voteBtns = ["up", "down", "to", "on", "seen"].map(a => `<button class="btn ghost ${a}" data-act="${a}" data-id="${m.id}" aria-pressed="${pressed(String(m.id), a)}">${ICON[a]}${LABEL[a]}</button>`).join("");
  const q = `${art.name} ${ttl}`;
  pg.innerHTML = `
  <section class="mhero album-hero">${m.md5_image ? `<img class="bd" src="${esc(IMG(m.md5_image, 1000))}" alt="">` : ""}
    <div class="in">
      <div class="poster">${m.md5_image ? `<img src="${esc(IMG(m.md5_image, 1000))}" alt="${esc(ttl)} cover">` : `<div class="noimg">${esc(ttl)}</div>`}</div>
      <div>
        <a class="back" href="#">‹ Back to all music</a>
        <p class="kind">${esc(TYPE[m.record_type] || "Album")}</p>
        <h1 class="${ttl.length > 40 ? "xlong" : ttl.length > 22 ? "long" : ""}">${esc(ttl)}</h1>
        <p class="byline">by <a href="#artist/${art.id}"><b>${esc(art.name)}</b></a>${others.length ? ` <span class="mut">with ${others.slice(0, 3).map(c => `<a href="#artist/${c.id}">${esc(c.name)}</a>`).join(", ")}</span>` : ""}</p>
        <div class="facts">${[m.release_date ? (m.release_date > todayStr() ? "Coming " : "") + longDate(m.release_date) : "", `${m.nb_tracks} ${m.nb_tracks === 1 ? "song" : "songs"}`, m.duration ? hm(m.duration) : "", m.label, m.explicit_lyrics ? "Explicit" : ""].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join("")}<span id="origYear" hidden></span></div>
        <div class="tags">${list(m.genres).map(g => `<a class="tag" href="#" data-genre-go="${g.id}">${esc(g.name)}</a>`).join("")}</div>
        <div class="overview" id="ovw"></div>
        <div class="myvote">${voteBtns}<button class="btn ghost" id="addList">${ICON.list}Add to list${isPro() ? "" : ` <span class="protag">${ICON.lock}PRO</span>`}</button>${ownBtn(m.id, [])}<button class="btn" id="shareBtn">${ICON.share}Share</button></div>
        <div class="myvote"><button class="btn" id="playAll" ${tracks.some(t => t.prev) ? "" : "disabled"}>${ICON.play}Play previews</button></div>
      </div>
    </div>
  </section>

  <section class="sec" id="myDiary"></section>

  <div id="dykBox">${dykSection(m)}</div>

  <section class="sec"><h2>Songs</h2>${tracks.length ? trackRows(tracks, { num: true, discs, noArtist: !others.length && tracks.every(t => t.aid === art.id) }) : `<div class="empty">No song list on Deezer yet.</div>`}
    <p class="small">30-second previews from Deezer. Press the heart to save a song.</p></section>

  <section class="sec two">
    <div><h2>Listen</h2>${listenLinks(q, m.link)}<h2 class="h2sm">Lyrics</h2>${lyricsLinks(q)}</div>
    <div><h2>Buy</h2>${buyLinks(q)}<p class="small">Buttons open each store's search for this album.</p></div>
  </section>

  <div class="sec"><div class="adband" data-ad="movie"></div></div>

  <section class="sec"><h2>Ratings &amp; reviews</h2><div class="scores">${albumScores(m, q)}</div></section>

  <section class="sec" id="discuss" data-key="album:${m.id}" data-title="${esc(m.title)}"></section>

  <section class="sec" id="credits" ${others.length ? "" : "hidden"}><h2>Artists on this album</h2><div class="cast">${[art, ...others].map(c => artistCard(c, c.role === "Main" || c.id === art.id ? "Main artist" : "Featured")).join("")}</div></section>

  <section class="sec" id="moreSec" hidden><h2>More from ${esc(art.name)}</h2><div class="row" id="moreRow"></div></section>

  <section class="sec" id="simSec" hidden><h2>Fans also like</h2><div class="cast" id="simRow"></div></section>

  <section class="sec two details"><div><h2>Details</h2><dl id="albumDetails">${albumDetails(m, null)}</dl></div><div id="wikiBox"></div></section>
  <div class="pad"></div>`;
  $("#shareBtn").onclick = () => share(`${ttl} by ${art.name} on TuneHoney`);
  $("#addList").onclick = () => isPro() ? openListModal(m.id) : openPro("Custom lists are part of TuneHoney Pro.");
  $("#playAll").onclick = () => { const ol = $("#moviePage .tracks"); if (ol) playQueue(QUEUES.get(ol.dataset.q), 0); };
  fillAds(); renderDiaryBox(m, tracks);
  const live = () => curMovie === m && $("#moviePage").contains($("#albumDetails"));
  // more from the artist, and similar artists
  soft(dz(`/artist/${art.id}/albums`, { limit: 40 })).then(d => {
    if (!live()) return;
    const more = list(d).filter(x => x.id !== m.id).map(x => Object.assign({ artist: art }, x));
    const albumsFirst = [...more.filter(x => x.record_type === "album"), ...more.filter(x => x.record_type !== "album")].slice(0, 16);
    if (albumsFirst.length) { $("#moreRow").innerHTML = albumsFirst.map(x => card(x)).join(""); $("#moreSec").hidden = false; }
  });
  soft(dz(`/artist/${art.id}/related`, { limit: 12 })).then(d => { if (!live()) return; const r = list(d); if (r.length) { $("#simRow").innerHTML = r.map(x => artistCard(x)).join(""); $("#simSec").hidden = false; } });
  // original release year (MusicBrainz) and a description (Wikipedia)
  mb(`/release-group?query=${qs(`releasegroup:"${ttl.replace(/["\\]/g, "").replace(/\s*[\(\[].*?(remaster|deluxe|edition|version|anniversary).*?[\)\]]/ig, "")}" AND artist:"${art.name.replace(/["\\]/g, "")}"`)}&limit=5`).then(r => {
    if (!live()) return;
    const g = (r["release-groups"] || []).filter(x => (x.score || 0) >= 90).sort((a, b) => (a["first-release-date"] || "9999").localeCompare(b["first-release-date"] || "9999"))[0];
    if (!g) return;
    m._mb = { id: g.id, first: g["first-release-date"] || "", type: g["primary-type"] || "", sec: (g["secondary-types"] || []).join(", ") };
    $("#albumDetails").innerHTML = albumDetails(m, m._mb);
    const fy = year(m._mb.first);
    if (fy && yr && +fy < +yr) { const o = $("#origYear"); o.hidden = false; o.textContent = `First released ${fy}`; }
    $("#dykBox").innerHTML = dykSection(m);
  }).catch(() => {});
  wikiSummary(`${ttl.replace(/\s*[\(\[].*$/, "")} ${art.name} album`, ttl.replace(/\s*[\(\[].*$/, "")).then(w => {
    if (!live() || !w) return;
    const txt = w.text.length > 520 ? w.text.slice(0, 520).replace(/\s+\S*$/, "") + "…" : w.text;
    $("#ovw").innerHTML = `<p>${esc(txt)}</p>`;
    $("#wikiBox").innerHTML = `<h2>About</h2><p class="biotext">${esc(w.text)}</p><a class="small" style="color:var(--y)" href="${esc(w.url)}" target="_blank" rel="noopener">More on Wikipedia</a>`;
  });
}
function albumScores(m, q) {
  const card = (label, val, href, note) => `<a href="${esc(href)}" target="_blank" rel="noopener" class="sc"><small>${label}</small><b>${val}</b><small>${note || ""}</small></a>`;
  return [card("Deezer fans", m.fans ? fmtNum(m.fans) : "–", m.link || "https://www.deezer.com", "people saved this album"),
    card("Album of the Year", "View", `https://www.albumoftheyear.org/search/?q=${qs(q)}`, "Critics' and users' scores"),
    card("Rate Your Music", "View", `https://rateyourmusic.com/search?searchterm=${qs(q)}&searchtype=l`, "Fans' ratings and charts"),
    card("Metacritic", "View", `https://www.metacritic.com/search/${qs(m.title)}/?category=music`, "Critics' average"),
    card("Pitchfork", "View", `https://pitchfork.com/search/?query=${qs(q)}`, "Reviews"),
    card("Genius", "Lyrics", `https://genius.com/search?q=${qs(q)}`, "Lyrics and meanings")].join("");
}
function albumDetails(m, mbx) {
  const row = (k, v) => v ? `<div class="dl"><dt>${k}</dt><dd>${v}</dd></div>` : "";
  return [row("Released", esc(longDate(m.release_date))), row("First released", mbx && mbx.first && year(mbx.first) !== year(m.release_date) ? esc(longDate(mbx.first)) : ""),
    row("Type", esc([TYPE[m.record_type] || "", mbx?.sec].filter(Boolean).join(" · "))), row("Songs", m.nb_tracks ? String(m.nb_tracks) : ""), row("Length", m.duration ? hm(m.duration) : ""),
    row("Label", esc(m.label || "")), row("Genres", list(m.genres).map(g => `<span>${esc(g.name)}</span>`).join("")), row("Barcode (UPC)", esc(m.upc || "")),
    row("Deezer", m.link ? `<a href="${esc(m.link)}" target="_blank" rel="noopener">Open on Deezer ↗</a>` : ""),
    row("MusicBrainz", mbx ? `<a href="https://musicbrainz.org/release-group/${esc(mbx.id)}" target="_blank" rel="noopener">Release history ↗</a>` : "")].join("");
}
async function share(title) {
  const url = location.href;
  try { if (navigator.share) { await navigator.share({ title, text: title, url }); return; } } catch (e) { if (e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch { prompt("Copy this link:", url); }
}

/* ---------- artist page ---------- */
let discFilter = "album";
async function showArtist(id) {
  const pg = $("#moviePage");
  pg.innerHTML = `<div class="mhero"><div class="in"><div class="skel round"></div><div><h1>Loading…</h1></div></div></div>`;
  window.scrollTo(0, 0);
  let a;
  try { a = await dz(`/artist/${id}`); }
  catch (e) { pg.innerHTML = `<div class="sec">${errBox(e)}<p><a class="btn" href="#">Back to TuneHoney</a></p></div>`; return; }
  curMovie = a; a._code = "a:" + a.id;
  document.title = `${a.name} · TuneHoney`;
  pg.innerHTML = `
  <section class="mhero artist-hero">${apic(a, 1000) ? `<img class="bd" src="${esc(apic(a, 1000))}" alt="">` : ""}
    <div class="in">
      <div class="poster round">${apic(a) ? `<img src="${esc(apic(a))}" alt="${esc(a.name)}">` : `<div class="noimg">${esc(a.name)}</div>`}</div>
      <div>
        <a class="back" href="#">‹ Back to all music</a>
        <p class="kind">Artist</p>
        <h1>${esc(a.name)}</h1>
        <div class="facts"><span>${fmtNum(a.nb_fan)} fans on Deezer</span><span>${fmtNum(a.nb_album)} releases</span></div>
        <div class="overview" id="ovw"></div>
        <div class="myvote"><span id="followWrap">${followBtn(a)}</span><button class="btn" id="playTop">${ICON.play}Play top songs</button><button class="btn ghost" id="shareBtn">${ICON.share}Share</button></div>
        <div id="artistProg"></div>
      </div>
    </div>
  </section>
  <section class="sec two"><div><h2>Top songs</h2><div id="topBox"><p class="mut">Loading…</p></div></div><div><h2>Listen</h2>${listenLinks(a.name, a.link)}<div id="wikiBox"></div></div></section>
  <div class="sec"><div class="adband" data-ad="movie"></div></div>
  <section class="sec"><div class="dischead"><h2>Discography</h2><div class="chips" id="discChips"></div></div><div class="grid" id="discGrid">${skeletons(8)}</div></section>
  <section class="sec" id="simSec" hidden><h2>Fans also like</h2><div class="cast" id="simRow"></div></section>

  <section class="sec" id="discuss" data-key="artist:${a.id}" data-title="${esc(a.name)}"></section>
  <div class="pad"></div>`;
  $("#shareBtn").onclick = () => share(`${a.name} on TuneHoney`);
  fillAds();
  const live = () => curMovie === a && $("#moviePage").contains($("#discGrid"));
  soft(dz(`/artist/${a.id}/top`, { limit: 10 })).then(d => {
    if (!live()) return;
    const tops = list(d).map(t => trk(t));
    $("#topBox").innerHTML = tops.length ? trackRows(tops, { covers: true, albums: true, noArtist: true }) : `<div class="empty">No songs found.</div>`;
    $("#playTop").onclick = () => { const ol = $("#topBox .tracks"); if (ol) playQueue(QUEUES.get(ol.dataset.q), 0); };
  });
  soft(dz(`/artist/${a.id}/albums`, { limit: 200 })).then(d => {
    if (!live()) return;
    const all = list(d).map(x => Object.assign({ artist: { id: a.id, name: a.name } }, x)).sort((x, y) => (y.release_date || "").localeCompare(x.release_date || ""));
    a._albums = all;
    const n = t => all.filter(x => (x.record_type || "album") === t).length;
    const types = [["album", "Albums"], ["ep", "EPs"], ["single", "Singles"], ["compile", "Compilations"], ["", "All"]].filter(([k]) => !k || n(k));
    if (!types.some(([k]) => k === discFilter)) discFilter = types[0][0];
    const draw = () => {
      $("#discChips").innerHTML = types.map(([k, l]) => `<button class="chip" data-disc="${k}" aria-pressed="${discFilter === k}">${l} <b>${k ? n(k) : all.length}</b></button>`).join("");
      const sel = all.filter(x => !discFilter || (x.record_type || "album") === discFilter);
      $("#discGrid").innerHTML = sel.map(x => card(x)).join("") || `<div class="empty">Nothing here.</div>`;
    };
    $("#discChips").onclick = e => { const b = e.target.closest("[data-disc]"); if (b) { discFilter = b.dataset.disc; draw(); } };
    draw(); artistProgress(a);
  });
  soft(dz(`/artist/${a.id}/related`, { limit: 16 })).then(d => { if (!live()) return; const r = list(d); if (r.length) { $("#simRow").innerHTML = r.map(x => artistCard(x)).join(""); $("#simSec").hidden = false; } });
  wikiSummary(`${a.name} band OR musician OR singer OR rapper`, a.name).then(w => {
    if (!live() || !w || !/(band|singer|musician|rapper|dj|group|composer|producer|songwriter|duo|orchestra|artist|vocalist|guitarist|pianist)/i.test(w.text)) return;
    const txt = w.text.length > 480 ? w.text.slice(0, 480).replace(/\s+\S*$/, "") + "…" : w.text;
    $("#ovw").innerHTML = `<p>${esc(txt)}</p>`;
    $("#wikiBox").innerHTML = `<h2 style="margin-top:24px">About</h2><p class="biotext">${esc(w.text)}</p><a class="small" style="color:var(--y)" href="${esc(w.url)}" target="_blank" rel="noopener">More on Wikipedia</a>`;
  });
}
function artistProgress(a) {
  const box = $("#artistProg"); if (!box || !isPro() || !a._albums) return;
  const albums = a._albums.filter(x => x.record_type === "album");
  const heard = albums.filter(x => { const s = st(String(x.id)); return s.w === "seen" || s.w === "on"; }).length;
  if (!albums.length) return;
  box.innerHTML = `<div class="prog"><div class="ptxt">You've listened to <b>${heard}</b> of their ${albums.length} albums</div><div class="track"><i style="width:${heard / albums.length * 100}%"></i></div></div>`;
}
function followBtn(a) {
  const on = !!db.people["a:" + a.id];
  return `<button class="btn ${on ? "" : "ghost"}" data-follow="a:${a.id}">${on ? ICON.check + "Following" : "+ Follow"}${isPro() ? "" : ` <span class="protag">${ICON.lock}PRO</span>`}</button>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-follow]"); if (!b) return;
  if (!isPro()) return openPro("Following artists is part of TuneHoney Pro.");
  const code = b.dataset.follow, a = curMovie;
  if (db.people[code]) { delete db.people[code]; toast("Unfollowed"); }
  else if (a && a._code === code) { db.people[code] = { name: a.name, img: a.md5_image || a.picture_medium, n: a.nb_album, fans: a.nb_fan, at: Date.now() }; toast(`Following ${a.name}`); }
  saveDb();
  const w = $("#followWrap"); if (w && a && a._code === code) w.innerHTML = followBtn(a);
  if (!$("#home").hidden) renderList();
});
function peopleHTML() {
  const ps = Object.entries(db.people).filter(([k]) => k.startsWith("a:")).sort((a, b) => b[1].at - a[1].at);
  if (!ps.length) return `<div class="empty">You don't follow anyone yet. Open an artist's page and press Follow.</div>`;
  return `<div class="pgrid">${ps.map(([code, p]) => {
    const heard = Object.values(db.albums).filter(m => m.a === p.name && (m.w === "seen" || m.w === "on")).length;
    return `<a class="pcard" href="#artist/${esc(code.slice(2))}"><span class="pimg round">${p.img ? `<img src="${esc(AIMG(p.img, 250))}" alt="" loading="lazy">` : `<span class="initial">${esc((p.name || "?")[0])}</span>`}</span><span class="pinfo"><b>${esc(p.name)}</b><small>${p.fans ? fmtNum(p.fans) + " fans · " : ""}${fmtNum(p.n)} releases</small><small>You've listened to ${heard} of their albums</small></span></a>`;
  }).join("")}</div>`;
}
// Release radar (Pro): new and upcoming releases from the artists you follow
function radarHTML() {
  const fol = Object.entries(db.people).filter(([k]) => k.startsWith("a:"));
  if (!fol.length) return `<div class="empty">Follow some artists and their new releases show up here.</div>`;
  setTimeout(async () => {
    const box = $("#radarGrid"); if (!box) return;
    const res = await Promise.all(fol.map(([k, p]) => soft(dz(`/artist/${k.slice(2)}/albums`, { limit: 12 })).then(d => list(d).map(x => Object.assign({ artist: { id: k.slice(2), name: p.name } }, x)))));
    const since = daysAgo(180), items = res.flat().filter(x => x.release_date && x.release_date >= since).sort((a, b) => b.release_date.localeCompare(a.release_date));
    if (!$("#radarGrid")) return;
    $("#radarGrid").innerHTML = items.length ? items.slice(0, 60).map(x => card(x).replace('<span class="yr">', `<span class="yr"><b class="ago">${x.release_date > todayStr() ? "Coming " : ""}${esc(longDate(x.release_date))}</b> · `)).join("") : `<div class="empty">Nothing new from your artists in the last 6 months.</div>`;
  }, 0);
  return `<p class="mut">New and upcoming releases from the ${fol.length} artists you follow, from the last 6 months.</p><div class="grid" id="radarGrid">${skeletons(6)}</div>`;
}

document.addEventListener("click", e => {
  const g = e.target.closest("[data-genre-go]");
  if (g) { e.preventDefault(); $("#fGenre").value = g.dataset.genreGo; $("#q").value = ""; go("browse"); }
  if (e.target.closest("[data-close]") || e.target.classList.contains("modal")) closeModals();
});
function closeModals() { $$(".modal").forEach(m => { m.hidden = true; }); }
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModals(); });

/* ---------- ads ---------- */
const ADS = Object.assign({ CLIENT: "", SLOTS: {} }, cfg.ADS || {});
let adsScript = false;
function houseAd() {
  return `<div class="house"><svg class="mark" aria-hidden="true"><use href="#cassette"/></svg><div><b>Enjoy TuneHoney without ads</b><span>Pro: ${esc(PRO.PRICE_MONTHLY)}/month, or ${esc(PRO.PRICE_YEARLY)}/year with 2 months free</span></div><button class="btn" data-open-pro>Go Pro</button></div>`;
}
function fillAd(el) {
  if (isPro()) { el.innerHTML = ""; el.hidden = true; return; }
  el.hidden = false; el.dataset.filled = "1";
  const slot = (ADS.SLOTS || {})[el.dataset.ad];
  if (ADS.CLIENT && slot) {
    if (!adsScript) { adsScript = true; const sc = document.createElement("script"); sc.async = true; sc.crossOrigin = "anonymous"; sc.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(ADS.CLIENT); document.head.appendChild(sc); }
    el.innerHTML = `<span class="adlabel">Advertisement</span><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(ADS.CLIENT)}" data-ad-slot="${esc(slot)}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch {}
  } else el.innerHTML = houseAd();
}
function fillAds(all) { $$(all ? "[data-ad]" : "[data-ad]:not([data-filled])").forEach(fillAd); }

/* ---------- TuneHoney Pro (Polar license keys) ---------- */
const PRO = Object.assign({ PRICE_MONTHLY: "$1.99", PRICE_YEARLY: "$19.90", PRICE_LIFETIME: "$39.99", MONTHLY_URL: "", YEARLY_URL: "", LIFETIME_URL: "", STORE_ID: "", PRODUCT_IDS: [], POLAR_ORG: "", POLAR_BENEFIT: "" }, cfg.PRO || {});
let lic = store.get(LKEY, null);
function isPro() { return !!(lic && lic.ok); }
// owner mode: switched on and off by the owner's sign-in (js/account.js)
// Polar license keys (polar.sh): checked from the browser with the public customer-portal API.
// The key must belong to this site's benefit, so a key from a sister site doesn't unlock this one.
async function polarCall(ep, body) {
  let r;
  try { r = await fetch("https://api.polar.sh/v1/customer-portal/license-keys/" + ep, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(Object.assign({ organization_id: PRO.POLAR_ORG }, body)) }); }
  catch { const e = new Error("Couldn't reach the license server. Check your connection and try again."); e.net = true; throw e; }
  if (r.status === 204) return {};
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(typeof j.detail === "string" ? j.detail : "HTTP " + r.status); e.status = r.status; throw e; }
  return j;
}
const keyLive = k => k && (k.status || "granted") === "granted" && !(k.expires_at && new Date(k.expires_at) < new Date());
async function activatePro(key) {
  key = String(key || "").trim();
  if (!key) throw new Error("Paste your license key first.");
  let v;
  try { v = await polarCall("validate", { key, benefit_id: PRO.POLAR_BENEFIT || undefined }); }
  catch (e) { if (e.net) throw e; throw new Error(e.status === 404 ? "That key wasn't found for TuneHoney Pro. Check that you copied the whole key, and that it's the TuneHoney one." : "That key wasn't accepted (" + e.message + ")."); }
  if (!keyLive(v)) throw new Error("That key is no longer active. If it was a subscription, it may have ended.");
  let a = null;
  if (v.limit_activations) {
    try { a = await polarCall("activate", { key, label: "TuneHoney web " + todayStr() }); }
    catch (e) { if (e.net) throw e; throw new Error(e.status === 403 ? "This key is already used on its maximum number of devices. Free one in your Polar customer portal (link in your receipt email), then try again." : "Couldn't activate that key (" + e.message + ")."); }
  }
  lic = { key, instance: a?.id || "", ok: true, status: v.status, plan: "TuneHoney Pro", email: v.customer?.email || "", expires: v.expires_at || "", checked: Date.now(), prov: "polar" };
  store.set(LKEY, lic); applyPro();
}
async function revalidatePro(force) {
  if (lic && lic.owner) return; // owner: Pro without a key
  if (!lic || (!force && Date.now() - lic.checked < 3 * 864e5)) return;
  try {
    const v = await polarCall("validate", { key: lic.key, activation_id: lic.instance || undefined, benefit_id: PRO.POLAR_BENEFIT || undefined });
    const live = keyLive(v);
    if (!live && lic.ok) toast("Your Pro has ended");
    lic.ok = live; lic.status = v.status; lic.expires = v.expires_at || "";
  } catch (e) {
    if (e.net) return; // offline: keep current state, try again next visit
    if (e.status === 404) { if (lic.ok) toast("Your Pro has ended"); lic.ok = false; }
  }
  lic.checked = Date.now(); store.set(LKEY, lic); applyPro();
}
async function removePro() {
  if (lic?.instance && lic.key) { try { await polarCall("deactivate", { key: lic.key, activation_id: lic.instance }); } catch {} }
  lic = null; store.set(LKEY, null); applyPro(); renderProModal(); toast("Pro removed from this browser");
}
addEventListener("honey:owner", e => {
  if (e.detail && !(lic && lic.ok && !lic.owner)) { lic = { owner: true, ok: true, plan: "Owner", checked: Date.now() }; store.set(LKEY, lic); applyPro(); }
  else if (!e.detail && lic && lic.owner) { lic = null; store.set(LKEY, null); applyPro(); }
});
function applyPro() {
  const p = isPro();
  document.body.classList.toggle("is-pro", p);
  const nb = $("#navPro"); nb.innerHTML = p ? `${ICON.check}PRO` : "Go Pro"; nb.classList.toggle("on", p);
  fillAds(true); applyPrefs();
  if ($("#moreFilters")) renderAdv();
  if (!$("#home").hidden) renderList();
  const al = $("#addList"); if (al) al.innerHTML = `${ICON.list}Add to list${p ? "" : ` <span class="protag">${ICON.lock}PRO</span>`}`;
}
const FEATURES = [
  ["Owned collection", "Mark what you own and how: vinyl, CD, cassette, Spotify, Bandcamp and more."],
  ["No ads, anywhere", "A clean TuneHoney on every page."],
  ["Follow artists and Release radar", "See every new and upcoming release from the artists you follow, and how much of their music you've heard."],
  ["Your own lists, shareable", "Make lists like “Desert island albums” and send them to friends with a link."],
  ["Diary and your own ratings", "Rate albums 1 to 10, log when you listened, how many times, your favourite song and private notes."],
  ["Stats and TuneHoney Wrapped", "Your year in music: hours, top artists, top genres, as an image to share."],
  ["Advanced filters", "Hide what you've heard or disliked, and clean versions only."],
  ["Smart spin", "A random pick from your To-listen list, the artists you follow or new releases."],
  ["Import and export", "Bring your music from any CSV (Spotify via Exportify, Last.fm, Rate Your Music and more). Export to Excel."],
  ["Themes", "Colour themes, pure black mode and a compact grid."],
  ["Support an indie developer", "Every subscription keeps TuneHoney growing."]
];
function renderProModal(reason) {
  const box = $("#proBox"), p = isPro();
  const plan = (name, price, per, url, note, best) => `<div class="plan${best ? " best" : ""}${per === "once" ? " life" : ""}">${best ? `<span class="ribbon">2 months free</span>` : ""}${per === "once" ? `<span class="ribbon dark">Best value</span>` : ""}<h3>${name}</h3><div class="price">${esc(price)}<small>/${per}</small></div><p class="mut">${note}</p>${url ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Choose ${name.toLowerCase()}</a>` : `<button class="btn" disabled>Available soon</button>`}</div>`;
  const perMonth = (parseFloat(String(PRO.PRICE_YEARLY).replace(/[^\d.]/g, "")) / 12).toFixed(2);
  box.innerHTML = `<button class="x" data-close aria-label="Close">✕</button>
    <div class="prohead"><svg class="mark big" aria-hidden="true"><use href="#cassette"/></svg><div><h2 id="proTitle">TuneHoney <b>Pro</b></h2>${reason ? `<p class="mut">${esc(reason)}</p>` : `<p class="mut">Turn it up. No ads.</p>`}</div></div>
    ${p ? `<div class="prook">${ICON.check}<div><b>You're Pro. Thank you!</b><span>${lic.owner ? "Owner mode on this browser" : `${esc(lic.plan || "TuneHoney Pro")}${lic.email ? " · " + esc(lic.email) : ""} · key ending ${esc(String(lic.key).slice(-4))}`}</span></div></div>` : ""}
    <ul class="feats">${FEATURES.map(([t, d]) => `<li>${ICON.check}<div><b>${t}</b><span>${d}</span></div></li>`).join("")}<li class="soon"><span class="soontag">Coming later</span><div><b>Release alerts</b><span>Get told by email when an artist you follow releases something new.</span></div></li></ul>
    ${p ? `<div class="proacts"><button class="btn ghost" id="proCheck">Check subscription</button><button class="btn ghost danger" id="proRemove">Remove Pro from this browser</button></div>` : `
    <div class="plans">${plan("Monthly", PRO.PRICE_MONTHLY, "month", PRO.MONTHLY_URL, "Cancel any time.", false)}${plan("Yearly", PRO.PRICE_YEARLY, "year", PRO.YEARLY_URL, `About $${perMonth} a month.`, true)}${PRO.PRICE_LIFETIME ? plan("Lifetime", PRO.PRICE_LIFETIME, "once", PRO.LIFETIME_URL, "Pay once, Pro forever.", false) : ""}</div>
    <form class="keyform" id="keyForm"><label for="proKey">Already bought Pro? Paste the license key from your receipt email:</label><div class="lmform"><input id="proKey" required placeholder="TUNE-XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX" autocomplete="off" spellcheck="false"><button class="btn" id="keyBtn">Activate</button></div><p class="err" id="keyErr" hidden></p></form>
    <p class="small">Payments are handled securely by Polar, who also take care of VAT. Prices in USD (EUR in Europe). TuneHoney Pro is separate from Flickhoney, BingeHoney and LevelHoney Pro.</p>`}`;
  const kf = $("#keyForm");
  if (kf) kf.onsubmit = async e => {
    e.preventDefault(); const btn = $("#keyBtn"), err = $("#keyErr");
    btn.disabled = true; btn.textContent = "Checking…"; err.hidden = true;
    try { await activatePro($("#proKey").value.trim()); renderProModal(); toast("Welcome to TuneHoney Pro!"); }
    catch (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; btn.textContent = "Activate"; }
  };
  const pc = $("#proCheck"); if (pc) pc.onclick = async () => { pc.textContent = "Checking…"; await revalidatePro(true); renderProModal(); toast(isPro() ? "Subscription is active" : "Subscription not active"); };
  const pr = $("#proRemove"); if (pr) pr.onclick = () => { if (pr.dataset.sure) removePro(); else { pr.dataset.sure = 1; pr.textContent = "Click again to remove"; } };
}
function openPro(reason) { window.honeyTrack?.("pro_open"); renderProModal(typeof reason === "string" ? reason : ""); $("#proModal").hidden = false; }
document.addEventListener("click", e => { if (e.target.closest("[data-open-pro]")) { e.preventDefault(); openPro(); } });

/* ---------- Pro data ---------- */
if (!db.prefs) db.prefs = { theme: "honey", oled: false, compact: false };
if (!db.people) db.people = {};
const queue = []; let qActive = 0;
function enqueue(fn) { return new Promise((res, rej) => { queue.push([fn, res, rej]); pump(); }); }
function pump() { while (qActive < 4 && queue.length) { const [fn, res, rej] = queue.shift(); qActive++; fn().then(res, rej).finally(() => { qActive--; pump(); }); } }

/* ---------- themes ---------- */
const THEMES = { honey: ["#ffd60a", "#ffb703", "#3a3205"], orange: ["#ff9f1c", "#f08400", "#3b2505"], mint: ["#3ddc97", "#2bb47c", "#0f3326"], cyan: ["#33c3ff", "#1ea2dd", "#0b2c3b"], rose: ["#ff6b9a", "#e84f80", "#3b1222"], violet: ["#b388ff", "#9a66ff", "#251a3b"] };
function applyPrefs() {
  const p = isPro() ? db.prefs : { theme: "honey", oled: false, compact: false };
  const t = THEMES[p.theme] || THEMES.honey, r = document.documentElement.style;
  r.setProperty("--y", t[0]); r.setProperty("--y2", t[1]); r.setProperty("--ydim", t[2]);
  document.body.classList.toggle("oled", !!p.oled);
  document.body.classList.toggle("compact", !!p.compact);
}

/* ---------- advanced filters (Pro) ---------- */
const adv = { hideHeard: false, hideDown: false, clean: false };
const advCount = () => ["hideHeard", "hideDown", "clean"].filter(k => adv[k]).length;
function renderAdv() {
  const n = advCount();
  $("#moreFilters").innerHTML = `More filters${n && isPro() ? ` <b>${n}</b>` : ""}${isPro() ? "" : ` <span class="protag">${ICON.lock}PRO</span>`}`;
  const pnl = $("#advPanel"); if (pnl.hidden) return;
  pnl.innerHTML = `<div class="advrow">
      <label class="tog"><input type="checkbox" id="aHeard" ${adv.hideHeard ? "checked" : ""}> Hide albums I've listened to</label>
      <label class="tog"><input type="checkbox" id="aDown" ${adv.hideDown ? "checked" : ""}> Hide albums I disliked</label>
      <label class="tog"><input type="checkbox" id="aClean" ${adv.clean ? "checked" : ""}> Clean versions only (no explicit lyrics)</label>
      <button type="button" class="btn ghost" id="aReset">Reset</button></div>`;
}
$("#moreFilters").onclick = () => {
  if (!isPro()) return openPro("Advanced filters are part of TuneHoney Pro.");
  const p = $("#advPanel"); p.hidden = !p.hidden; $("#moreFilters").setAttribute("aria-pressed", !p.hidden); renderAdv();
};
$("#advPanel").onclick = e => { if (e.target.id === "aReset") { Object.assign(adv, { hideHeard: false, hideDown: false, clean: false }); renderAdv(); browse(true); } };
$("#advPanel").onchange = e => {
  const t = e.target;
  if (t.id === "aHeard") adv.hideHeard = t.checked; if (t.id === "aDown") adv.hideDown = t.checked; if (t.id === "aClean") adv.clean = t.checked;
  renderAdv(); browse(true);
};
function advClient(items) {
  if (!isPro()) return items;
  return items.filter(m => {
    const s = st(String(m.id));
    if (adv.hideHeard && (s.w === "seen" || s.w === "on")) return false;
    if (adv.hideDown && s.v === -1) return false;
    if (adv.clean && m.explicit_lyrics) return false;
    return true;
  });
}

/* ---------- diary (album page) ---------- */
const FORMATS = ["Streaming", "Vinyl", "CD", "Cassette", "Download", "Radio", "Live"];
function renderDiaryBox(m, tracks) {
  const box = $("#myDiary"); if (!box) return;
  if (!isPro()) { box.innerHTML = `<div class="diary locked"><div><b>Your diary</b><span class="mut">Rate it 1 to 10, log when and how often you listened, your favourite song, and keep private notes.</span></div><button class="btn ghost" data-open-pro>${ICON.lock} Unlock with Pro</button></div>`; return; }
  const id = String(m.id), my = st(id).my || {};
  box.innerHTML = `<div class="diary"><div class="dhead"><h3>Your diary</h3><span class="mut">${my.rating ? `You rated it <b>${my.rating}/10</b>` : "Not rated yet"}</span></div>
    <div class="stars" role="group" aria-label="Your rating">${Array.from({ length: 10 }, (_, i) => `<button class="st${my.rating > i ? " on" : ""}" data-rate="${i + 1}" aria-label="${i + 1} out of 10" title="${i + 1}/10">${ICON.star}</button>`).join("")}${my.rating ? `<button class="linkbtn clr" data-rate="0">Clear</button>` : ""}</div>
    <div class="drow">
      <label>Listened on <input type="date" id="dDate" value="${esc(my.date || "")}" max="${todayStr()}"></label><button class="btn ghost sm" id="dToday">Today</button>
      <div class="rew"><span>Times listened</span><button class="btn ghost sm" data-rew="-1" aria-label="One less">−</button><b>${1 + (my.times || 0)}</b><button class="btn ghost sm" data-rew="1" aria-label="One more">+</button></div>
    </div>
    <div class="drow">
      ${tracks.length ? `<label>Favourite song <select id="dFav"><option value="">–</option>${tracks.map(t => `<option ${my.fav === t.t ? "selected" : ""}>${esc(t.t)}</option>`).join("")}</select></label>` : ""}
      <label>Heard on <select id="dFmt"><option value="">–</option>${FORMATS.map(f => `<option ${my.fmt === f ? "selected" : ""}>${f}</option>`).join("")}</select></label>
    </div>
    <textarea id="dNotes" rows="3" maxlength="2000" placeholder="Private notes: where you were, who showed it to you, favourite lyric…">${esc(my.notes || "")}</textarea></div>`;
  const save = (patch, mark) => { const extra = { my: Object.assign({}, st(id).my || {}, patch) }; if (mark === "seen" && st(id).w !== "seen" && st(id).w !== "on") extra.w = "seen"; setState(id, extra); };
  box.onclick = e => {
    const r = e.target.closest("[data-rate]");
    if (r) { const v = +r.dataset.rate; save({ rating: v || undefined }, v ? "seen" : ""); renderDiaryBox(m, tracks); toast(v ? `Rated ${v}/10` : "Rating cleared"); }
    const w = e.target.closest("[data-rew]");
    if (w) { save({ times: Math.max(0, ((st(id).my || {}).times || 0) + +w.dataset.rew) || undefined }, "seen"); renderDiaryBox(m, tracks); }
  };
  $("#dToday").onclick = () => { save({ date: todayStr() }, "seen"); renderDiaryBox(m, tracks); toast("Logged as listened today"); };
  $("#dDate").onchange = e => save({ date: e.target.value || undefined }, e.target.value ? "seen" : "");
  const df = $("#dFav"); if (df) df.onchange = e => save({ fav: e.target.value || undefined });
  $("#dFmt").onchange = e => save({ fmt: e.target.value || undefined });
  let nt; $("#dNotes").oninput = e => { clearTimeout(nt); nt = setTimeout(() => save({ notes: e.target.value }), 500); };
}
function diaryHTML() {
  const rows = Object.values(db.albums).filter(m => m.my && (m.my.date || m.my.rating || m.my.notes)).map(m => ({ m, date: m.my.date || "" }));
  if (!rows.length) return `<div class="empty">Your diary is empty. Rate an album or log the day you listened on its page.</div>`;
  rows.sort((a, b) => b.date.localeCompare(a.date) || b.m.at - a.m.at);
  let lastM = "";
  return `<div class="diarylist">${rows.slice(0, 400).map(({ m, date }) => {
    const mon = date ? new Date(date + "T12:00").toLocaleDateString("en-US", { month: "long", year: "numeric" }) : "No date";
    const head = mon !== lastM ? `<h3 class="dmon">${mon}</h3>` : ""; lastM = mon;
    const bits = [m.a, m.my.fav ? "♥ " + m.my.fav : "", m.my.fmt || ""].filter(Boolean).join(" · ");
    return head + `<a class="dentry" href="#album/${m.id}"><span class="dday">${date ? +date.slice(8) : "–"}</span>${m.p ? `<img src="${esc(IMG(m.p, 250))}" alt="" loading="lazy">` : `<span class="dimg"></span>`}<span class="dt"><b>${esc(m.t)}</b> <small>${esc(m.y || "")}</small><span class="dn">${esc(bits)}${m.my.notes ? " · " + esc(m.my.notes.slice(0, 160)) : ""}</span></span>${m.my.times ? `<span class="rwb" title="Times listened">× ${1 + m.my.times}</span>` : ""}${m.my.rating ? `<span class="myr">${ICON.star} ${m.my.rating}</span>` : ""}</a>`;
  }).join("")}</div>`;
}

/* ---------- TuneHoney Wrapped ---------- */
const heardYear = m => (m.my?.date || ((m.w === "seen" || m.w === "on") && m.at ? new Date(m.at).toISOString() : "")).slice(0, 4);
let wrapYear = String(THIS_YEAR);
function wrapData(y) {
  const albums = Object.values(db.albums).filter(m => (m.w === "seen" || m.w === "on") && heardYear(m) === y);
  const songs = Object.values(db.tracks).filter(t => new Date(t.at).getFullYear() === +y);
  const secs = albums.reduce((a, m) => a + (m.d || 0) * timesOf(m), 0);
  const top = [...albums].sort((a, b) => ((b.my?.rating || 0) - (a.my?.rating || 0)) || ((b.v || 0) - (a.v || 0)) || (timesOf(b) - timesOf(a))).slice(0, 5);
  return { y, n: albums.length, songs: songs.length, hours: Math.round(secs / 3600), genres: countBy(albums, m => m.g).slice(0, 3), artist: countBy(albums, m => m.a)[0], top, most: [...albums].sort((a, b) => timesOf(b) - timesOf(a))[0] };
}
function wrappedHTML() {
  const years = [...new Set([String(THIS_YEAR), ...Object.values(db.albums).map(heardYear).filter(Boolean)])].sort().reverse();
  const w = wrapData(wrapYear);
  return `<div class="wraptools"><label>Year <select id="wrapYear">${years.map(y => `<option ${y === wrapYear ? "selected" : ""}>${y}</option>`).join("")}</select></label><button class="btn" id="wrapDl">Download image</button><button class="btn ghost" id="wrapShare">${ICON.share}Share</button></div>
  <div class="wrapcard"><div class="wtop"><svg class="mark big" aria-hidden="true"><use href="#cassette"/></svg><div><div class="wy">${esc(w.y)}</div><div class="wsub">My year in music</div></div></div>
    ${w.n ? `<div class="kpis"><div class="kpi"><b>${fmtNum(w.hours)}<small>h</small></b><span>of albums</span></div><div class="kpi"><b>${w.n}</b><span>albums listened</span></div><div class="kpi"><b>${w.songs}</b><span>songs saved</span></div></div>
    <div class="wfacts">${w.artist ? `<p>Top artist: <b>${esc(w.artist[0])}</b> (${w.artist[1]} ${w.artist[1] === 1 ? "album" : "albums"})</p>` : ""}${w.genres.length ? `<p>Top genres: <b>${w.genres.map(g => esc(g[0])).join(", ")}</b></p>` : ""}${w.most && timesOf(w.most) > 1 ? `<p>Most played: <b>${esc(w.most.t)}</b> (${timesOf(w.most)} times)</p>` : ""}</div>
    <h3>My top ${Math.min(5, w.top.length)}</h3><div class="wposters">${w.top.map((m, i) => `<a href="#album/${m.id}"><span class="wn">${i + 1}</span>${m.p ? `<img src="${esc(IMG(m.p, 500))}" alt="">` : `<span class="noimg">${esc(m.t)}</span>`}<small>${esc(m.t)}</small></a>`).join("")}</div>`
    : `<p class="mut">No albums listened in ${esc(w.y)} yet. Mark albums as listened or log the date in each album's diary.</p>`}
    <p class="small">Hours use each album's length times the number of listens in your diary.</p></div>`;
}
function wireWrapped() {
  const ys = $("#wrapYear"); if (!ys) return;
  ys.onchange = () => { wrapYear = ys.value; renderList(); };
  $("#wrapDl").onclick = async () => { const b = await wrapBlob(); if (b) download(b, `tunehoney-wrapped-${wrapYear}.png`); };
  $("#wrapShare").onclick = async () => {
    const b = await wrapBlob(); if (!b) return;
    const f = new File([b], `tunehoney-wrapped-${wrapYear}.png`, { type: "image/png" });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: `My ${wrapYear} in music`, text: "My year in music on TuneHoney" }); return; } } catch (e) { if (e.name === "AbortError") return; }
    download(b, f.name); toast("Image downloaded. Share it from your files.");
  };
}
function loadImg(src) { return new Promise(res => { const i = new Image(); i.crossOrigin = "anonymous"; const t = setTimeout(() => res(null), 6000); i.onload = () => { clearTimeout(t); res(i); }; i.onerror = () => { clearTimeout(t); res(null); }; i.src = src; }); }
// the TuneHoney cassette (same shapes as assets/logo.svg)
const LOGO_PARTS = [["#FDC20F", "M248 347h758a70 70 0 0 1 70 70v419a70 70 0 0 1-70 70H248a70 70 0 0 1-70-70V417a70 70 0 0 1 70-70z"], ["#0a0a0a", "M289 438h675a48 48 0 0 1 48 48v202a48 48 0 0 1-48 48H289a48 48 0 0 1-48-48V486a48 48 0 0 1 48-48z"],
  ["#FDC20F", "M302 590 350 505H447L495 590 447 675H350ZM758 590 806 505H904L952 590 904 675H806ZM533 545h188a12 12 0 0 1 12 12v66a12 12 0 0 1-12 12H533a12 12 0 0 1-12-12v-66a12 12 0 0 1 12-12z"],
  ["#0a0a0a", "M430 590a31 31 0 1 1-62 0 31 31 0 1 1 62 0zM886 590a31 31 0 1 1-62 0 31 31 0 1 1 62 0zM380 770h496a24 24 0 0 1 22 14l55 122H300l55-122a24 24 0 0 1 25-14z"], ["#FDC20F", "M378 789h500l54 117H323z"],
  ["#0a0a0a", "M475 846a24 24 0 1 1-48 0 24 24 0 1 1 48 0zM651 846a24 24 0 1 1-48 0 24 24 0 1 1 48 0zM827 846a24 24 0 1 1-48 0 24 24 0 1 1 48 0z"]];
function drawLogo(x, ox, oy, s) { x.save(); x.translate(ox, oy); x.scale(s, s); x.translate(-178, -347); LOGO_PARTS.forEach(([c, d]) => { x.fillStyle = c; x.fill(new Path2D(d)); }); x.restore(); }
async function wrapBlob() {
  toast("Making your image…");
  try { await document.fonts.load("80px Anton"); } catch {}
  const w = wrapData(wrapYear);
  const make = async covers => {
    const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const x = cv.getContext("2d"), Y = getComputedStyle(document.documentElement).getPropertyValue("--y").trim() || "#ffd60a";
    const rr = (a, b, c, d, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, c, d, r) : x.rect(a, b, c, d); };
    x.fillStyle = "#0a0a0a"; x.fillRect(0, 0, W, H);
    x.strokeStyle = "rgba(255,214,10,.06)"; x.lineWidth = 3;
    for (let r = 0; r < 30; r++) { x.beginPath(); x.arc(W - 120, 260, 60 + r * 34, 0, Math.PI * 2); x.stroke(); }
    drawLogo(x, 64, 78, .1);
    x.textBaseline = "middle"; x.font = "60px Anton, Impact, sans-serif"; x.fillStyle = "#fff"; x.fillText("TUNE", 172, 106); x.fillStyle = Y; x.fillText("HONEY", 172 + x.measureText("TUNE").width, 106);
    x.textBaseline = "alphabetic"; x.fillStyle = Y; x.font = "170px Anton, Impact, sans-serif"; x.fillText(w.y, 64, 360);
    x.fillStyle = "#fff"; x.font = "64px Anton, Impact, sans-serif"; x.fillText("MY YEAR IN MUSIC", 66, 445);
    [[fmtNum(w.hours) + "h", "of albums"], [String(w.n), w.n === 1 ? "album listened" : "albums listened"], [String(w.songs), w.songs === 1 ? "song saved" : "songs saved"]].forEach(([big, lab], i) => {
      const bx = 64 + i * 324, by = 490; x.fillStyle = "#181818"; rr(bx, by, 300, 170, 22); x.fill();
      x.fillStyle = Y; x.font = "86px Anton, Impact, sans-serif"; x.fillText(big, bx + 26, by + 104);
      x.fillStyle = "#b9b4a8"; x.font = "600 28px Inter, Arial, sans-serif"; x.fillText(lab, bx + 26, by + 146);
    });
    let ty = 730; x.font = "600 34px Inter, Arial, sans-serif";
    const line = (lab, val) => { if (!val) return; x.fillStyle = "#b9b4a8"; x.fillText(lab, 66, ty); x.fillStyle = "#fff"; x.fillText(val.length > 34 ? val.slice(0, 33) + "…" : val, 66 + x.measureText(lab).width + 12, ty); ty += 56; };
    line("Top artist:", w.artist ? w.artist[0] : ""); line("Top genres:", w.genres.map(g => g[0]).join(", ")); line("Most played:", w.most && timesOf(w.most) > 1 ? `${w.most.t} (${timesOf(w.most)}×)` : "");
    const py = 960, pw = 180;
    w.top.forEach((m, i) => {
      const px = 64 + i * 196; x.fillStyle = "#1d1d1d"; rr(px, py, pw, pw, 14); x.fill();
      const im = covers[i];
      if (im) { x.save(); rr(px, py, pw, pw, 14); x.clip(); x.drawImage(im, px, py, pw, pw); x.restore(); }
      else { x.fillStyle = Y; x.font = "26px Anton, Impact, sans-serif"; x.fillText((m.t || "").slice(0, 12), px + 12, py + 100); }
      x.fillStyle = Y; x.beginPath(); x.arc(px + 26, py + 26, 22, 0, 7); x.fill(); x.fillStyle = "#000"; x.font = "28px Anton, Impact, sans-serif"; x.textAlign = "center"; x.fillText(i + 1, px + 26, py + 37); x.textAlign = "left";
    });
    x.fillStyle = "#8f8a7e"; x.font = "600 28px Inter, Arial, sans-serif"; x.fillText(location.host || "tunehoney.com", 64, 1290);
    return new Promise(res => { try { cv.toBlob(b => res(b), "image/png"); } catch { res(null); } });
  };
  const covers = await Promise.all(w.top.map(m => m.p ? loadImg(IMG(m.p, 500)) : null));
  return (await make(covers)) || (await make([]));
}

/* ---------- shareable lists ---------- */
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
async function shareListLink(name, ids) {
  if (!isPro()) return openPro("Sharing lists is part of TuneHoney Pro.");
  if (!ids.length) return toast("This list is empty");
  const url = location.origin + location.pathname + "#list/" + b64e(JSON.stringify({ n: name, i: ids.slice(0, 120).map(Number) }));
  try { if (navigator.share) { await navigator.share({ title: `${name} · TuneHoney`, url }); return; } } catch (e) { if (e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast("List link copied"); } catch { prompt("Copy this link:", url); }
}
async function showSharedList(code) {
  const pg = $("#moviePage"); let data;
  try { data = JSON.parse(b64d(code)); } catch { pg.innerHTML = `<div class="sec"><div class="empty">This list link is broken.</div><p><a class="btn" href="#">Back to TuneHoney</a></p></div>`; return; }
  const ids = (data.i || []).filter(n => Number.isInteger(n)).slice(0, 120), name = String(data.n || "Shared list").slice(0, 60);
  document.title = `${name} · TuneHoney`; window.scrollTo(0, 0);
  pg.innerHTML = `<section class="sec sharedhead"><a class="back" href="#">‹ Back to TuneHoney</a><p class="mut">An album list shared on TuneHoney</p><h1 class="lh">${esc(name)}</h1><p class="mut">${ids.length} albums</p><div class="myvote"><button class="btn" id="saveShared">${ICON.list}Save to my lists${isPro() ? "" : ` <span class="protag">${ICON.lock}PRO</span>`}</button></div></section><section class="sec"><div class="grid" id="sharedGrid">${skeletons(Math.min(ids.length, 12))}</div></section><div class="pad"></div>`;
  const albums = (await Promise.all(ids.map(id => dz(`/album/${id}`).catch(() => null)))).filter(Boolean);
  const g = $("#sharedGrid"); if (!g) return;
  g.innerHTML = albums.map(m => card(m)).join("") || `<div class="empty">No albums found.</div>`;
  $("#saveShared").onclick = () => {
    if (!isPro()) return openPro("Saving lists is part of TuneHoney Pro.");
    const k = "l" + Date.now().toString(36);
    db.lists[k] = { name, ids: albums.map(m => String(m.id)), at: Date.now() };
    albums.forEach(m => { const id = String(m.id); db.albums[id] = Object.assign({ id }, db.albums[id] || {}, MOV.get(id), { at: db.albums[id]?.at || Date.now() }); });
    saveDb(); counts(); toast(`Saved “${name}” to your lists`);
  };
}

/* ---------- CSV export / import ---------- */
function exportCSV() {
  if (!isPro()) return openPro("Export to Excel is part of TuneHoney Pro.");
  const listsOf = id => Object.values(db.lists).filter(l => l.ids.includes(String(id))).map(l => l.name).join("; ");
  const rows = [["Deezer ID", "Album", "Artist", "Year", "Type", "Status", "Liked", "My rating", "Listened on", "Times listened", "Favourite song", "Heard on", "Owned", "Notes", "Lists", "Genres", "Label", "Songs", "Length (min)", "Link"]];
  Object.values(db.albums).forEach(m => rows.push([m.id, m.t, m.a, m.y, TYPE[m.rt] || "", FLAG[m.w] || "", m.v === 1 ? "Liked" : m.v === -1 ? "Disliked" : "", m.my?.rating || "", m.my?.date || "", m.my ? timesOf(m) : "", m.my?.fav || "", m.my?.fmt || "", m.own ? ownLabel(m.own) : "", m.my?.notes || "", listsOf(m.id), (m.g || []).join("; "), m.lb || "", m.n || "", m.d ? Math.round(m.d / 60) : "", `https://www.deezer.com/album/${m.id}`]));
  rows.push([]); rows.push(["Saved songs"]); rows.push(["Deezer ID", "Song", "Artist", "Album", "Length", "Link"]);
  Object.values(db.tracks).forEach(t => rows.push([t.id, t.t, t.a, t.al, mmss(t.d), `https://www.deezer.com/track/${t.id}`]));
  const csv = "﻿" + rows.map(r => r.map(v => { v = String(v ?? ""); return /[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }).join(",")).join("\r\n");
  download(new Blob([csv], { type: "text/csv;charset=utf-8" }), `tunehoney-${todayStr()}.csv`);
}
function parseCSV(t) {
  const rows = []; let row = [], f = "", q = false;
  const sep = (t.split("\n")[0].match(/;/g) || []).length > (t.split("\n")[0].match(/,/g) || []).length ? ";" : ",";
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(f); f = ""; }
    else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; } else if (c !== "\r") f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
async function importCSV(file) {
  let rows;
  try { rows = parseCSV((await file.text()).replace(/^﻿/, "")); } catch { return toast("Couldn't read that file"); }
  const head = (rows.shift() || []).map(h => h.trim()), low = head.map(h => h.toLowerCase());
  const col = (...names) => { for (const n of names) { const i = low.indexOf(n.toLowerCase()); if (i >= 0) return i; } return -1; };
  // Exportify (Spotify), Last.fm, Rate Your Music, Discogs and our own export
  const iAl = col("Album", "Album Name", "Title", "Release", "album"), iAr = col("Artist", "Artist Name(s)", "Artist Name", "artist", "Last Name"), iAr2 = col("First Name"), iId = col("Deezer ID");
  const iR = col("My rating", "Rating", "Your Rating"), iD = col("Listened on", "Date", "Added At", "utc_time", "Date Added"), iS = col("Status");
  const box = $("#listBox"); $("#listModal").hidden = false;
  if ((iAl < 0 || iAr < 0) && iId < 0) { box.innerHTML = `<button class="x" data-close aria-label="Close">✕</button><h2 class="mh">Import</h2><p class="mut">This file doesn't look like a list of albums. Use any CSV with “Album” and “Artist” columns (and optionally Rating and Date). Exports from Exportify (Spotify), Last.fm, Rate Your Music, Discogs and TuneHoney work.</p>`; return; }
  // the same album can appear many times (one row per song or play): keep one row per album
  const seen = new Map();
  for (const r of rows) { const k = iId >= 0 && r[iId] ? "id" + r[iId] : ((r[iAr2] || "") + " " + (r[iAr] || "")).trim().toLowerCase() + "|" + (r[iAl] || "").trim().toLowerCase(); if (k.length > 2 && !seen.has(k)) seen.set(k, r); }
  rows = [...seen.values()].slice(0, 2000);
  box.innerHTML = `<button class="x" data-close aria-label="Close">✕</button><h2 class="mh">Import your music</h2><p>Found <b>${rows.length}</b> albums in <b>${esc(file.name)}</b>. Add them as:</p><div class="proacts"><button class="btn" data-imp="seen">${ICON.seen}Listened</button><button class="btn ghost" data-imp="on">${ICON.on}On repeat</button><button class="btn ghost" data-imp="to">${ICON.to}To listen</button></div><p class="small">Ratings and dates are copied into your diary. Ratings out of 5 or 100 are converted to 10.</p>`;
  box.onclick = async e => {
    const b = e.target.closest("[data-imp]"); if (!b) return; box.onclick = null;
    const as = b.dataset.imp; let done = 0, ok = 0; const miss = [];
    box.innerHTML = `<h2 class="mh">Importing…</h2><div class="track big"><i id="impBar" style="width:0"></i></div><p class="mut" id="impTxt">Matching 0 of ${rows.length}</p>`;
    const val = (r, i) => (i >= 0 ? (r[i] || "").trim() : "");
    await Promise.all(rows.map(r => enqueue(async () => {
      let m = null; const title = val(r, iAl).replace(/\s*[\(\[].*?(remaster|deluxe|edition).*?[\)\]]/ig, ""), artist = (val(r, iAr2) + " " + val(r, iAr)).trim().split(/[,;]/)[0];
      try {
        if (/^\d+$/.test(val(r, iId))) m = await dz(`/album/${val(r, iId)}`);
        if (!m && title) {
          const d = await dz("/search/album", { q: `artist:"${artist}" album:"${title}"`, limit: 5 });
          const n = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
          m = list(d).find(x => n(x.title) === n(title)) || list(d)[0] || null;
        }
      } catch {}
      if (m) {
        remember(m); const id = String(m.id), cur = db.albums[id] || {};
        let rating = parseFloat(val(r, iR).replace(",", ".")) || 0;
        if (rating > 10) rating = rating / 10; else if (rating > 0 && rating <= 5) rating = rating * 2;
        rating = Math.max(0, Math.min(10, Math.round(rating)));
        const date = val(r, iD).slice(0, 10), w = /listened|seen/i.test(val(r, iS)) ? "seen" : /repeat/i.test(val(r, iS)) ? "on" : /to listen/i.test(val(r, iS)) ? "to" : as;
        const patch = { w: w === "to" && cur.w && cur.w !== "to" ? cur.w : w };
        const my = Object.assign({}, cur.my || {}, rating ? { rating } : {}, /^\d{4}-\d\d-\d\d$/.test(date) && w !== "to" ? { date } : {});
        if (Object.keys(my).length) patch.my = my;
        db.albums[id] = Object.assign({ id }, cur, MOV.get(id), patch, { at: Date.now() }); ok++;
      } else miss.push(`${artist} – ${title}`);
      done++;
      const bar = $("#impBar"); if (bar) { bar.style.width = done / rows.length * 100 + "%"; $("#impTxt").textContent = `Matching ${done} of ${rows.length}`; }
    })));
    saveDb(); counts(); renderList();
    box.innerHTML = `<button class="x" data-close aria-label="Close">✕</button><h2 class="mh">Import finished</h2><p>Added <b>${ok}</b> albums to <b>${FLAG[as]}</b>.</p>${miss.length ? `<details><summary>${miss.length} couldn't be matched</summary><p class="small">${miss.slice(0, 200).map(esc).join("<br>")}</p></details>` : ""}`;
  };
}

/* ---------- Pro settings (inside ⚙ Settings) ---------- */
function renderProSettings() {
  const box = $("#proSettings"); if (!box) return;
  if (!isPro()) { box.innerHTML = `<div class="diary locked"><div><b>Pro settings</b><span class="mut">Colour themes, pure black mode and a compact grid.</span></div><button type="button" class="btn ghost" data-open-pro>${ICON.lock} Pro</button></div>`; return; }
  box.innerHTML = `<h3 class="psh">Theme colour</h3><div class="themes">${Object.entries(THEMES).map(([k, t]) => `<button type="button" class="sw${db.prefs.theme === k ? " on" : ""}" data-theme="${k}" style="--c:${t[0]}" aria-label="${k} theme" title="${k}"></button>`).join("")}</div>
    <label class="tog"><input type="checkbox" id="pOled" ${db.prefs.oled ? "checked" : ""}> Pure black background (saves battery on OLED phones)</label>
    <label class="tog"><input type="checkbox" id="pCompact" ${db.prefs.compact ? "checked" : ""}> Compact grid (more albums, no titles)</label>`;
  box.onclick = e => { const t = e.target.closest("[data-theme]"); if (t) { db.prefs.theme = t.dataset.theme; saveDb(); applyPrefs(); $$(".sw", box).forEach(s => s.classList.toggle("on", s === t)); } };
  $("#pOled").onchange = e => { db.prefs.oled = e.target.checked; saveDb(); applyPrefs(); };
  $("#pCompact").onchange = e => { db.prefs.compact = e.target.checked; saveDb(); applyPrefs(); };
}

/* ---------- mouse drag scrolling for every row ---------- */
(() => {
  let el = null, x0 = 0, s0 = 0, dx = 0, moved = false;
  const SEL = ".rail,.row,.cast";
  document.addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const t = e.target.closest(SEL); if (!t || t.scrollWidth <= t.clientWidth + 2) return;
    el = t; x0 = e.clientX; s0 = t.scrollLeft; moved = false;
  });
  document.addEventListener("pointermove", e => {
    if (!el) return;
    dx = e.clientX - x0;
    if (!moved && Math.abs(dx) > 6) { moved = true; el.classList.add("dragging"); }
    if (moved) { el.scrollLeft = s0 - dx; e.preventDefault(); }
  });
  const end = () => {
    if (!el) return; const t = el; el = null;
    if (!moved) return;
    t.classList.remove("dragging");
    if (t.id === "heroRail") { const w = t.clientWidth, n = t.children.length, i = Math.round(s0 / w) + (dx < -60 ? 1 : dx > 60 ? -1 : 0); t.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * w, behavior: "smooth" }); }
    setTimeout(() => { moved = false; }, 0);
  };
  document.addEventListener("pointerup", end);
  document.addEventListener("pointercancel", end);
  window.addEventListener("click", e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  document.addEventListener("dragstart", e => { if (e.target.closest(SEL)) e.preventDefault(); });
})();

/* ---------- settings ---------- */
function openSettings() { $("#setErr").hidden = true; $("#settingsModal").hidden = false; renderProSettings(); }
$("#openSettings").onclick = () => openSettings();
$("#settingsForm").onsubmit = e => { e.preventDefault(); $("#settingsModal").hidden = true; };

/* ---------- routing ---------- */
let homeScroll = 0, pendingScroll = null;
const onPage = () => /^#(album|artist|list)\//.test(location.hash);
function go(sec) {
  if (onPage()) { pendingScroll = sec; location.hash = ""; }
  else $("#" + sec).scrollIntoView({ behavior: "smooth" });
}
$$("[data-go]").forEach(a => a.onclick = e => { e.preventDefault(); go(a.dataset.go); });
function route() {
  const h = location.hash, ma = h.match(/^#album\/(\d+)/), mr = h.match(/^#artist\/(\d+)/), ml = h.match(/^#list\/([\w-]+)/);
  closeModals();
  if (ma || mr || ml) {
    if (!$("#home").hidden) homeScroll = scrollY;
    $("#home").hidden = true; $("#moviePage").hidden = false;
    if (ma) showAlbum(ma[1]); else if (mr) showArtist(mr[1]); else showSharedList(ml[1]);
  } else {
    const wasPage = !$("#moviePage").hidden;
    $("#moviePage").hidden = true; $("#moviePage").innerHTML = ""; $("#home").hidden = false;
    document.title = "TuneHoney"; curMovie = null; renderList();
    if (pendingScroll) { const s = pendingScroll; pendingScroll = null; requestAnimationFrame(() => $("#" + s).scrollIntoView()); }
    else if (wasPage) requestAnimationFrame(() => scrollTo(0, homeScroll));
  }
}
addEventListener("hashchange", route);
let started = false;

/* ==========================================================
   Owned collection (Pro), On this day, Did you know
   ========================================================== */
ICON.own = '<svg class="i" viewBox="0 0 24 24"><path d="M21 7.5 12 3 3 7.5v9L12 21l9-4.5zM12 5.2l5.9 2.9L12 11 6.1 8.1zM5 9.7l6 3v6l-6-3zm8 9v-6l6-3v6z"/></svg>';
const OWN_FORMATS = ["Vinyl LP", "CD", "Cassette", "Digital download", "Box set", "Signed copy", "Other"];
const OWN_STORES = ["Spotify", "Apple Music", "Deezer", "YouTube Music", "Tidal", "Amazon Music", "Bandcamp", "Qobuz", "iTunes", "Other"];
const ownOf = id => st(String(id)).own || null;
const ownLabel = o => o ? [...(o.p || []), ...(o.s || [])].join(", ") : "";
function ownBtn(id) {
  const o = ownOf(id);
  return `<button class="btn ghost own" data-own="${id}" aria-pressed="${!!o}" title="${esc(o ? "Owned: " + ownLabel(o) : "Mark as owned")}">${ICON.own}${o ? "Owned" : "Owned?"}${isPro() ? "" : ` <span class="protag">${ICON.lock}PRO</span>`}</button>`;
}
function syncOwn(id) {
  $$(`[data-own="${id}"]`).forEach(b => { const o = ownOf(id); b.setAttribute("aria-pressed", !!o); b.title = o ? "Owned: " + ownLabel(o) : "Mark as owned"; b.innerHTML = `${ICON.own}${o ? "Owned" : "Owned?"}${isPro() ? "" : ` <span class="protag">${ICON.lock}PRO</span>`}`; });
  $$(`.card[data-mid="${id}"] .ownf`).forEach(f => f.remove());
  if (ownOf(id)) $$(`.card[data-mid="${id}"] .poster`).forEach(p => p.insertAdjacentHTML("beforeend", `<span class="ownf" title="${esc(ownLabel(ownOf(id)))}">${ICON.own}</span>`));
}
function openOwn(id) {
  if (!isPro()) return openPro("Your owned collection is part of TuneHoney Pro.");
  let m = $("#ownModal");
  if (!m) { document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="ownModal" role="dialog" aria-modal="true" aria-label="Owned" hidden><div class="mbox ownbox" id="ownBox"></div></div>`); m = $("#ownModal"); }
  const o = ownOf(id) || { p: [], s: [] }, info = MOV.get(String(id)) || st(String(id));
  const formats = [...new Set([...OWN_FORMATS, ...(o.p || [])])], stores = [...new Set([...OWN_STORES, ...(o.s || [])])];
  const chips = (arr, sel, k) => arr.map(x => `<button type="button" class="chip" data-ok="${k}" data-v="${esc(x)}" aria-pressed="${sel.includes(x)}">${esc(x)}</button>`).join("");
  $("#ownBox").innerHTML = `<button class="x" data-close aria-label="Close">✕</button>
    <h2>${ICON.own} I own ${esc(info.t || "this album")}</h2>
    <p class="mut">How do you own it? Pick everything that applies.</p>
    <h3 class="ownh">Format</h3><div class="chips">${chips(formats, o.p || [], "p")}</div>
    <h3 class="ownh">Service or store</h3><div class="chips">${chips(stores, o.s || [], "s")}</div>
    <label class="ownh" for="ownNote">Note (pressing, colour vinyl, edition…)</label>
    <input id="ownNote" maxlength="120" value="${esc(o.n || "")}" placeholder="e.g. 180g red vinyl, first pressing">
    <div class="acts ownacts">${ownOf(id) ? `<button class="btn ghost danger" id="ownDel">Not owned any more</button>` : ""}<button class="btn" id="ownSave">Save</button></div>`;
  $("#ownBox").onclick = e => { const c = e.target.closest("[data-ok]"); if (c) c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") !== "true"); };
  $("#ownSave").onclick = () => {
    const pick = k => $$(`#ownBox [data-ok="${k}"][aria-pressed="true"]`).map(c => c.dataset.v);
    const own = { p: pick("p"), s: pick("s"), n: $("#ownNote").value.trim(), at: Date.now() };
    if (!own.n) delete own.n;
    setState(id, { own }); syncOwn(String(id)); m.hidden = true; window.honeyTrack?.("own_saved", { where: ownLabel(own).slice(0, 90) });
    toast(own.p.length || own.s.length ? "Owned on " + ownLabel(own) : "Marked as owned");
  };
  const d = $("#ownDel"); if (d) d.onclick = () => { setState(id, { own: undefined }); syncOwn(String(id)); m.hidden = true; toast("Removed from your collection"); };
  m.hidden = false;
}
document.addEventListener("click", e => { const b = e.target.closest("[data-own]"); if (!b) return; e.preventDefault(); e.stopPropagation(); openOwn(b.dataset.own); }, true);
let ownFilter = "";
function ownTools() {
  if (tab !== "own") { ownFilter = ""; return; }
  const all = Object.values(db.albums).filter(m => m.own), cnt = {};
  all.forEach(m => [...(m.own.p || []), ...(m.own.s || [])].forEach(x => cnt[x] = (cnt[x] || 0) + 1));
  const tags = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
  if (ownFilter && !cnt[ownFilter]) ownFilter = "";
  if (tags.length) $("#listTools").insertAdjacentHTML("beforeend", `<div class="chips ownfilter"><button class="chip" data-of="" aria-pressed="${!ownFilter}">All <b>${all.length}</b></button>${tags.map(([k, n]) => `<button class="chip" data-of="${esc(k)}" aria-pressed="${ownFilter === k}">${esc(k)} <b>${n}</b></button>`).join("")}</div>`);
  const apply = () => $$("#listGrid .card[data-mid]").forEach(c => { const o = ownOf(c.dataset.mid); c.hidden = !!ownFilter && !(o && [...(o.p || []), ...(o.s || [])].includes(ownFilter)); });
  $$(".ownfilter [data-of]").forEach(b => b.onclick = () => { ownFilter = b.dataset.of; $$(".ownfilter [data-of]").forEach(x => x.setAttribute("aria-pressed", x === b)); apply(); });
  apply();
}
{ const _rl = renderList; renderList = function () { _rl(); ownTools(); }; }

/* ---------- On this day ---------- */
const otdKey = () => { const d = new Date(); return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const yearsAgo = x => THIS_YEAR - +String(x.release_date || "").slice(0, 4);
const ago = n => n === 1 ? "1 year ago" : `${n} years ago`;
const MONTHLY_RENDER = (items, live) => {
  const songs = items.slice(0, 50).map(e => trk(e.item)), box = $("#mRow");
  box.className = "mtracks";
  box.innerHTML = trackRows(songs.slice(0, 20), { num: true, covers: false, albums: true }) + (songs.length > 20 ? `<button class="btn ghost mmore" id="mAll">Show all ${songs.length}</button>` : "");
  const b = $("#mAll"); if (b) b.onclick = () => { box.innerHTML = trackRows(songs, { num: true, albums: true }); };
};
/* ---------- Top of the month (data/charts, built daily by tools/charts.mjs) ---------- */
const monthName = m => new Date(m + "-15T12:00:00Z").toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" });
async function loadMonthly(pick) {
  const sec = $("#monthly"); if (!sec) return;
  try {
    const idx = await fetch("data/charts/index.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null);
    const months = (idx?.months || []).slice(0, 6); if (!months.length) return;
    const m = pick || months[0], c = await fetch(`data/charts/${m}.json`, { cache: "no-cache" }).then(r => r.json());
    const items = c.items || []; if (!items.length) return;
    const live = m === months[0] && m === new Date().toISOString().slice(0, 7);
    $("#mMonths").innerHTML = months.map(x => `<button class="mchip" data-month="${x}" aria-pressed="${x === m}">${x === months[0] && live ? "This month" : esc(monthName(x).split(" ")[0])}</button>`).join("");
    $("#mTitle").textContent = `Top of ${monthName(m)}`;
    $("#mLead").textContent = live ? `The most popular right now, added up over ${c.days.length === 1 ? "today so far" : `the ${c.days.length} days of the month so far`}. Updated every day.` : `The most popular over the whole month (${c.days.length} days).`;
    MONTHLY_RENDER(items, live);
    sec.hidden = false;
  } catch (e) { console.warn("monthly", e); }
}
document.addEventListener("click", e => { const b = e.target.closest?.("[data-month]"); if (b) loadMonthly(b.dataset.month); });

async function loadOTD() {
  const sec = $("#otd"); if (!sec) return;
  try {
    const r = await fetch("data/otd.json", { cache: "no-cache" }); if (!r.ok) return;
    const items = (((await r.json()).days || {})[otdKey()] || []).filter(x => yearsAgo(x) > 0);
    if (!items.length) return;
    const top = items[0];
    $("#otdLead").innerHTML = `<b>${esc(top.title)}</b> by ${esc(top.artist?.name || "")} came out today, ${ago(yearsAgo(top))}. ${items.length > 1 ? "Also on this date:" : ""}`;
    $("#otdRow").innerHTML = items.map(x => card(x).replace('<span class="yr">', `<span class="yr"><b class="ago">${ago(yearsAgo(x))}</b> · `)).join("");
    sec.hidden = false;
    loadHomeDYK(top);
  } catch (e) { console.warn("otd", e); }
}

/* ---------- Did you know ---------- */
const plural = (n, w) => `${fmtNum(n)} ${w}${n === 1 ? "" : "s"}`;
function dykSection(m) {
  const f = dykFacts(m).slice(0, 4);
  return f.length ? `<section class="sec dyk"><h2>Did you know?</h2><ul>${f.map(x => `<li>${x}</li>`).join("")}</ul></section>` : "";
}
async function loadHomeDYK(top) {
  const box = $("#homeDyk"); if (!box) return;
  const ck = "tunehoney.dyk." + otdKey();
  try {
    let fact = sessionStorage.getItem(ck);
    if (!fact) {
      const facts = dykFacts(await dz(`/album/${top.id}`), true);
      if (!facts.length) return;
      fact = facts[rnd(Math.min(facts.length, 3))];
      try { sessionStorage.setItem(ck, fact); } catch {}
    }
    box.innerHTML = `<span class="dykq">Did you know?</span> <a href="#album/${top.id}">${esc(top.title)}</a>: ${fact}`;
    box.hidden = false;
  } catch (e) { console.warn("dyk", e); }
}
function dykFacts(m) {
  if (!m) return [];
  const f = [], tr = list(m.tracks);
  const fy = m._mb && year(m._mb.first), ry = year(m.release_date);
  if (fy && ry && +fy < +ry) f.push(`This edition came out in ${ry}, but the album was <b>first released in ${fy}</b>.`);
  const yrs = (fy || ry) && (fy || ry) <= String(THIS_YEAR) ? THIS_YEAR - +(fy || ry) : 0;
  if (yrs >= 20) f.push(`It came out <b>${yrs} years ago</b>, in ${fy || ry}.`);
  if (m.fans >= 1000) f.push(`<b>${fmtNum(m.fans)}</b> people have saved it on Deezer.`);
  const top = [...tr].sort((a, b) => (b.rank || 0) - (a.rank || 0))[0];
  if (top && tr.length > 2) f.push(`The most played song is <b>${esc(top.title_short || top.title)}</b>.`);
  const longest = [...tr].sort((a, b) => b.duration - a.duration)[0];
  if (longest && longest.duration >= 420) f.push(`The longest song, <b>${esc(longest.title_short || longest.title)}</b>, runs ${mmss(longest.duration)}.`);
  if (m.duration >= 4200) f.push(`At <b>${hm(m.duration)}</b> it's longer than most albums.`);
  else if (m.duration && m.duration <= 1800 && m.record_type === "album") f.push(`It's short: just <b>${hm(m.duration)}</b> from start to finish.`);
  if (m.nb_tracks >= 20) f.push(`It has <b>${m.nb_tracks} songs</b>.`);
  const feats = (m.contributors || []).filter(c => c.id !== m.artist?.id);
  if (feats.length >= 2) f.push(`<b>${feats.length} other artists</b> appear on it, including ${esc(feats.slice(0, 2).map(c => c.name).join(" and "))}.`);
  if (m.label && !/^(independent|self[- ]released)$/i.test(m.label)) f.push(`It was released on <b>${esc(m.label)}</b>.`);
  return f;
}

async function start() {
  applyPro(); revalidatePro(); fillAds();
  if (!GENRES.length) GENRES = GENRE_LIST.map(([id, name]) => ({ id, name }));
  const showGenres = () => { const v = $("#fGenre").value; $("#fGenre").innerHTML = `<option value="0">All</option>` + GENRES.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join(""); $("#fGenre").value = v || "0"; loadGenreChips(); renderAdv(); };
  showGenres();
  loadHero(); spin(); loadOTD(); loadMonthly(); loadMood(); browse(true);
  if (!started) { started = true; route(); }
  dz("/genre").then(d => { const g = list(d).filter(x => x.id !== 0).map(x => ({ id: x.id, name: x.name, md5: x.picture_medium })); if (g.length) { GENRES = g; showGenres(); } }).catch(() => {});
}
start();
})();

// back from a Polar checkout: show where the key is
if (/[?&]pro=thanks/.test(location.search)) {
  try { history.replaceState(null, "", location.pathname + location.hash); } catch {}
  setTimeout(() => { if (isPro()) toast("Thanks for going Pro!"); else openPro("Thank you! Your license key is in the Polar receipt email (and your Polar customer portal). Paste it below to switch Pro on."); }, 900);
}
