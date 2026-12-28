import type { ReactNode } from "react";
import { useSiteState } from "@/shared/api";
import { telLink } from "@/shared/lib";
import styles from "./bubbles.module.css";

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Bold words, and the numbers we know become calls. Any other number stays plain, because an AI can make one up. */
const withLinks = (line: string, numbers: string[]): ReactNode[] => {
  const known = numbers.map(escape).join("|");
  return line.split(new RegExp(`(\\*\\*.+?\\*\\*|(?<!\\d)(?:${known})(?!\\d))`)).map((part, index) => {
    if (part.startsWith("**") && part.length > 4) {
      return <b key={index}>{withLinks(part.slice(2, -2), numbers)}</b>;
    }
    if (numbers.includes(part)) {
      return (
        <a key={index} href={telLink(part)}>
          {part}
        </a>
      );
    }
    return part;
  });
};

/** Mira's reply: paragraphs, bold words and simple lists. Nothing in it is ever read as HTML. */
export const ReplyText = ({ text }: { text: string }) => {
  const { helplines } = useSiteState();
  const numbers = ["999", ...helplines.map((line) => line.number)].sort((a, b) => b.length - a.length);
  const blocks: { isList: boolean; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) {
      blocks.push({ isList: false, lines: [] });
      continue;
    }
    const isList = /^\s*[-*] /.test(line);
    const last = blocks.at(-1);
    const words = isList ? line.replace(/^\s*[-*] /, "") : line;
    if (last && last.isList === isList && last.lines.length) last.lines.push(words);
    else blocks.push({ isList, lines: [words] });
  }
  return blocks
    .filter((block) => block.lines.length)
    .map(({ isList, lines }, index) =>
      isList ? (
        <ul key={index} className={styles.list}>
          {lines.map((line, at) => (
            <li key={at}>{withLinks(line, numbers)}</li>
          ))}
        </ul>
      ) : (
        <p key={index}>{withLinks(lines.join("\n"), numbers)}</p>
      ),
    );
};
