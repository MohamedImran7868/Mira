import { createContext, type FocusEvent, type PointerEvent, type ReactNode, useContext, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./tip.module.css";

type Tip = { x: number; y: number; title: string; lines: string[] };
const TipContext = createContext<(tip: Tip | null) => void>(() => undefined);

/** For charts that work out their own place, such as a line you move along. */
export const useShowTip = () => useContext(TipContext);

/** Spread this on any mark. Pointing at it or reaching it with the keyboard shows the words. */
export const tip = (title: string, ...lines: string[]) =>
  ({ tabIndex: 0, "data-tip": title, "data-tip-lines": lines.join("\n") }) as const;

const EDGE = 8;

/** Watches every mark inside it, so a mark needs no code of its own. */
export const TipArea = ({ children }: { children: ReactNode }) => {
  const [shown, setShown] = useState<Tip | null>(null);
  const showFor = (event: PointerEvent | FocusEvent) => {
    const mark = (event.target as Element).closest<HTMLElement | SVGElement>("[data-tip]");
    if (!mark) return;
    const box = mark.getBoundingClientRect();
    setShown({
      x: box.left + box.width / 2,
      y: box.top,
      title: mark.dataset.tip ?? "",
      lines: mark.dataset.tipLines?.split("\n").filter(Boolean) ?? [],
    });
  };
  const hide = () => setShown(null);
  return (
    <TipContext value={setShown}>
      <div className={styles.area} onPointerOver={showFor} onPointerOut={hide} onFocus={showFor} onBlur={hide}>
        {children}
      </div>
      {shown &&
        createPortal(
          <div
            className={styles.tip}
            style={{ "--x": `${Math.max(EDGE, shown.x)}px`, "--y": `${shown.y}px` }}
            aria-hidden="true"
          >
            <b>{shown.title}</b>
            {shown.lines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>,
          document.body,
        )}
    </TipContext>
  );
};
