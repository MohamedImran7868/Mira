import type { ReactNode } from "react";
import type { Language } from "@contract/api.ts";
import { DOCUMENTS, type LegalDocument } from "../model/documents";
import styles from "./legal-text.module.css";

/** Bold words, and parts still to be filled in between square brackets. */
const withMarks = (line: string): ReactNode[] =>
  line.split(/(\*\*.+?\*\*|\[[^\]]+\])/).map((part, index) => {
    if (part.startsWith("**")) return <b key={index}>{part.slice(2, -2)}</b>;
    if (part.startsWith("[")) return <mark key={index}>{part}</mark>;
    return part;
  });

type Block =
  | { kind: "title"; line: string }
  | { kind: "heading"; line: string }
  | { kind: "text"; line: string }
  | { kind: "list"; lines: string[] };

const toBlocks = (text: string): Block[] => {
  const blocks: Block[] = [];
  for (const line of text.trim().split("\n")) {
    const last = blocks.at(-1);
    if (line.startsWith("- ")) {
      if (last?.kind === "list") last.lines.push(line.slice(2));
      else blocks.push({ kind: "list", lines: [line.slice(2)] });
    } else if (line.startsWith("## ")) blocks.push({ kind: "heading", line: line.slice(3) });
    else if (line.startsWith("# ")) blocks.push({ kind: "title", line: line.slice(2) });
    else if (line) blocks.push({ kind: "text", line });
  }
  return blocks;
};

const show = (block: Block, index: number): ReactNode => {
  if (block.kind === "title") return <h2 key={index}>{block.line}</h2>;
  if (block.kind === "heading") return <h3 key={index}>{withMarks(block.line)}</h3>;
  if (block.kind === "text") return <p key={index}>{withMarks(block.line)}</p>;
  return (
    <ul key={index}>
      {block.lines.map((line) => (
        <li key={line}>{withMarks(line)}</li>
      ))}
    </ul>
  );
};

export const LegalText = ({ document, language }: { document: LegalDocument; language: Language }) => (
  <article className={styles.legal} lang={language}>
    {toBlocks(DOCUMENTS[language][document]).map(show)}
  </article>
);
