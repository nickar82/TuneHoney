// Builds search-engine pages for the most popular albums: one real page per album
// (e.g. /album/302127-discovery/), a list page, and sitemap.xml.
// Each page has its own title, description, share picture, structured data and readable text
// (songs, label, genres), then opens the normal app on that album.
// Runs every week from .github/workflows/seo.yml (or by hand: node tools/seo-build.mjs).
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const S = { host: "https://tunehoney.com", name: "TuneHoney", folder: "album", hash: "album", hub: "Popular albums" };
const LIMIT = +(process.env.SEO_LIMIT || 1000);

/* ---------- helpers ---------- */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slug = s => String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "album";
const year = d => (d || "").slice(0, 4);
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const hm = s => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} h ${m} min` : `${m} min`; };
// Deezer allows about 50 calls per 5 seconds: space them out and wait when it says "quota"
let last = 0;
async function dz(p, q = {}, tries = 5) {
  for (let i = 0; i < tries; i++) {
    const wait = Math.max(0, last + 130 - Date.now()); last = Date.now() + wait; if (wait) await sleep(wait);
    try {
      const r = await fetch(`https://api.deezer.com${p}?` + new URLSearchParams(q));
      const d = await r.json();
      if (d && d.error) { if (d.error.code === 4) { await sleep(5000); continue; } throw new Error(`${p}: ${d.error.message}`); }
      return d;
    } catch (e) { if (i === tries - 1) throw e; await sleep(1500 * (i + 1)); }
  }
}

/* ---------- collect the albums: charts and new releases in every genre ---------- */
const genres = ((await dz("/genre")).data || []).map(g => g.id);
const ids = new Map();
for (const g of genres) {
  for (const p of [`/chart/${g}/albums`, `/chart/${g}/tracks`]) {
    try { const d = await dz(p, { limit: 100 }); (d.data || []).forEach(x => { const a = x.type === "track" ? x.album : x; if (a && a.id && !ids.has(a.id)) ids.set(a.id, a); }); } catch (e) { console.warn(String(e.message)); }
  }
  if (ids.size >= LIMIT * 1.2) break;
}
const albums = [];
for (const id of [...ids.keys()].slice(0, LIMIT)) {
  try { const a = await dz(`/album/${id}`); if (a && a.title && a.artist) albums.push(a); } catch (e) { console.warn(String(e.message)); }
}
console.log(`${S.name}: ${albums.length} albums`);

/* ---------- write the pages ---------- */
const template = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
if (!template.includes("<!--seo-->")) throw new Error("index.html needs the <!--seo--> … <!--/seo--> block");
const strip = o => JSON.parse(JSON.stringify(o));
function headBlock({ title, desc, url, image, ld, imgAlt }) {
  return `<!--seo-->
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:site_name" content="${esc(S.name)}">
<meta property="og:type" content="${ld && ld["@type"] === "MusicAlbum" ? "music.album" : "website"}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:alt" content="${esc(imgAlt || title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
${ld ? `<script type="application/ld+json">${JSON.stringify(strip(ld)).replace(/</g, "\\u003c")}</script>` : ""}
<!--/seo-->`;
}
function page(head, article, hashScript) {
  return template
    .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, head)
    .replace("<head>", `<head>\n<base href="/">`)
    .replace(/<main id="home"([^>]*)>/, `<main id="home" hidden$1>`)
    .replace(/<main id="moviePage" hidden><\/main>/, `<main id="moviePage"><div class="seo-pre wrap">${article}</div></main>`)
    .replace("</head>", `${hashScript ? `<script>${hashScript}</script>\n` : ""}<style>.seo-pre{padding:40px 0 60px}.seo-pre .sp{display:grid;grid-template-columns:minmax(0,260px) minmax(0,1fr);gap:32px;align-items:start}.seo-pre img{width:100%;border-radius:14px}.seo-pre h1{margin:.1em 0}.seo-pre ul{columns:3 180px}.seo-pre ol{columns:2 260px}.seo-pre a{color:var(--y)}@media(max-width:700px){.seo-pre .sp{grid-template-columns:minmax(0,1fr)}}</style>\n</head>`);
}
function writeFile(rel, html) { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); }

const items = albums.map(a => {
  const y = year(a.release_date), tracks = (a.tracks?.data || []), g = (a.genres?.data || []).map(x => x.name), type = { album: "Album", ep: "EP", single: "Single", compile: "Compilation" }[a.record_type] || "Album";
  const cover = a.md5_image ? `https://e-cdns-images.dzcdn.net/images/cover/${a.md5_image}/500x500-000000-80-0-0.jpg` : "";
  const desc = `${a.title} by ${a.artist.name}${y ? ` (${y})` : ""}: ${type.toLowerCase()} with ${a.nb_tracks} ${a.nb_tracks === 1 ? "song" : "songs"}${a.duration ? `, ${hm(a.duration)}` : ""}${g.length ? `. ${g.slice(0, 2).join(", ")}` : ""}${a.label ? `. ${a.label}` : ""}. Listen to previews, see the full song list and where to stream or buy it.`;
  const ld = {
    "@context": "https://schema.org", "@type": "MusicAlbum", name: a.title, byArtist: { "@type": "MusicGroup", name: a.artist.name },
    image: cover || undefined, datePublished: a.release_date || undefined, genre: g.length ? g : undefined, numTracks: a.nb_tracks || undefined,
    recordLabel: a.label ? { "@type": "Organization", name: a.label } : undefined, albumReleaseType: a.record_type === "single" ? "SingleRelease" : a.record_type === "ep" ? "EPRelease" : "AlbumRelease",
    track: tracks.length ? { "@type": "ItemList", numberOfItems: tracks.length, itemListElement: tracks.slice(0, 40).map((t, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "MusicRecording", name: t.title, duration: `PT${Math.floor(t.duration / 60)}M${t.duration % 60}S` } })) } : undefined
  };
  return { a, y, type, g, tracks, cover, desc: desc.length > 158 ? desc.slice(0, 157).replace(/\s+\S*$/, "") + "…" : desc, ld, slug: slug(`${a.artist.name} ${a.title}`), pop: a.fans || 0 };
}).sort((x, y) => y.pop - x.pop);

const outDir = path.join(ROOT, S.folder);
fs.rmSync(outDir, { recursive: true, force: true });
const urls = [];
for (const p of items) {
  const a = p.a, rel = `${S.folder}/${a.id}-${p.slug}/`, url = `${S.host}/${rel}`;
  urls.push(url);
  const title = `${a.title} by ${a.artist.name}${p.y ? ` (${p.y})` : ""}: songs, previews and where to listen | ${S.name}`;
  const article = `<nav class="small"><a href="/">${esc(S.name)}</a> › <a href="/${S.folder}/">${esc(S.hub)}</a></nav>
<div class="sp">${p.cover ? `<img src="${esc(p.cover)}" alt="${esc(a.title)} cover" width="260" height="260" loading="eager">` : "<div></div>"}<div>
<h1>${esc(a.title)}${p.y ? ` <small>(${esc(p.y)})</small>` : ""}</h1>
<p><b>${esc(a.artist.name)}</b></p>
<p class="mut">${[p.type, `${a.nb_tracks} songs`, a.duration ? hm(a.duration) : "", p.g.slice(0, 3).join(", "), a.label].filter(Boolean).map(esc).join(" · ")}</p>
${p.tracks.length ? `<h2>Songs</h2><ol>${p.tracks.slice(0, 60).map(t => `<li>${esc(t.title)} <small>${mmss(t.duration)}</small></li>`).join("")}</ol>` : ""}
<p><a class="btn" href="/#${S.hash}/${a.id}">Listen to previews of ${esc(a.title)} on ${esc(S.name)}</a></p></div></div>`;
  writeFile(rel + "index.html", page(headBlock({ title, desc: p.desc, url, image: p.cover ? p.cover.replace("500x500", "1000x1000") : `${S.host}/assets/og.jpg`, ld: p.ld, imgAlt: `${a.title} by ${a.artist.name}` }), article,
    `if(!location.hash)history.replaceState(null,"",location.pathname+location.search+"#${S.hash}/${a.id}");`));
}
const hubUrl = `${S.host}/${S.folder}/`;
writeFile(`${S.folder}/index.html`, page(
  headBlock({ title: `${S.hub}: songs, previews and where to listen | ${S.name}`, desc: `The ${items.length} most popular albums on ${S.name}, with song lists, previews and where to stream or buy them.`, url: hubUrl, image: `${S.host}/assets/og.jpg`, ld: { "@context": "https://schema.org", "@type": "CollectionPage", name: S.hub, url: hubUrl } }),
  `<nav class="small"><a href="/">${esc(S.name)}</a></nav><h1>${esc(S.hub)}</h1><ul>${items.map(p => `<li><a href="/${S.folder}/${p.a.id}-${p.slug}/">${esc(p.a.title)} – ${esc(p.a.artist.name)}${p.y ? ` (${esc(p.y)})` : ""}</a></li>`).join("")}</ul>`,
  `if(!location.hash)history.replaceState(null,"",location.pathname+"#browse");`));
const today = new Date().toISOString().slice(0, 10);
const sm = [`${S.host}/`, hubUrl, ...urls].map((u, i) => `<url><loc>${u}</loc><lastmod>${today}</lastmod><changefreq>${i < 2 ? "daily" : "weekly"}</changefreq><priority>${i === 0 ? "1.0" : i === 1 ? "0.8" : "0.6"}</priority></url>`).join("\n");
fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sm}\n</urlset>\n`);
console.log(`Wrote ${urls.length} pages, /${S.folder}/ and sitemap.xml`);
