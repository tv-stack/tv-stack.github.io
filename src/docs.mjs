// The docs pages: docs/<lang>/<path>.md becomes the page /<lang>/<path> (English without the
// prefix), docs/<lang>/<path>/index.md the page /<lang>/<path>/. Today they hold the docs of the
// stack repository's packages (docs/en/stack/...: https://tv-stack.github.io/stack/).
//
// A top folder (docs/en/stack) is one docs site with one sidebar: its index.md first, then one group
// per subfolder (docs/en/stack/micro), the group's index.md first, the rest by `order`. Frontmatter:
//
//   title        the page's title (h1, sidebar, <title>)
//   description  one sentence under the title and in <meta name="description">
//   order        its place in the sidebar, within its group
//   nav          (an index.md only) the group's label in the sidebar, e.g. @tv-stack/micro
//   source       (a top index.md only) the repository the docs describe, for the "Source" link
//
// Every English page needs the same page in every language, with the same order (checked here).
// Links are written as English site paths (/stack/micro/host#errors); on a translated page they go
// to the same language.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { frontmatter, render } from "./markdown.mjs";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Reads every docs page; returns the pages by language and the problems found. */
export function readDocs(root, locales, defaultLocale) {
  const problems = [];
  const byLocale = {};
  for (const l of locales) {
    const dir = join(root, "docs", l);
    let files = [];
    try {
      files = readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".md"));
    } catch {}
    byLocale[l] = new Map(
      files.map((file) => {
        const { data, body } = frontmatter(readFileSync(join(dir, file), "utf8"));
        const key = file.replace(/\\/g, "/").replace(/\.md$/, "");
        const path = "/" + key.replace(/(^|\/)index$/, "$1");
        if (!data.title) problems.push(`docs/${l}/${file}: no title`);
        if (!data.description) problems.push(`docs/${l}/${file}: no description`);
        if (typeof data.order !== "number") problems.push(`docs/${l}/${file}: no order`);
        return [key, { key, path, file: `docs/${l}/${file}`, data, body }];
      }),
    );
  }
  const en = byLocale[defaultLocale];
  for (const l of locales) {
    if (l === defaultLocale) continue;
    for (const [key, page] of en) {
      const own = byLocale[l].get(key);
      if (!own) problems.push(`docs/${l}/${key}.md is missing (the translation of ${page.file})`);
      else if (own.data.order !== page.data.order) problems.push(`${own.file}: order ${own.data.order}, English has ${page.data.order}`);
    }
    for (const key of byLocale[l].keys()) if (!en.has(key)) problems.push(`docs/${l}/${key}.md has no English page`);
  }
  return { byLocale, problems };
}

/** The sidebar of a docs site: its top page, then each group with its pages. */
function sidebar(pages, top) {
  const inSite = [...pages.values()].filter((p) => p.key === `${top}/index` || p.key.startsWith(`${top}/`));
  const groups = new Map();
  for (const p of inSite) {
    const rest = p.key.slice(top.length + 1).split("/");
    const group = rest.length > 1 ? rest[0] : "";
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(p);
  }
  const sort = (list) => list.sort((a, b) => (a.key.endsWith("/index") ? -1 : b.key.endsWith("/index") ? 1 : a.data.order - b.data.order));
  return [...groups.entries()]
    .map(([group, list]) => ({ group, index: list.find((p) => p.key.endsWith("index")), pages: sort(list) }))
    .sort((a, b) => (a.group === "" ? -1 : b.group === "" ? 1 : (a.index?.data.order ?? 0) - (b.index?.data.order ?? 0)));
}

const COPY = `(function(){var t=document.documentElement.getAttribute("data-copy")||"Copy",d=document.documentElement.getAttribute("data-copied")||"Copied";document.querySelectorAll(".doc pre").forEach(function(p){var b=document.createElement("button");b.type="button";b.className="copy";b.textContent=t;b.addEventListener("click",function(){var c=p.querySelector("code").textContent;(navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(function(){b.textContent=d;setTimeout(function(){b.textContent=t},1500)},function(){})});p.appendChild(b)})})()`;

/**
 * Renders every docs page. `page` is the site's page shell (src/build.mjs); returns
 * [site path, html] pairs.
 */
export function buildDocs({ byLocale, locales, defaultLocale, strings, page }) {
  const prefix = (l) => (l === defaultLocale ? "" : `/${l}`);
  const out = [];
  const en = byLocale[defaultLocale];
  const docPaths = new Set([...en.values()].map((p) => p.path.replace(/\/$/, "")));
  for (const l of locales) {
    const t = strings[l];
    const pages = byLocale[l];
    // An English site path to a docs page becomes the same page in this language.
    const link = (href) => {
      const [path, hash] = href.split("#");
      const bare = path.replace(/\/$/, "");
      if (path.startsWith("/") && docPaths.has(bare)) return `${prefix(l)}${path}${hash !== undefined ? `#${hash}` : ""}`;
      return href;
    };
    for (const p of pages.values()) {
      const top = p.key.split("/")[0];
      const topPage = pages.get(`${top}/index`);
      const groups = sidebar(pages, top);
      const flat = groups.flatMap((g) => g.pages);
      const at = flat.indexOf(p);
      const { html, headings } = render(p.body, { link });
      const toc = headings.filter((h) => h.level <= 3);
      const groupOf = groups.find((g) => g.pages.includes(p));
      const href = (q) => `${prefix(l)}${q.path}`;
      const nav = groups
        .map((g) => {
          const label = g.group ? esc(g.index?.data.nav ?? g.index?.data.title ?? g.group) : esc(topPage?.data.nav ?? topPage?.data.title ?? top);
          const items = g.pages
            .map((q) => {
              const text = q.key.endsWith("index") ? t.docsOverview : q.data.title;
              return `<li><a href="${href(q)}"${q === p ? ' aria-current="page"' : ""}>${esc(text)}</a></li>`;
            })
            .join("");
          return `<div class="side-group"><div class="kicker">${label}</div><ul>${items}</ul></div>`;
        })
        .join("");
      const tocList = toc.length
        ? `<ul>${toc.map((h) => `<li class="l${h.level}"><a href="#${h.id}">${esc(h.text)}</a></li>`).join("")}</ul>`
        : "";
      const prev = flat[at - 1];
      const next = flat[at + 1];
      const pager = (q, cls, label) =>
        q ? `<a class="${cls}" href="${href(q)}"><span class="kicker">${esc(label)}</span><span>${esc(q.data.title)}</span></a>` : "<span></span>";
      const kicker = groupOf?.group ? groupOf.index?.data.nav ?? groupOf.group : topPage?.data.nav ?? top;
      const source = topPage?.data.source;
      const edit = `https://github.com/tv-stack/tv-stack.github.io/blob/main/${p.file}`;
      const body = `<div class="wrap docs">
<aside class="side" aria-label="${esc(t.docsPages)}"><nav>${nav}</nav></aside>
<article class="doc">
<details class="mobile-nav"><summary>${esc(t.docsPages)}</summary><nav>${nav}</nav></details>
<div class="kicker">${esc(kicker)}</div>
<h1>${esc(p.data.title)}</h1>
<p class="standfirst">${esc(p.data.description)}</p>
${toc.length ? `<details class="mobile-toc"><summary>${esc(t.docsToc)}</summary>${tocList}</details>` : ""}
${html}<nav class="pager" aria-label="${esc(t.docsPager)}">${pager(prev, "prev", t.docsPrev)}${pager(next, "next", t.docsNext)}</nav>
<p class="doc-foot"><a href="${edit}">${esc(t.docsEdit)}</a>${source ? ` · <a href="${esc(source)}">${esc(t.source)}</a>` : ""}</p>
</article>
<aside class="toc" aria-label="${esc(t.docsToc)}">${toc.length ? `<div class="kicker">${esc(t.docsToc)}</div>${tocList}` : ""}</aside>
</div>`;
      const title = `${p.data.title} · ${kicker} · tv-stack`;
      out.push([
        `${prefix(l)}${p.path}`,
        page({
          l,
          path: p.path,
          title,
          description: p.data.description,
          body,
          htmlAttrs: ` data-copy="${esc(t.docsCopy)}" data-copied="${esc(t.docsCopied)}"`,
          scripts: `<script>${COPY}</script>`,
        }),
      ]);
    }
  }
  return out;
}
