// Makes a PDF of every document in docs, with its diagrams drawn, in docs/pdf.
// Run "npm run docs" after changing a document. Give names to make only those: npm run docs -- user-manual
import { chromium } from "@playwright/test";
import { Marked } from "marked";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";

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

/** A document is called after its title, such as "Mira System Design.pdf". */
const fileOf = (title) => `Mira ${title}.pdf`;
const titleOf = (markdown) => markdown.match(/^# (.+)$/m)[1];
/** The text between the title and the first chapter says what the document is about. */
const aboutOf = (markdown) => markdown.match(/^# .+\n+([^\n#]+)/)[1];
const chaptersOf = (markdown) => markdown.slice(markdown.indexOf("\n## "));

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
  const figures = [];
  const pictures = new Map();
  for (const [, path] of markdown.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
    const kind = path.endsWith(".svg") ? "svg+xml" : path.split(".").at(-1);
    pictures.set(path, `data:image/${kind};base64,${await read(`docs/${path}`, "base64")}`);
  }
  let chapter = 0;
  let section = 0;
  const numberFor = (depth) => {
    if (depth === 2) [chapter, section] = [chapter + 1, 0];
    if (depth === 3) section += 1;
    return depth === 2 ? `${chapter}` : depth === 3 ? `${chapter}.${section}` : "";
  };
  const figure = (title, body) => {
    const id = `figure-${figures.length + 1}`;
    const label = `Figure ${figures.length + 1}: ${escape(title)}`;
    figures.push({ id, label });
    return `<figure id="${id}">${body}<figcaption>${label}</figcaption></figure>`;
  };
  const renderer = {
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens);
      const id = anchor(html);
      if (
        markdown.split("\n").filter((line) => /^#+ /.test(line) && anchor(line.replace(/^#+ /, "")) === id).length > 1
      )
        throw new Error(`Two headings are called "${plain(html)}", so links can't tell them apart`);
      const number = numberFor(depth);
      if (number) headings.push({ id, number, html: plain(html), depth });
      return `<h${depth} id="${id}">${number && `<span class="number">${number}</span>`}${html}</h${depth}>`;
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
  return { body: new Marked({ renderer }).parse(markdown), headings, figures };
};

const STYLE = `
  * { box-sizing: border-box }
  body { font: 10pt/1.5 Figtree; color: #17263b; margin: 0 }
  .cover { height: 253mm; display: flex; flex-direction: column; break-after: page }
  .cover svg { width: 84pt; margin-top: 44mm }
  .cover h1 { font-size: 40pt; line-height: 1.1; letter-spacing: -0.02em; margin: 4pt 0 10pt; color: #2f5486 }
  .cover .name { font-size: 15pt; font-weight: 600; margin: 24pt 0 0; color: #4a5a72 }
  .cover .about { font-size: 13pt; max-width: 120mm; color: #33445e }
  .cover dl { margin: auto 0 0; padding-top: 12pt; border-top: 1.5pt solid #2f5486; display: grid; grid-template-columns: 30mm 1fr; gap: 3pt 0 }
  .cover dt { color: #4a5a72 }
  .cover dd { margin: 0; font-weight: 600 }
  h2 { font-size: 21pt; line-height: 1.2; margin: 0 0 9pt; color: #2f5486; break-before: page }
  h3 { font-size: 13.5pt; margin: 18pt 0 5pt; color: #2f5486 }
  h4 { font-size: 11pt; margin: 13pt 0 4pt }
  h2, h3, h4 { break-after: avoid }
  .number { display: inline-block; min-width: 1.6em; padding-right: 0.5em }
  p { margin: 0 0 7pt; orphans: 3; widows: 3 }
  p:has(+ table) { break-after: avoid }
  ul, ol { margin: 0 0 7pt; padding-left: 16pt }
  li { margin: 2pt 0 }
  a { color: #2b5c9e; text-decoration: none }
  nav { break-after: page }
  nav b { display: block; font-size: 21pt; color: #2f5486; margin-bottom: 8pt }
  nav b + a { margin-top: 0 }
  nav .figures { margin-top: 22pt; break-inside: avoid-page }
  nav .figures b { font-size: 15pt }
  nav a { display: flex; align-items: baseline; gap: 5pt; color: inherit; padding: 1.2pt 0 }
  nav a::before { content: ""; order: 1; flex: 1; border-bottom: 0.8pt dotted #9db2cf }
  nav i { order: 2; font-style: normal; min-width: 14pt; text-align: right }
  nav .chapter { font-weight: 700; margin-top: 6pt }
  nav .section { padding-left: 17pt }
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

const pageStyle = (title) => {
  const small = "font: 7pt Figtree; color: #5b6a80";
  return `@page { size: A4; margin: 20mm 18mm 18mm;
      @top-left { content: "Mira"; ${small} } @top-right { content: "${title}"; ${small} }
      @bottom-left { content: "Version ${version}, ${WHEN}"; ${small} } @bottom-right { content: counter(page); ${small} } }
    @page :first { @top-left { content: none } @top-right { content: none } @bottom-left { content: none } @bottom-right { content: none } }`;
};

/** The page of each heading and figure, read from the link targets that Chrome writes into the PDF. */
const pagesIn = (pdf) => {
  const text = pdf.toString("latin1");
  const objects = new Map(
    [...text.matchAll(/(?:^|\n)(\d+) 0 obj\s([\s\S]*?)\nendobj/g)].map(([, id, body]) => [id, body]),
  );
  const inOrder = (id) => {
    const kids = objects.get(id).match(/\/Kids\s*\[([^\]]*)\]/)?.[1];
    return kids ? [...kids.matchAll(/(\d+) 0 R/g)].flatMap(([, kid]) => inOrder(kid)) : [id];
  };
  const order = inOrder(text.match(/\/Type\s*\/Catalog[\s\S]*?\/Pages (\d+) 0 R/)[1]);
  const targets = text.matchAll(/\/([^\s/[\]<>()]+)\s*\[(\d+) 0 R\s*\/XYZ/g);
  return new Map(
    [...targets].map(([, name, page]) => [
      name.replace(/#([0-9A-Fa-f]{2})/g, (_, code) => String.fromCharCode(parseInt(code, 16))),
      order.indexOf(page) + 1,
    ]),
  );
};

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
  const { body, headings, figures } = await toHtml(chaptersOf(markdown), titles);
  const line = (id, kind, html) => `<a class="${kind}" href="#${id}"><span>${html}</span><i></i></a>`;
  const contents = headings.map(({ id, number, html, depth }) =>
    line(id, depth === 2 ? "chapter" : "section", `<span class="number">${number}</span>${html}`),
  );
  const list =
    figures.length > 3
      ? `<div class="figures"><b>Figures</b>${figures.map(({ id, label }) => line(id, "", label)).join("")}</div>`
      : "";
  const page = await browser.newPage({ viewport: { width: 660, height: 900 } });
  await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title} | Mira</title>
    <style>@font-face { font-family: Figtree; src: url(data:font/woff2;base64,${font}); font-weight: 300 900 }${STYLE}${pageStyle(title)}</style>
    </head><body><section class="cover">${logo}<p class="name">Mira</p><h1>${title}</h1><p class="about">${aboutOf(markdown)}</p>
    <dl><dt>Project</dt><dd>Mira</dd><dt>Version</dt><dd>${version}</dd><dt>Date</dt><dd>${WHEN}</dd><dt>Prepared by</dt><dd>Mohamed Imran</dd></dl></section>
    <nav><b>Contents</b>${contents.join("")}${list}</nav>${body}</body></html>`);
  await page.evaluate(() => document.fonts.load("16px Figtree"));
  await page.addScriptTag({ path: new URL("node_modules/mermaid/dist/mermaid.min.js", root).pathname });
  await page.evaluate(async (settings) => {
    window.mermaid.initialize(settings);
    await window.mermaid.run({ querySelector: ".diagram" });
  }, DIAGRAMS);
  const print = () => page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
  // Printed twice: the first shows on which page everything lands, for the contents.
  const pages = pagesIn(await print());
  await page.evaluate((found) => {
    for (const row of document.querySelectorAll("nav a")) {
      const number = found[decodeURIComponent(row.hash.slice(1))];
      if (!number) throw new Error(`No page found for ${row.hash}`);
      row.querySelector("i").textContent = number;
    }
  }, Object.fromEntries(pages));
  await writeFile(new URL(`pdf/${encodeURIComponent(fileOf(title))}`, docs), await print());
  await page.close();
}
await browser.close();
