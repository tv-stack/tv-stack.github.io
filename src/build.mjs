// Builds the tv-stack site (https://tv-stack.github.io/) from the data files: the homepage that
// lists the stacks, the gallery of every stack's apps, the redirects for old URLs and the 404 page.
// Plain Node (22 or later), no dependencies. GitHub Pages serves the main branch as it is, so the
// built files are committed next to their sources.
//
//   node src/build.mjs           write the site into the repository root
//   node src/build.mjs --check   fail if a committed file differs from what the build writes
//
// Sources: data/stacks.json (one entry per stack), data/apps.json (one entry per app, each naming
// its stack), data/redirects.json (old URLs), src/strings.json (the words, per language), docs/
// (the docs pages, Markdown per language: see src/docs.mjs).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDocs, readDocs } from "./docs.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));
const stacks = read("data/stacks.json");
const apps = read("data/apps.json");
const redirects = read("data/redirects.json");
const strings = read("src/strings.json");
const css = readFileSync(join(root, "src/site.css"), "utf8").trim();
// The docs pages' own style, added after the site's on those pages only.
const docsCss = readFileSync(join(root, "src/docs.css"), "utf8").trim();

// English is the default and has no prefix; every other language lives under /<lang>/.
const LOCALES = Object.keys(strings);
const DEFAULT = "en";
const ORIGIN = "https://tv-stack.github.io";

// ---- Checks: a mistake in the data fails the build instead of publishing a broken card. ----
const problems = [];
const need = (cond, msg) => cond || problems.push(msg);
const localized = (v) => v && LOCALES.every((l) => typeof v[l] === "string" && v[l]);
const ids = new Set();
for (const s of stacks) {
  need(/^[a-z0-9-]+$/.test(s.id ?? ""), `stack ${JSON.stringify(s.id)}: id must be kebab case`);
  need(!ids.has(s.id), `stack ${s.id}: duplicate id`);
  ids.add(s.id);
  need(s.name, `stack ${s.id}: name is missing`);
  need(typeof s.url === "string" ? s.url : localized(s.url), `stack ${s.id}: url is missing (a path, or one per language)`);
  need(localized(s.description), `stack ${s.id}: description needs ${LOCALES.join(", ")}`);
  for (const d of s.docs ?? []) need(d.name && (typeof d.url === "string" ? d.url : localized(d.url)), `stack ${s.id}: each docs entry needs a name and a url`);
}
const slugs = new Set();
for (const a of apps) {
  need(/^[a-z0-9-]+$/.test(a.slug ?? ""), `app ${JSON.stringify(a.slug)}: slug must be kebab case`);
  need(!slugs.has(`${a.stack}/${a.slug}`), `app ${a.slug}: duplicate in ${a.stack}`);
  slugs.add(`${a.stack}/${a.slug}`);
  need(ids.has(a.stack), `app ${a.slug}: stack "${a.stack}" is not in data/stacks.json`);
  need(localized(a.name), `app ${a.slug}: name needs ${LOCALES.join(", ")}`);
  need(localized(a.description), `app ${a.slug}: description needs ${LOCALES.join(", ")}`);
  need(typeof a.preview === "string" && a.preview, `app ${a.slug}: preview is missing`);
}
for (const [from, to] of Object.entries(redirects.paths ?? {})) {
  need(from.startsWith("/") && to.startsWith("/"), `redirect ${from}: both paths start with /`);
}
for (const l of LOCALES) for (const k of Object.keys(strings[DEFAULT])) need(strings[l][k], `src/strings.json: "${k}" is missing in ${l}`);
const docs = readDocs(root, LOCALES, DEFAULT);
problems.push(...docs.problems);
if (problems.length) {
  console.error(`The data has ${problems.length} problem(s):\n  ${problems.join("\n  ")}`);
  process.exit(1);
}

// ---- HTML helpers ----
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const prefix = (l) => (l === DEFAULT ? "" : `/${l}`);
const pick = (v, l) => (v && typeof v === "object" ? v[l] ?? v[DEFAULT] : v);
const stackOf = (id) => stacks.find((s) => s.id === id);

// The light / dark choice: "theme" in localStorage holds "light", "dark" or "system", the same key
// and values the tvui site uses, so one choice carries across the whole origin.
const themeBoot = `(function(d){try{var v=localStorage.getItem("theme");if(v==="light"||v==="dark")d.setAttribute("data-theme",v)}catch(e){}})(document.documentElement)`;
const themeToggle = `(function(d){var b=document.getElementById("theme");if(!b)return;b.hidden=false;b.addEventListener("click",function(){var c=d.getAttribute("data-theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"),n=c==="dark"?"light":"dark";d.setAttribute("data-theme",n);try{localStorage.setItem("theme",n)}catch(e){}})})(document.documentElement)`;

const sun = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;

/** A whole page: head, header with the nav and the switches, the main content, the footer. */
function page({ l, path, title, description, body, head = "", noindex = false, htmlAttrs = "", scripts = "", style = "" }) {
  const t = strings[l];
  const href = (p) => `${prefix(l)}${p}`;
  const alternates = LOCALES.map((o) => `<link rel="alternate" hreflang="${o}" href="${ORIGIN}${prefix(o)}${path}">`).join("");
  // The language switch, to the same page in the other language (not on the 404 page, which has
  // every language in it).
  const other = noindex ? undefined : LOCALES.find((o) => o !== l);
  const nav = [
    ["/", t.navHome],
    ["/apps", t.navApps],
  ]
    .map(([p, label]) => `<a href="${href(p)}"${p === path ? ' aria-current="page"' : ""}>${esc(label)}</a>`)
    .join("");
  return `<!doctype html>
<html lang="${l}"${htmlAttrs}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">\n' : `<link rel="canonical" href="${ORIGIN}${prefix(l)}${path}">${alternates}\n`}<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta name="color-scheme" content="light dark">
<script>${themeBoot}</script>
${head}<style>${css}${style}</style>
</head>
<body>
<header class="top"><div class="wrap top-in">
<a class="brand" href="${href("/")}"><img src="/favicon.svg" alt="" width="22" height="22">tv-stack</a>
<nav class="nav" aria-label="${esc(t.navLabel)}">${nav}</nav>
<div class="tools">
${other ? `<a class="lang" href="${prefix(other)}${path}" hreflang="${other}" lang="${other}">${esc(strings[other].languageName)}</a>` : ""}
<button id="theme" class="icon" type="button" aria-label="${esc(t.theme)}" title="${esc(t.theme)}" hidden>${sun}</button>
</div>
</div></header>
<main>${body}</main>
<footer class="foot"><div class="wrap foot-in"><span>tv-stack</span><a href="https://github.com/tv-stack">github.com/tv-stack</a></div></footer>
<script>${themeToggle}</script>
${scripts}</body>
</html>
`;
}

const tags = (list) => (list?.length ? `<ul class="tags">${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "");
const button = (href, label, solid = false) => `<a class="btn${solid ? " solid" : ""}" href="${esc(href)}">${esc(label)}</a>`;

function home(l) {
  const t = strings[l];
  const cards = stacks
    .map((s) => {
      const count = apps.filter((a) => a.stack === s.id).length;
      const url = pick(s.url, l);
      const logo = s.logo
        ? `<img class="logo" src="${esc(s.logo)}" alt="" width="40" height="40">`
        : `<span class="logo mono" aria-hidden="true">${esc(s.name.slice(0, 2))}</span>`;
      return `<article class="card stack">
<div class="stack-head">${logo}<h2><a href="${esc(url)}">${esc(s.name)}</a></h2></div>
<p>${esc(s.description[l])}</p>
${tags(s.tags)}
<div class="actions">${s.docs ? s.docs.map((d, i) => button(pick(d.url, l), d.name, i === 0)).join("") : button(url, t.openStack, true)}${count ? button(`${prefix(l)}/apps#${s.id}`, t.stackApps.replace("{n}", count)) : ""}${s.source ? button(s.source, t.source) : ""}</div>
</article>`;
    })
    .join("\n");
  const body = `<section class="hero"><div class="wrap">
<div class="kicker">${esc(t.homeKicker)}</div>
<h1>${esc(t.homeTitle)}</h1>
<p class="lead">${esc(t.homeLead)}</p>
</div></section>
<section class="band"><div class="wrap">
<div class="kicker">${esc(t.stacksKicker)}</div>
<div class="grid">${cards}</div>
</div></section>`;
  return page({ l, path: "/", title: t.homeHtmlTitle, description: t.homeLead, body });
}

function gallery(l) {
  const t = strings[l];
  const groups = stacks
    .map((s) => ({ s, list: apps.filter((a) => a.stack === s.id) }))
    .filter((g) => g.list.length)
    .map(({ s, list }) => {
      const cards = list
        .map((a) => {
          const about = pick(a.about, l);
          const main = about ?? a.preview;
          return `<article class="card app">
${a.image ? `<a href="${esc(main)}" tabindex="-1" aria-hidden="true"><img src="${esc(a.image)}" alt="" width="1280" height="720" loading="lazy"></a>` : ""}
<div class="app-body">
<div class="kicker">${esc(t.fromStack.replace("{stack}", s.name))}</div>
<h3><a href="${esc(main)}">${esc(a.name[l])}</a></h3>
<p>${esc(a.description[l])}</p>
${tags(a.tags)}
<div class="actions">${button(a.preview, t.openPreview, true)}${about ? button(about, t.aboutApp) : ""}${a.source ? button(a.source, t.source) : ""}</div>
</div>
</article>`;
        })
        .join("\n");
      return `<section class="group" id="${esc(s.id)}"><h2><a href="${esc(pick(s.url, l))}">${esc(s.name)}</a></h2><div class="grid">${cards}</div></section>`;
    })
    .join("\n");
  const body = `<section class="hero"><div class="wrap">
<div class="kicker">${esc(t.appsKicker)}</div>
<h1>${esc(t.appsTitle)}</h1>
<p class="lead">${esc(t.appsLead)}</p>
${groups || `<p>${esc(t.noApps)}</p>`}
</div></section>`;
  return page({ l, path: "/apps", title: t.appsHtmlTitle, description: t.appsLead, body });
}

// A page that only sends the reader on, with its query and fragment. Pages serves files with a
// 200, so a stub is better than leaving the old URL to the 404 page.
function stub(to) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${ORIGIN}${esc(to)}">
<script>location.replace(${JSON.stringify(to)}+location.search+location.hash)</script>
<noscript><meta http-equiv="refresh" content="0; url=${esc(to)}"></noscript>
</head>
<body><p><a href="${esc(to)}">${esc(to)}</a></p></body>
</html>
`;
}

// The 404 page. Before anything is drawn, its script sends an old URL on:
// 1. a path under a key of data/redirects.json "paths" (longest first): "/a/" maps /a/<rest> to
//    <to><rest>; "/a" maps /a and /a/ only;
// 2. any other path to <fallback><path>: the tvui docs were served at the root before they moved to
//    /tvui, so their old links land there; the stack's own 404 page answers what it does not have.
//    It does not do this for a reader who came from <fallback>/... (that site sent them here), so
//    the two sites can never bounce a URL between them.
function notFound() {
  const rules = Object.entries(redirects.paths ?? {}).sort((a, b) => b[0].length - a[0].length);
  const fallback = redirects.fallback ?? "";
  const send = `(function(l,r,f){var p=l.pathname,i,k,to=null;for(i=0;i<r.length;i++){k=r[i][0];if(k.slice(-1)==="/"?p.indexOf(k)===0:(p===k||p===k+"/")){to=r[i][1]+(k.slice(-1)==="/"?p.slice(k.length):"");break}}if(to===null&&f&&p.indexOf(f+"/")!==0&&p!==f){var ref="";try{ref=new URL(document.referrer).pathname}catch(e){}if(!(document.referrer.indexOf(l.origin)===0&&ref.indexOf(f+"/")===0))to=f+p}if(to!==null)l.replace(to+l.search+l.hash)})(location,${JSON.stringify(rules)},${JSON.stringify(fallback)})`;
  const body = LOCALES.map((l) => {
    const t = strings[l];
    return `<section class="hero nf" lang="${l}"><div class="wrap">
<div class="kicker">404</div>
<h1>${esc(t.notFoundTitle)}</h1>
<p class="lead">${esc(t.notFoundText)}</p>
<div class="actions">${button(`${prefix(l)}/`, t.navHome, true)}${button(`${prefix(l)}/apps`, t.navApps)}</div>
</div></section>`;
  }).join("\n");
  // One file for every language: show the section in the URL's language (/vi/... is Vietnamese).
  const show = `(function(d){var m=location.pathname.match(/^\\/([a-z]{2})(\\/|$)/);d.setAttribute("data-lang",m&&${JSON.stringify(LOCALES)}.indexOf(m[1])>0?m[1]:"en")})(document.documentElement)`;
  const hide = `.nf{display:none}${LOCALES.map((l) => `html[data-lang="${l}"] .nf[lang="${l}"]`).join(",")}{display:block}html:not([data-lang]) .nf[lang="${DEFAULT}"]{display:block}`;
  return page({
    l: DEFAULT,
    path: "/404",
    title: strings[DEFAULT].notFoundTitle,
    description: strings[DEFAULT].notFoundText,
    head: `<script>${send}</script>\n<script>${show}</script>\n<style>${hide}</style>\n`,
    body,
    noindex: true,
  });
}

// ---- The files. Every page is written as x.html and x/index.html, so /x and /x/ both load. ----
const files = new Map();
const put = (path, html) => {
  // path is a site path: "/" or "/apps" or "/vi/".
  const p = path.replace(/^\/|\/$/g, "");
  if (!p) return files.set("index.html", html);
  files.set(`${p}.html`, html);
  files.set(`${p}/index.html`, html);
};
for (const l of LOCALES) {
  put(`${prefix(l)}/`, home(l));
  put(`${prefix(l)}/apps`, gallery(l));
}
for (const [path, html] of buildDocs({ byLocale: docs.byLocale, locales: LOCALES, defaultLocale: DEFAULT, strings, page: (o) => page({ ...o, style: `\n${docsCss}` }) })) put(path, html);
for (const [from, to] of Object.entries(redirects.paths ?? {})) {
  if (from.endsWith("/")) files.set(`${from.slice(1)}index.html`, stub(to));
  else put(from, stub(to));
}
files.set("404.html", notFound());
files.set(".nojekyll", "");

const check = process.argv.includes("--check");
const stale = [];
for (const [file, content] of files) {
  const out = join(root, file);
  if (check) {
    if (!existsSync(out) || readFileSync(out, "utf8") !== content) stale.push(file);
    continue;
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, content);
}
if (check && stale.length) {
  console.error(`Not built from the current sources: ${stale.join(", ")}.\nRun \`node src/build.mjs\` and commit the result.`);
  process.exit(1);
}

// Internal links: every href and src on this origin must name a file this build writes, except
// under the path of a stack whose site is built elsewhere (tvui: its own repository checks it). A
// #fragment must name an id on the page it points at.
const own = new Set([...files.keys()]);
const builtHere = (s) => [...own].some((f) => `/${f}`.startsWith(s));
const elsewhere = stacks.map((s) => pick(s.url, DEFAULT)).filter((u) => u.startsWith("/") && !builtHere(u));
const fileOf = (p) => {
  const f = p.replace(/^\//, "");
  if (p.endsWith("/")) return own.has(`${f}index.html`) ? `${f}index.html` : undefined;
  if (own.has(f)) return f;
  if (own.has(`${f}.html`)) return `${f}.html`;
  return existsSync(join(root, f)) ? f : undefined;
};
const idsOf = (file) => new Set([...(files.get(file) ?? "").matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]));
const broken = [];
for (const [file, html] of files) {
  for (const [, url] of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const u = url.startsWith(ORIGIN) ? url.slice(ORIGIN.length) : url;
    if (u.startsWith("#")) {
      if (u.length > 1 && !idsOf(file).has(decodeURIComponent(u.slice(1)))) broken.push(`${file}: ${url} (no such id)`);
      continue;
    }
    if (!u.startsWith("/") || u.startsWith("//")) continue;
    const [path, hash] = u.split("#");
    const bare = path.split("?")[0];
    if (elsewhere.some((s) => bare.startsWith(s))) continue;
    const target = fileOf(bare);
    if (!target) broken.push(`${file}: ${url}`);
    else if (hash && target.endsWith(".html") && !idsOf(target).has(decodeURIComponent(hash))) broken.push(`${file}: ${url} (no such id)`);
  }
}
if (broken.length) {
  console.error(`Broken internal links:\n  ${broken.join("\n  ")}`);
  process.exit(1);
}
console.log(`${check ? "Checked" : "Wrote"} ${files.size} files: ${stacks.length} stack(s), ${apps.length} app(s), ${LOCALES.join(" + ")}; internal links resolve.`);
