// A small Markdown renderer for the docs pages (docs/<lang>/**/*.md), with no dependencies. It
// covers what the docs use and nothing more:
//
// - headings (## and ###, with an optional {#id}), paragraphs, **bold**, `code`, [links](/path)
// - lists (- and 1.), nested by indenting the item's lines
// - tables (| a | b |, with a |---| line; \| is a | inside a cell)
// - fenced code blocks (```ts), lightly highlighted: comments, strings, keywords
// - raw HTML blocks (a line that starts with <, up to a blank line): the diagrams; their links
//   are rewritten like the others
//
// render(source, { link }) returns { html, headings }; link(href) rewrites every link (the
// language prefix of translated pages).

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** A heading's id: lower case, no accents, words joined with "-". */
export const slug = (text) =>
  text
    .replace(/<[^>]*>/g, "")
    .replace(/[`*]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function inline(text, opts) {
  const codes = [];
  let s = text.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  s = esc(s).replace(/\\\|/g, "|");
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    const url = opts.link ? opts.link(href) : href;
    const external = /^https?:/.test(url);
    return `<a href="${url}"${external ? ' rel="noopener"' : ""}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[i].replace(/\\\|/g, "|"))}</code>`);
}

const KEYWORDS = new Set(
  "import export from default const let var function return await async if else for of in new class extends type interface true false null undefined typeof as".split(
    " ",
  ),
);

/** Wraps comments, strings and keywords of a code block in spans (classes c, s, k). */
function highlight(code, lang) {
  if (!["ts", "tsx", "js", "jsx", "json", "bash", "sh", "kotlin", "xml", "html"].includes(lang)) return esc(code);
  const shell = lang === "bash" || lang === "sh";
  const xml = lang === "xml" || lang === "html";
  const re = xml
    ? /(<!--[\s\S]*?-->)|("[^"\n]*")/g
    : shell
      ? /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'[^'\n]*')/g
      : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b([a-z]+)\b/g;
  let out = "";
  let last = 0;
  for (const m of code.matchAll(re)) {
    // A # inside a word (a URL's fragment, $#) is not a shell comment.
    if (shell && m[1] && m.index > 0 && !/\s/.test(code[m.index - 1])) continue;
    if (m[3] && !KEYWORDS.has(m[3])) continue;
    out += esc(code.slice(last, m.index));
    const cls = m[1] ? "c" : m[2] ? "s" : "k";
    out += `<span class="${cls}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}

const cells = (line) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());

const isList = (line) => /^(\s*)([-*]|\d+\.)\s+/.test(line);
const startsBlock = (line) => /^(#{2,4}\s|```|<|\|)/.test(line) || isList(line);

function blocks(lines, opts, headings) {
  let html = "";
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    // A fenced code block.
    const fence = line.match(/^```(\w*)\s*$/);
    if (fence) {
      const body = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++]);
      i++;
      const lang = fence[1] || "text";
      html += `<pre data-lang="${lang}"><code>${highlight(body.join("\n"), lang)}</code></pre>\n`;
      continue;
    }
    // Raw HTML, up to a blank line.
    if (line.startsWith("<")) {
      const body = [];
      while (i < lines.length && lines[i].trim()) body.push(lines[i++]);
      const raw = body.join("\n").replace(/\shref="([^"]*)"/g, (_, href) => ` href="${opts.link ? opts.link(href) : href}"`);
      html += raw + "\n";
      continue;
    }
    const h = line.match(/^(#{2,4})\s+(.*?)(?:\s+\{#([\w-]+)\})?\s*$/);
    if (h) {
      const level = h[1].length;
      const text = inline(h[2], opts);
      const id = h[3] || slug(h[2]);
      headings.push({ level, id, text: text.replace(/<[^>]*>/g, "") });
      html += `<h${level} id="${id}"><a class="anchor" href="#${id}">${text}</a></h${level}>\n`;
      i++;
      continue;
    }
    // A table: a row, then |---|.
    if (line.startsWith("|") && /^\|?\s*:?-{3,}/.test(lines[i + 1] ?? "")) {
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].startsWith("|")) rows.push(cells(lines[i++]));
      const labels = head.map((c) => esc(c.replace(/`/g, "")));
      html += `<div class="table"><table><thead><tr>${head.map((c) => `<th>${inline(c, opts)}</th>`).join("")}</tr></thead><tbody>`;
      for (const r of rows)
        html += `<tr>${r.map((c, k) => `<td data-label="${labels[k] ?? ""}">${inline(c, opts)}</td>`).join("")}</tr>`;
      html += `</tbody></table></div>\n`;
      continue;
    }
    // A list: items at this indent; an item's other lines are indented under it.
    const item = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (item) {
      const indent = item[1].length;
      const ordered = /\d/.test(item[2]);
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
        if (!m || m[1].length !== indent || /\d/.test(m[2]) !== ordered) break;
        const body = [m[3]];
        i++;
        while (i < lines.length) {
          const next = lines[i];
          if (!next.trim()) {
            // A blank line inside an item only when the next line is still indented under it.
            if ((lines[i + 1] ?? "").match(/^\s*/)[0].length > indent && lines[i + 1].trim()) {
              body.push("");
              i++;
              continue;
            }
            break;
          }
          const lead = next.match(/^\s*/)[0].length;
          if (lead <= indent) break;
          body.push(next.slice(Math.min(lead, indent + m[2].length + 1)));
          i++;
        }
        items.push(body);
      }
      const tag = ordered ? "ol" : "ul";
      html += `<${tag}>`;
      for (const body of items) {
        const nested = body.findIndex((l, k) => k > 0 && (isList(l) || l.startsWith("```") || l === ""));
        if (nested < 0) html += `<li>${inline(body.join(" "), opts)}</li>`;
        else {
          const first = body.slice(0, nested).join(" ");
          html += `<li>${inline(first, opts)}${blocks(body.slice(nested), opts, headings)}</li>`;
        }
      }
      html += `</${tag}>\n`;
      continue;
    }
    // A paragraph.
    const para = [];
    while (i < lines.length && lines[i].trim() && !(para.length && startsBlock(lines[i]))) para.push(lines[i++].trim());
    html += `<p>${inline(para.join(" "), opts)}</p>\n`;
  }
  return html;
}

/** Splits a page into its frontmatter (key: value lines between ---) and its Markdown. */
export function frontmatter(source) {
  const m = source.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return { data: {}, body: source };
  const data = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) data[kv[1]] = /^-?\d+$/.test(kv[2]) ? Number(kv[2]) : kv[2].replace(/^"(.*)"$/, "$1");
  }
  return { data, body: source.slice(m[0].length) };
}

export function render(source, opts = {}) {
  const headings = [];
  const html = blocks(source.replace(/\r\n/g, "\n").split("\n"), opts, headings);
  return { html, headings };
}
