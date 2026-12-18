# tv-stack.github.io

The tv-stack organisation's homepage, https://tv-stack.github.io/: one card per stack, the
gallery of every stack's apps at `/apps`, and the docs of the stack repository's packages at
the site root: `@js-stack/micro` at `/micro/`, `@js-stack/hot-update` at `/hot-update/`,
`@js-stack/api` at `/api/`, `@js-stack/player` at `/player/`, `@tv-stack/nativescript` at
`/nativescript/` and `@tv-stack/cli` at `/cli/`.
English, and Vietnamese under `/vi/`; light and dark.

GitHub Pages serves the `main` branch as it is (Settings > Pages: Deploy from a branch, `main`,
`/ (root)`). tv-ui publishes its own site under its own path from its own repository
(https://tv-stack.github.io/tv-ui/, deployed by tv-stack/tv-ui). The docs of
[tv-stack/stack](https://github.com/tv-stack/stack) are built here, from `docs/`. Nothing else writes to this
repository; change it through pull requests.

## Files

| Path                  | What                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| `data/stacks.json`    | The stacks on the homepage, one entry each                                                       |
| `data/apps.json`      | The apps in the gallery, one entry each, each naming its stack                                   |
| `data/redirects.json` | Old URLs and where they go now                                                                   |
| `src/strings.json`    | The page text, per language                                                                      |
| `docs/<lang>/`        | The docs pages, Markdown, one file per page per language (see Docs below)                        |
| `src/site.css`        | The style, inlined into every page                                                               |
| `src/build.mjs`       | Writes the pages from the above (plain Node 22+, no dependencies)                                |
| `src/docs.mjs`        | The docs pages: sidebar, table of contents, previous and next, the checks                        |
| `src/markdown.mjs`    | The small Markdown renderer the docs use                                                         |
| `src/serve.mjs`       | A local server that answers like Pages                                                           |
| `logos/`              | Logos of the stacks built here (source files, not built)                                         |
| the rest              | Built pages (`index.html`, `apps.html`, `micro/...`, `hot-update/...`, `api/...`, `vi/...`, ...): committed |

## Change the site

```bash
node src/build.mjs          # writes the pages; fails on bad data or a broken internal link
node src/build.mjs --check  # what CI runs: the committed pages match the sources
npm ci && npm run lint      # oxlint over src/ (CI fails on errors, not warnings); npm run lint:fix fixes what it can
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

`url` is one path, or one per language. A stack whose `url` is its docs built here (`docs/`) sets
`"docs": true`: its button reads "Docs" instead of "Open" (`@js-stack/micro`, `@js-stack/hot-update`, `@js-stack/api`, `@js-stack/player`, `@tv-stack/nativescript` and `@tv-stack/cli` each have such a card). `logo` (a square image), `tags` and `source` are optional;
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

The tv-ui docs and its OTT app were served at the root, then at `/tvui` (the repository was
tv-stack/tvui), before they moved to `/tv-ui`. To keep those links working:

- `data/redirects.json` `paths`: `"/a": "/b"` sends `/a` and `/a/` to `/b`; a key that ends in `/`
  sends everything under it (`"/apps/ott/preview/": "/tv-ui/apps/ott/preview/"` keeps the app's deep
  links). The build writes a small page for each key, and `404.html` handles the paths under them.
- `"/tvui/": "/tv-ui/"` sends every page of the site's former path, and its deep links, to the same page
  under `/tv-ui`.
- `fallback` (`/tv-ui`): `404.html` sends any other missing path to `/tv-ui<path>`, where tv-ui's own
  404 page answers what it does not have. It never does this for a reader who came from `/tv-ui/...`,
  so the two sites cannot send a URL back and forth.

The query string and the `#fragment` are kept.

## Docs

`docs/en/micro/`, `docs/en/hot-update/`, `docs/en/api/`, `docs/en/player/`,
`docs/en/nativescript/` and `docs/en/cli/` hold the docs of `@js-stack/micro`, `@js-stack/hot-update`,
`@js-stack/api`, `@js-stack/player`, `@tv-stack/nativescript` and `@tv-stack/cli`, and `docs/vi/` their Vietnamese translation. `docs/<lang>/<path>.md` becomes the page `/<path>` (English) or
`/vi/<path>`; an `index.md` is its folder's page (`docs/en/micro/index.md` is `/micro/`). All docs pages share one sidebar, one group per top
folder.
The pages are the long form of the package READMEs in tv-stack/stack: a change to an API, an
option, a default, an error code or a limit there needs the same change here, in both languages,
in a pull request to this repository.

Each page starts with frontmatter:

```md
---
title: Host
description: One sentence, shown under the title and in search results.
order: 2
---
```

- `order` places it in the sidebar, within its folder; a folder's `index.md` comes first, its
  `order` places the folder's group, its `nav` names the group (`nav: "@js-stack/micro"`) and its
  `source` names the repository the group documents, for the "Source" link.
- Write links as English site paths (`/micro/host#create-micro-host`); on a Vietnamese page
  they go to the Vietnamese page. A heading linked from elsewhere gets a fixed id
  (`## Host {#host}`), so the link works in every language.
- The renderer (`src/markdown.mjs`) knows headings, paragraphs, `**bold**`, `` `code` ``, links,
  lists, tables and fenced code blocks. A block that starts with `<` is raw HTML up to the next blank
  line: the diagrams use it (`<div class="figure"><div class="lanes">…`, `<ol class="steps">…`;
  see the existing pages and `src/docs.css`).
- Nothing may scroll sideways, on a phone or a desktop: code blocks wrap, tables turn into stacked
  rows below 640px, the sidebar and the table of contents fold into the page on narrow screens.

The build fails when a page has no title, description or order, when an English page has no
translation (or a translation no English page, or another order), and on a broken link or `#id`.

## Try it locally

```bash
node src/serve.mjs                                   # http://localhost:4400/
# With tv-ui's site under /tv-ui, as on GitHub (build tv-ui first, in its repository:
#   SITE_URL=http://localhost:4400 BASE_PATH=/tv-ui pnpm --filter "website..." build)
node src/serve.mjs /tv-ui=../tv-ui/website/dist
```

`--port <n>` picks another port (rebuild tv-ui with the same `SITE_URL`).
