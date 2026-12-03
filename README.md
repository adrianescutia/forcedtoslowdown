# forcedtoslowdown.com

Website for **Forced to Slow Down**: body mechanics for runners finding their way back. Built with [Docusaurus](https://docusaurus.io/) 3.

- `/` homepage: `src/pages/index.tsx`, sections in `src/components/home/`
- `/blog`: free posts (`blog/`)
- `/guides`: drill guides (`docs/`)

## Develop

```bash
bun install      # or npm install
bun run start    # dev server
bun run build    # production build into ./build
```

## Strava data

The homepage charts and stats read `src/data/strava-monthly.json`, generated from:

- `data/strava-monthly.csv`: monthly Strava export (running km, runs, longest run, pace, gym sessions, phase)
- `data/events.json`: key moments shown on the chart, keyed by `YYYY-MM`

After updating either file, regenerate the JSON:

```bash
bun run data     # or: node scripts/strava-to-json.mjs
```

## Newsletter

Sign-up forms use HubSpot collected forms while `customFields.newsletterAction` in `docusaurus.config.ts` is empty. Set that field to a provider's form endpoint to post to it instead.

The newsletter forms use HubSpot non-HubSpot forms (account 21339207). Enable **Collect data from website forms** in HubSpot and verify a production submission under Marketing → Forms → Non-HubSpot. HubSpot's tracking code loads regardless of consent and may also collect other forms on the site. It also loads in development, so test submissions may reach the real HubSpot account. Its collected forms do not provide a server confirmation to this website. Configure PDF delivery in HubSpot separately; the site does not send the routine.

## Tracking and consent

`marketing.config.ts` configures Google Tag Manager, the Reddit Pixel, HubSpot, and the consent version. Configure every tag in GTM to respect the relevant Consent Mode settings; a container can otherwise load tags independently of the banner. Reddit loads only with advertising consent and honors Global Privacy Control. Cookie choices are stored locally, not in a server-side consent log. Increment `consent.version` when trackers or the privacy policy change.

## Customised theme components (swizzled)

| Component | Type | What it does |
| --- | --- | --- |
| `src/theme/Footer` | eject | Brand footer with disclaimer and link columns |
| `src/theme/BlogPostItem/Footer` | wrap | Adds the free-routine sign-up under every blog post |
| `src/theme/DocItem/Footer` | wrap | Adds the safety note to every guide |

Brand tokens (colours, fonts) live in `src/css/custom.css`.

## Brand assets

The mark is the **ember crest**. Text in every logo is outlined (Anton), so the SVGs need no fonts.

| File (`static/img/brand/`) | Use |
| --- | --- |
| `ftsd-crest.svg` / `.png` | The mark on its own: favicon, watermark, avatar detail |
| `ftsd-crest-white.svg`, `ftsd-crest-ink.svg` | One-colour crest for photos, print, embroidery |
| `ftsd-logo-horizontal-on-dark.svg` / `-on-light` | Primary logo: crest + FORCED TO SLOW DOWN |
| `ftsd-logo-horizontal-white.svg` | One-colour logo for busy or orange backgrounds |
| `ftsd-logo-stacked-on-dark.svg` / `-on-light` | Square-ish spaces: video end cards, merch |
| `ftsd-acronym-on-dark.svg` / `-on-light` | FTSD lockup for tight spots and quick mentions |
| `ftsd-badge.svg` / `.png` | FTSD tile: avatars, stickers, video watermark |
| `ftsd-app-icon.svg` | Source for the app / home-screen icons |

Site icons: `static/img/favicon.svg` (+ `favicon-32.png`, `/favicon.ico`), `/apple-touch-icon.png`, `/icon-192.png`, `/icon-512.png`, `/site.webmanifest`. Share image: `static/img/social-card.png` (1200×630).

Colours: ember `#FC4C02`, flame core `#FFC23D`, night `#12100D`, bone `#F6EFE3`, ink `#16130F`. On light backgrounds use the `-on-light` files; never put the colour logo on orange (use the white version).

## TODO

- PDF delivery automation in HubSpot
- Paid guides: checkout and gated content
