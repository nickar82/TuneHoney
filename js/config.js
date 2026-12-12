// TuneHoney settings (music sister site of Flickhoney, BingeHoney and LevelHoney).
// Music data comes from Deezer, which needs no key.

window.TUNEHONEY_CONFIG = {
  FLICKHONEY_URL: "https://flickhoney.com",   // "Movies" link
  BINGEHONEY_URL: "https://bingehoney.com",   // "Series" link
  LEVELHONEY_URL: "https://levelhoney.com",   // "Games" link

  // ---- Ads (Google AdSense) ----
  // Until ad units exist, the ad spaces show a small "Go Pro" banner instead. Pro members never see ads.
  ADS: {
    CLIENT: "ca-pub-9998734808633197",
    SLOTS: {               // ad unit IDs from AdSense > Ads > By ad unit
      home: "2935668299",            // wide banner under Discover
      grid: "7310027575",            // in-feed ad between albums
      movie: "7992553851",           // on each album and artist page
      footer: "1040132693"           // above the footer
    }
  },

  // ---- TuneHoney Pro (Polar, polar.sh/dashboard/nickar82) ----
  PRO: {
    PRICE_MONTHLY: "$1.99",
    PRICE_YEARLY: "$19.90",          // 10 x 1.99 = 2 months free
    PRICE_LIFETIME: "$39.99",        // one payment, Pro forever (set "" to hide this plan)
    MONTHLY_URL: "https://buy.polar.sh/polar_cl_AKBzyECCQZYWKDldDa8WWJljcMVRRBliqvTdD3FS7ys",   // Polar checkout link, monthly plan
    YEARLY_URL: "https://buy.polar.sh/polar_cl_fMAn4FrMXVD9i5iB9FVFi4eXkIehymtq6Tv6B0aLLft",    // Polar checkout link, yearly plan
    LIFETIME_URL: "https://buy.polar.sh/polar_cl_naXSjVoOlzXXdrPxjJf5aonn3n5fzC77uJRYX39anAz",  // Polar checkout link, lifetime (one payment)
    POLAR_ORG: "9bf6cf5f-1a7b-48a4-8483-a93c405ffc34",   // Polar organization ID
    POLAR_BENEFIT: "cc5d35a9-5b65-4172-b11e-1deb298f18b0"   // this site's "TuneHoney Pro key" benefit
  }
};

// ---- Sign in, analytics and newsletter (shared code in js/account.js and js/analytics.js) ----
// TuneHoney has its OWN Firebase project, so its accounts are separate from the other sites.
// Leave apiKey empty and the Sign in button stays hidden.
window.HONEY_SITE = {
  OWNERS: ["3b2be53a9e6e30ea2503122f492b3c54ef5cd0a1285cd491bd7096efbeb0d52f"],   // site owner: Pro on every device once signed in (SHA-256 of "google.com:<Google account ID>")
  GA_ID: "G-NPJK6WQDYT",                           // Google Analytics 4 measurement ID (G-XXXXXXXXXX); empty = off. Only loads after the visitor accepts.
  ID: "tunehoney",
  NAME: "TuneHoney",
  DB_KEY: "tunehoney.db.v1",             // what gets synced: lists, songs, diary, ratings, settings
  LIC_KEY: "tunehoney.pro.v1",           // and Pro
  AUTH: {
    FIREBASE: {                          // Firebase console → Project settings → Your apps → Web app → config
      apiKey: "AIzaSyAKQBXMHKN71hA2LLySJ44yhqYAC08-I60",
      authDomain: "tunehoney.firebaseapp.com",
      projectId: "tunehoney",
      appId: "1:966366695886:web:c17127f0780fcb3ec31b9f"
    },
    PROVIDERS: ["google"]
  },
  // Weekly newsletter (Brevo) for signed-in people who tick the box in their account window.
  NEWS: {
    FORM_URL: "https://36685711.sibforms.com/serve/MUIFACB1QpiJdFL19p4LCI2SuSYag7eaTg0nJ9Fc5QRZdmpcwlVp1GP_DSyOfDyCq-Sr0A0mLhMb05xnRychDbBuAoFze6Ol37Dim2Kq-qOY3M9EJkpdTm7UYWFO9kKCa_XrmD6SGYUm8Cu7XxOcysPm8iFWZGYO-y80oxgJh72IlS-joXjwP9N2IRn1QcSdkf8SveNjYnNtZ4qFXw",
    LIST_ID: 6,
    CONFIRM: false,                      // true once double opt-in is on in Brevo
    SENDER_EMAIL: "news@tunehoney.com",
    SENDER_NAME: "TuneHoney",
    LABEL: "Email me the weekly TuneHoney newsletter"
  }
};
