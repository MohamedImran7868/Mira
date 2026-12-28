// Makes the PDFs that people download from the privacy notice and the terms.
// Run "npm run legal" after changing a text in src/features/legal/content.
import { chromium } from "@playwright/test";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const read = (path, encoding = "utf8") => readFile(new URL(path, root), encoding);
const FILES = { en: "Mira-privacy-and-terms", ms: "Mira-privasi-dan-terma" };

const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const inline = (line) =>
  escape(line)
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/\[[^\]]+\]/g, "<mark>$&</mark>");

const toHtml = (markdown) =>
  markdown
    .trim()
    .split("\n")
    .map((line) => {
      if (line.startsWith("## ")) return `<h2>${inline(line.slice(3))}</h2>`;
      if (line.startsWith("# ")) return `<h1>${inline(line.slice(2))}</h1>`;
      if (line.startsWith("- ")) return `<li>${inline(line.slice(2))}</li>`;
      return line && `<p>${inline(line)}</p>`;
    })
    .join("\n")
    .replace(/(<li>.*<\/li>\n?)+/g, "<ul>$&</ul>");

const STYLE = `
  body { font: 11pt/1.5 Figtree; color: #17263b; margin: 0 }
  h1 { font-size: 25pt; margin: 0 0 4pt; color: #2f5486; letter-spacing: -0.02em }
  h2 { font-size: 13pt; margin: 15pt 0 3pt; break-after: avoid }
  p { margin: 0 0 6pt; break-inside: avoid }
  ul { margin: 0 0 6pt; padding-left: 15pt }
  li { margin: 2pt 0; break-inside: avoid }
  mark { background: #ffe9a8 }
  section + section { break-before: page }
  svg { width: 50px }`;

const font = await read("src/app/styles/figtree.woff2", "base64");
const logo = await read("public/logo.svg");
const browser = await chromium.launch();
for (const [language, name] of Object.entries(FILES)) {
  const sections = await Promise.all(
    ["privacy", "terms"].map(
      async (part) => `<section>${toHtml(await read(`src/features/legal/content/${part}.${language}.md`))}</section>`,
    ),
  );
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><html lang="${language}"><head><meta charset="utf-8"><title>${name}</title>
    <style>@font-face { font-family: Figtree; src: url(data:font/woff2;base64,${font}); font-weight: 300 900 }${STYLE}</style>
    </head><body>${logo}${sections.join("")}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: new URL(`public/legal/${name}.pdf`, root).pathname,
    format: "A4",
    margin: { top: "20mm", bottom: "18mm", left: "21mm", right: "21mm" },
    printBackground: true,
    tagged: true,
  });
  await page.close();
}
await browser.close();
