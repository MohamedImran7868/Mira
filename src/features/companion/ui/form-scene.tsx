import { type ComponentType, type ReactNode, type SyntheticEvent, useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib";
import { Title } from "@/shared/ui";
import { type Answer, type PipKind, usePipSays } from "../model/pip-says";
import type { PipControls } from "../lib/pip";
import { Backdrop } from "./backdrop";
import styles from "./form-scene.module.css";
import { Pip } from "./pip";
import { Bench, Cottage, Letterbox, Phone, YoungTree } from "./scene-parts";

const PICTURES = {
  cottage: Cottage,
  tree: YoungTree,
  letterbox: Letterbox,
  bench: Bench,
  phone: Phone,
} satisfies Record<string, ComponentType<{ typed: number }>>;

type Props = {
  picture: keyof typeof PICTURES;
  /** What this form asks for, which decides what Pip says. */
  kind: PipKind;
  title: ReactNode;
  text: ReactNode;
  /** Changes when the form was sent, so the letter flies off. */
  sentCount?: number;
  children: ReactNode;
};

/** Ticking a consent box never moves the scene: nobody should agree because it looks fun. */
const BOXES = "input:not([type=checkbox], [type=hidden])";
const isBox = (target: EventTarget): target is HTMLInputElement =>
  target instanceof HTMLInputElement && target.matches(BOXES);
const allBoxes = (form: Element) => [...form.querySelectorAll<HTMLInputElement>(BOXES)];

/** The picture and the hills around a sign-in form. It answers what the person types, together with Pip. */
export const FormScene = ({ picture, kind, title, text, sentCount = 0, children }: Props) => {
  const pip = useRef<PipControls>(null);
  const [answered, setAnswered] = useState(0);
  const [typed, setTyped] = useState(0);
  const says = usePipSays(kind);
  const Picture = PICTURES[picture];

  const react = (when: Answer["when"], event: SyntheticEvent<HTMLDivElement>) => {
    if (!isBox(event.target)) return;
    const boxes = allBoxes(event.currentTarget);
    const isGood = (box: HTMLInputElement) =>
      Boolean(box.value.trim()) && box.checkValidity() && !(box.minLength > 0 && box.value.length < box.minLength);
    setAnswered(boxes.filter(isGood).length);
    // The length of a password stays between the person and their keyboard.
    if (kind === "code") setTyped(event.target.value.length);
    const isPassword = event.target.type === "password";
    pip.current?.hide(isPassword && when !== "left");
    const line = says({
      when,
      box: isPassword ? "password" : event.target === boxes[0] ? "first" : "other",
      type: event.target.type,
      value: event.target.value.trim(),
      isGood: isGood(event.target),
      isAllGood: boxes.every(isGood),
    });
    if (line) pip.current?.ask(line.text, line.move);
  };

  const hello = says({ when: "hello" });
  useEffect(() => {
    if (hello && !answered) pip.current?.ask(hello.text);
  }, [hello, answered]);

  const thanks = says({ when: "sent" });
  useEffect(() => {
    if (sentCount && thanks) pip.current?.ask(thanks.text, thanks.move);
  }, [sentCount]); // eslint-disable-line react-hooks/exhaustive-deps -- only when it is sent, not when the words change

  return (
    <main className={styles.page} data-hills>
      <Backdrop />
      <div className={cn(styles.side, styles[picture])} data-answered={Math.min(answered, 3)}>
        <svg
          key={sentCount}
          className={cn(styles.picture, sentCount > 0 && styles.sent)}
          viewBox="0 0 300 320"
          preserveAspectRatio="xMaxYMax meet"
          aria-hidden="true"
        >
          <Picture typed={typed} />
        </svg>
        <div className={styles.words}>
          <Title>{title}</Title>
          <p>{text}</p>
        </div>
        <div className={styles.ledge}>
          <Pip place="scene" ref={pip} />
        </div>
      </div>
      <div
        className={styles.form}
        onFocus={(event) => react("came", event)}
        onInput={(event) => react("typed", event)}
        onBlur={(event) => react("left", event)}
      >
        {children}
      </div>
    </main>
  );
};
