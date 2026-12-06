# TuneHoney

A live music wiki: albums, artists and songs with 30-second previews, charts, new releases,
"On this day" and "Did you know", plus lists, a diary, an owned collection and stats.
Sister site of Flickhoney (movies), BingeHoney (TV series) and LevelHoney (video games). A Nickar82 project.

## Data
- **Deezer API** (no key): charts, new releases, albums, artists, songs, covers and previews.
  Loaded as JSONP from the browser, at most a few calls at a time (Deezer allows about 50 calls per 5 seconds).
- **MusicBrainz**: the original release date of an album (shown when the Deezer edition is a reissue).
- **Wikipedia**: short descriptions of albums and artists.
- **Wikidata**: which famous albums came out on each date (tools/otd.mjs, weekly).

## Files
- `index.html`, `css/style.css`, `js/app.js`: the site.
- `js/config.js`: ads, Pro prices and links, Firebase sign-in, Google Analytics ID, Brevo newsletter.
- `js/account.js`: sign in with Google and sync across devices (same file on every Honey site).
- `js/analytics.js`: Google Analytics, only after the visitor accepts (same file on every Honey site).
- `tools/otd.mjs`: builds `data/otd.json` (On this day). `tools/seo-build.mjs`: one page per popular album + sitemap.
  `tools/newsletter.mjs`: the weekly email. All run from `.github/workflows`.
- `worker/license-proxy.js`: optional Lemon Squeezy proxy for Pro license keys.

## Pro
Everything is built and switched on by `PRO` in `js/config.js`: add the Lemon Squeezy checkout links and product IDs.
