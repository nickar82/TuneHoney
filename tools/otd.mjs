// Builds data/otd.json: for each day in the next ~10 days, famous albums that came out on that
// calendar date in earlier years ("OK Computer came out today, 29 years ago").
// Fame = how many Wikipedias have an article about the album (Wikidata sitelinks).
// The album is then matched to Deezer (Wikidata often stores its Deezer ID) for the cover and page.
// Runs weekly from .github/workflows/seo.yml (or by hand: node tools/otd.mjs).
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DAYS = +(process.env.OTD_DAYS || 11), PER_DAY = 10;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pad = n => String(n).padStart(2, "0");
const UA = "TuneHoney/1.0 (+https://tunehoney.com)";

async function sparql(q) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q), { headers: { accept: "application/sparql-results+json", "user-agent": UA } });
      if (r.status === 429) { await sleep(10000); continue; }
      if (!r.ok) throw new Error("Wikidata " + r.status);
      return (await r.json()).results.bindings;
    } catch (e) { if (i === 2) throw e; await sleep(5000); }
  }
  return [];
}
let last = 0;
async function dz(p, q = {}) {
  for (let i = 0; i < 4; i++) {
    const wait = Math.max(0, last + 150 - Date.now()); last = Date.now() + wait; if (wait) await sleep(wait);
    try {
      const d = await (await fetch(`https://api.deezer.com${p}?` + new URLSearchParams(q))).json();
      if (d && d.error) { if (d.error.code === 4) { await sleep(5000); continue; } return null; }
      return d;
    } catch { await sleep(1500); }
  }
  return null;
}
const norm = s => String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/\s*[\(\[].*?[\)\]]/g, "").replace(/[^a-z0-9]/g, "");

const start = new Date(); start.setUTCHours(0, 0, 0, 0); start.setUTCDate(start.getUTCDate() - 1);
const out = { built: new Date().toISOString(), days: {} };
for (let i = 0; i <= DAYS; i++) {
  const d = new Date(start); d.setUTCDate(d.getUTCDate() + i);
  const mo = d.getUTCMonth() + 1, da = d.getUTCDate(), key = `${pad(mo)}-${pad(da)}`;
  // albums (any kind of album) released on this day-of-year with an exact date, most famous first
  const rows = await sparql(`SELECT ?album ?albumLabel ?artistLabel ?d ?links ?dz WHERE {
    VALUES ?type { wd:Q482994 wd:Q208569 }
    ?album wdt:P31 ?type; wdt:P577 ?d; wikibase:sitelinks ?links.
    FILTER(?links > 6 && MONTH(?d) = ${mo} && DAY(?d) = ${da})
    ${mo === 1 && da === 1 ? "?album p:P577/psv:P577/wikibase:timePrecision 11." : ""}
    OPTIONAL { ?album wdt:P175 ?artist }
    OPTIONAL { ?album wdt:P2723 ?dz }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
  } ORDER BY DESC(?links) LIMIT 40`).catch(e => { console.warn(key, e.message); return []; });
  const seen = new Set(), items = [];
  for (const b of rows) {
    if (items.length >= PER_DAY) break;
    const title = b.albumLabel?.value, artist = b.artistLabel?.value || "", date = (b.d?.value || "").slice(0, 10);
    if (!title || /^Q\d+$/.test(title) || seen.has(norm(title) + norm(artist))) continue;
    if (+date.slice(0, 4) >= new Date().getUTCFullYear()) continue;
    seen.add(norm(title) + norm(artist));
    // find it on Deezer: by the ID Wikidata keeps, otherwise by searching artist + title
    let a = null;
    if (b.dz?.value && /^\d+$/.test(b.dz.value)) a = await dz(`/album/${b.dz.value}`);
    if (!a || !a.id) {
      const s = await dz("/search/album", { q: `artist:"${artist}" album:"${title}"`, limit: 5 });
      a = (s?.data || []).find(x => norm(x.title) === norm(title) && (!artist || norm(x.artist?.name) === norm(artist))) || null;
    }
    if (!a || !a.id || !a.md5_image) continue;
    items.push({ id: a.id, title: a.title, md5_image: a.md5_image, release_date: date, record_type: "album", artist: { id: a.artist?.id, name: a.artist?.name || artist }, pop: +b.links.value });
  }
  out.days[key] = items;
  console.log(key, items.map(x => `${x.title} (${x.release_date.slice(0, 4)})`).join("; "));
  await sleep(1500);
}
fs.mkdirSync(path.join(ROOT, "data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "data/otd.json"), JSON.stringify(out));
console.log("On this day:", Object.entries(out.days).map(([k, v]) => `${k}:${v.length}`).join(" "));
