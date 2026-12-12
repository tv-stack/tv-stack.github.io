// Serves the site locally the way GitHub Pages serves it, to try it before a pull request:
// /x from x or x.html, /x/ from x/index.html, /x with only x/index.html as a redirect to /x/, and
// every missing path as the site's 404.html (with a 404 status). Pass a stack's built site to serve
// it under its own path too, as the org's Pages do (each project site has its own 404.html).
//
//   node src/serve.mjs [--port 4400] [/tv-ui=../tv-ui/website/dist ...]
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const at = args.indexOf("--port");
const port = at >= 0 ? Number(args[at + 1]) : 4400;
const sites = [
  ...args.filter((a) => a.includes("=")).map((a) => [a.slice(0, a.indexOf("=")).replace(/\/$/, ""), resolve(a.slice(a.indexOf("=") + 1))]),
  ["", join(dirname(fileURLToPath(import.meta.url)), "..")],
].sort((a, b) => b[0].length - a[0].length);
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff": "font/woff", ".woff2": "font/woff2", ".txt": "text/plain" };
const isFile = (p) => existsSync(p) && statSync(p).isFile();

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const path = decodeURIComponent(url.pathname);
  const [base, dir] = sites.find(([b]) => path === b || path.startsWith(`${b}/`));
  const rel = path.slice(base.length) || "/";
  const send = (status, file) => {
    res.writeHead(status, { "content-type": types[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  };
  if (rel.split("/").includes("..")) return send(404, join(dir, "404.html"));
  if (rel.endsWith("/")) {
    if (isFile(join(dir, rel, "index.html"))) return send(200, join(dir, rel, "index.html"));
  } else {
    const file = [join(dir, rel), join(dir, `${rel}.html`)].find(isFile);
    if (file) return send(200, file);
    if (isFile(join(dir, rel, "index.html"))) {
      res.writeHead(301, { location: `${path}/${url.search}` });
      return res.end();
    }
  }
  send(404, join(dir, "404.html"));
}).listen(port, () => {
  for (const [b, d] of sites) console.log(`http://localhost:${port}${b || ""}/  ->  ${d}`);
});
