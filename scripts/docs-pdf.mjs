// Makes a PDF of every document in docs, with its diagrams drawn, in docs/pdf.
// Run "npm run docs" after changing a document. Give names to make only those: npm run docs -- database api
import { chromium } from "@playwright/test";
import { Marked } from "marked";
import { mkdir, readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const docs = new URL("docs/", root);
const read = (path, encoding = "utf8") => readFile(new URL(path, root), encoding);
const REPOSITORY = "https://github.com/MohamedImran7868/Mira/blob/main/";
const WHEN = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Asia/Kuala_Lumpur" }).format();
const { version } = JSON.parse(await read("package.json"));

const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const plain = (html) => html.replace(/<[^>]+>/g, "");
// The same names that GitHub gives to headings, so links between documents keep working.
const anchor = (html) =>
  plain(html)
    .toLowerCase()
    .replace(/&[a-z0-9#]+;/g, "")
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");

/** A document is called after its title, such as "Mira Database Design.pdf". */
const fileOf = (title) => `Mira ${title}.pdf`;
const titleOf = (markdown) => markdown.match(/^# (.+)$/m)[1];

/** All links go to GitHub, so they work wherever the PDF is opened: to the other PDFs and to the code. */
const linkTo = (href, titles) => {
  if (/^(https?:|mailto:|#)/.test(href)) return href;
  const { pathname, hash } = new URL(href, docs);
  const path = decodeURIComponent(pathname.slice(root.pathname.length));
  if (/^docs\/[\w-]+\.md$/.test(path) && path !== "docs/README.md")
    return `${REPOSITORY}docs/pdf/${encodeURIComponent(fileOf(titles.get(path.slice(5, -3))))}`;
  return REPOSITORY + path + hash;
};

const toHtml = async (markdown, titles) => {
  const headings = [];
  const pictures = new Map();
  for (const [, path] of markdown.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
    const kind = path.endsWith(".svg") ? "svg+xml" : path.split(".").at(-1);
    pictures.set(path, `data:image/${kind};base64,${await read(`docs/${path}`, "base64")}`);
  }
  let figures = 0;
  const figure = (title, body) =>
    `<figure>${body}<figcaption>Figure ${(figures += 1)}: ${escape(title)}</figcaption></figure>`;
  const renderer = {
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens);
      const id = anchor(html);
      if (depth === 2 || depth === 3) headings.push({ id, html: plain(html), depth });
      return `<h${depth} id="${id}">${html}</h${depth}>`;
    },
    link({ href, tokens }) {
      return `<a href="${linkTo(href, titles)}">${this.parser.parseInline(tokens)}</a>`;
    },
    // A picture stands alone in its paragraph, and a figure can't be inside one.
    paragraph({ tokens }) {
      const [only] = tokens;
      if (tokens.length === 1 && only.type === "image")
        return figure(only.text, `<img alt="" src="${pictures.get(only.href)}">`);
      return `<p>${this.parser.parseInline(tokens)}</p>`;
    },
    image({ href, text }) {
      return `<img alt="${text}" src="${pictures.get(href)}">`;
    },
    code({ text, lang }) {
      if (lang !== "mermaid") return `<pre><code>${escape(text)}</code></pre>`;
      const title = text.match(/accTitle: (.+)/)?.[1];
      if (!title) throw new Error(`A diagram has no accTitle: ${text.slice(0, 80)}`);
      return figure(title, `<div class="diagram">${escape(text)}</div>`);
    },
  };
  return { body: new Marked({ renderer }).parse(markdown), headings };
};

const STYLE = `
  * { box-sizing: border-box }
  body { font: 10pt/1.5 Figtree; color: #17263b; margin: 0 }
  header { display: flex; align-items: center; gap: 12pt; padding-bottom: 12pt; border-bottom: 1.5pt solid #2f5486 }
  header svg { width: 46pt; flex: none }
  header p { margin: 0; color: #4a5a72 }
  h1 { font-size: 25pt; line-height: 1.15; margin: 0 0 3pt; color: #2f5486; letter-spacing: -0.02em }
  h2 { font-size: 16pt; margin: 22pt 0 6pt; color: #2f5486 }
  h3 { font-size: 12pt; margin: 15pt 0 4pt }
  h1, h2, h3 { break-after: avoid }
  p { margin: 0 0 7pt; orphans: 3; widows: 3 }
  ul, ol { margin: 0 0 7pt; padding-left: 16pt }
  li { margin: 2pt 0 }
  a { color: #2b5c9e; text-decoration: none }
  nav { margin: 14pt 0 12pt; padding: 10pt 14pt; background: #f6f9fd; border-radius: 6pt; break-inside: avoid }
  nav b { display: block; margin-bottom: 3pt }
  nav div { columns: 2; column-gap: 20pt }
  nav a { display: block; break-inside: avoid; padding: 1pt 0 }
  nav .inner { padding-left: 11pt; font-size: 9pt }
  table { width: 100%; border-collapse: collapse; margin: 4pt 0 11pt; font-size: 8.5pt; line-height: 1.4 }
  th, td { border: 0.6pt solid #b9c6d8; padding: 3.5pt 5.5pt; text-align: left; vertical-align: top; overflow-wrap: break-word }
  th { background: #e6eef8 }
  thead:not(:has(th:not(:empty))) { display: none }
  td img { display: block; max-width: 100%; max-height: 95mm; margin: 2pt auto }
  tr { break-inside: avoid }
  code { font: 0.9em "DejaVu Sans Mono", Consolas, monospace; background: #f0f3f8; border-radius: 2pt; padding: 0 2pt }
  pre { background: #f0f3f8; border-radius: 5pt; padding: 8pt 10pt; white-space: pre-wrap; break-inside: avoid }
  pre code { padding: 0; background: none }
  blockquote { margin: 0 0 7pt; padding-left: 10pt; border-left: 2pt solid #9db2cf }
  figure { margin: 10pt 0 13pt; text-align: center; break-inside: avoid }
  figure img, figure svg { max-width: 100%; max-height: 222mm }
  .diagram .messageText { paint-order: stroke; stroke: #fff !important; stroke-width: 4px !important }
  figcaption { margin-top: 5pt; font-size: 9pt; font-weight: 700 }`;

const DIAGRAMS = {
  startOnLoad: false,
  theme: "base",
  fontFamily: "Figtree",
  flowchart: { nodeSpacing: 35, rankSpacing: 32, padding: 9, wrappingWidth: 300 },
  sequence: { wrap: true, width: 140, actorMargin: 45, messageFontSize: 15, height: 46 },
  themeVariables: {
    primaryColor: "#eaf2fc",
    primaryBorderColor: "#2f5486",
    primaryTextColor: "#17263b",
    lineColor: "#3d4c63",
    secondaryColor: "#f2fbf7",
    tertiaryColor: "#f6f9fd",
    noteBkgColor: "#fff3c9",
  },
};

const edge = (left, right) =>
  `<div style="width:100%;margin:0 18mm;display:flex;justify-content:space-between;font:8px Helvetica,Arial,sans-serif;color:#5b6a80"><span>${left}</span><span>${right}</span></div>`;

const wanted = process.argv.slice(2);
const files = (await readdir(docs)).filter((file) => file.endsWith(".md") && file !== "README.md");
const all = files.map((file) => file.slice(0, -3));
const titles = new Map(await Promise.all(all.map(async (name) => [name, titleOf(await read(`docs/${name}.md`))])));
const names = all.filter((name) => !wanted.length || wanted.includes(name));
const font = await read("src/app/styles/figtree.woff2", "base64");
const logo = await read("public/logo.svg");
await mkdir(new URL("pdf/", docs), { recursive: true });
const browser = await chromium.launch();
for (const name of names) {
  const markdown = await read(`docs/${name}.md`);
  const title = titles.get(name);
  const { body, headings } = await toHtml(markdown.replace(/^# .+$/m, ""), titles);
  const contents = headings.map(
    ({ id, html, depth }) => `<a href="#${id}"${depth === 3 ? ' class="inner"' : ""}>${html}</a>`,
  );
  const page = await browser.newPage({ viewport: { width: 660, height: 900 } });
  await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title} | Mira</title>
    <style>@font-face { font-family: Figtree; src: url(data:font/woff2;base64,${font}); font-weight: 300 900 }${STYLE}</style>
    </head><body><header>${logo}<div><h1>${title}</h1><p>Mira ${version}, ${WHEN}</p></div></header>
    ${headings.length > 3 ? `<nav><b>Contents</b><div>${contents.join("")}</div></nav>` : ""}${body}</body></html>`);
  await page.evaluate(() => document.fonts.load("16px Figtree"));
  await page.addScriptTag({ path: new URL("node_modules/mermaid/dist/mermaid.min.js", root).pathname });
  await page.evaluate(async (settings) => {
    window.mermaid.initialize(settings);
    await window.mermaid.run({ querySelector: ".diagram" });
  }, DIAGRAMS);
  await page.pdf({
    path: fileURLToPath(new URL(`pdf/${encodeURIComponent(fileOf(title))}`, docs)),
    format: "A4",
    margin: { top: "20mm", bottom: "18mm", left: "18mm", right: "18mm" },
    displayHeaderFooter: true,
    headerTemplate: edge("Mira documentation", title),
    footerTemplate: edge("Prepared by Mohamed Imran", '<span class="pageNumber"></span>'),
    printBackground: true,
    tagged: true,
    outline: true,
  });
  await page.close();
}
await browser.close();
