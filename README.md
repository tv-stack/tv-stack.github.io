# tv-stack.github.io

The tv-stack organisation's homepage, https://tv-stack.github.io/: one card per stack, and the
gallery of every stack's demo apps at `/apps`. English, and Vietnamese under `/vi/`; light and dark.

GitHub Pages serves the `main` branch as it is (Settings > Pages: Deploy from a branch, `main`,
`/ (root)`). Each stack publishes its own site under its own path from its own repository: tvui is
at https://tv-stack.github.io/tvui/ (tv-stack/tvui deploys it). Nothing else writes to this
repository; change it through pull requests.

## Files

| Path                  | What                                                                          |
| --------------------- | ----------------------------------------------------------------------------- |
| `data/stacks.json`    | The stacks on the homepage, one entry each                                    |
| `data/apps.json`      | The apps in the gallery, one entry each, each naming its stack                |
| `data/redirects.json` | Old URLs and where they go now                                                |
| `src/strings.json`    | The page text, per language                                                   |
| `src/site.css`        | The style, inlined into every page                                            |
| `src/build.mjs`       | Writes the pages from the above (plain Node 22+, no dependencies)             |
| `src/serve.mjs`       | A local server that answers like Pages                                        |
| the rest              | Built pages (`index.html`, `apps.html`, `vi/...`, `404.html`, ...): committed |

## Change the site

```bash
node src/build.mjs          # writes the pages; fails on bad data or a broken internal link
node src/build.mjs --check  # what CI runs: the committed pages match the sources
```

Commit the sources and the built pages together. Never edit a built page by hand.

### Add a stack

Add an entry to `data/stacks.json`:

```json
{
  "id": "my-stack",
  "name": "my-stack",
  "url": { "en": "/my-stack/", "vi": "/my-stack/vi/" },
  "logo": "/my-stack/favicon.svg",
  "description": { "en": "One or two sentences.", "vi": "Một hai câu." },
  "tags": ["Short", "labels"],
  "source": "https://github.com/tv-stack/my-stack"
}
```

`url` is one path, or one per language. `logo` (a square image), `tags` and `source` are optional;
without a logo the card shows the name's first letters.

### Add an app

Add an entry to `data/apps.json`. `stack` must be an `id` from `data/stacks.json`; the gallery groups
the apps by stack and names it on each card.

```json
{
  "slug": "my-app",
  "stack": "my-stack",
  "name": { "en": "My app", "vi": "Ứng dụng của tôi" },
  "description": { "en": "What it is.", "vi": "Nó là gì." },
  "image": "/my-stack/apps/my-app/home.jpg",
  "tags": ["TV · 1920×1080"],
  "about": { "en": "/my-stack/apps/my-app", "vi": "/my-stack/vi/apps/my-app" },
  "preview": "/my-stack/apps/my-app/preview/",
  "source": "https://github.com/tv-stack/my-stack/tree/main/apps/my-app"
}
```

The app, its intro page (`about`, optional) and its 16:9 screenshot (`image`, optional) stay on the
stack's own site; this repository only links to them.

### Redirects

The tvui docs and its OTT demo were served at the root before they moved to `/tvui`. To keep those
links working:

- `data/redirects.json` `paths`: `"/a": "/b"` sends `/a` and `/a/` to `/b`; a key that ends in `/`
  sends everything under it (`"/apps/ott/preview/": "/tvui/apps/ott/preview/"` keeps the app's deep
  links). The build writes a small page for each key, and `404.html` handles the paths under them.
- `fallback` (`/tvui`): `404.html` sends any other missing path to `/tvui<path>`, where tvui's own
  404 page answers what it does not have. It never does this for a reader who came from `/tvui/...`,
  so the two sites cannot send a URL back and forth.

The query string and the `#fragment` are kept.

## Try it locally

```bash
node src/serve.mjs                                   # http://localhost:4400/
# With tvui's site under /tvui, as on GitHub (build tvui first, in its repository:
#   SITE_URL=http://localhost:4400 BASE_PATH=/tvui pnpm --filter "website..." build)
node src/serve.mjs /tvui=../tvui/website/dist
```

`--port <n>` picks another port (rebuild tvui with the same `SITE_URL`).
