import { clamp } from "@/shared/lib";

const WORD_GAP = 0.055;

type Setup = { bubble: HTMLElement; perch: HTMLElement; /** Over Pip's head. Otherwise beside it. */ isAbove: boolean };

/** What Pip says. The words come one after another, and stay for as long as they take to read. */
export const createBubble = ({ bubble, perch, isAbove }: Setup) => {
  const words = document.createElement("span");
  bubble.replaceChildren(words);
  let said = "";
  let spokenAt = 0;
  let readAt = 0;

  return {
    say(text: string, isNew: boolean) {
      if (said === text) return;
      said = text;
      if (!text) return;
      const now = performance.now() / 1000;
      const each = text.split(" ");
      spokenAt = now + each.length * WORD_GAP;
      readAt = spokenAt + 1.5 + text.length * 0.05;
      words.replaceChildren(
        ...each.flatMap((word, index) => {
          const span = document.createElement("span");
          span.textContent = word;
          span.style.animationDelay = `${(index * WORD_GAP).toFixed(3)}s`;
          return index ? [" ", span] : [span];
        }),
      );
      // A bubble that is already open grows or shrinks to the next words.
      bubble.style.transition = isNew ? "none" : "";
      bubble.style.width = `${words.offsetWidth + 1}px`;
      bubble.style.height = `${words.offsetHeight}px`;
    },
    isTalking: (now: number) => said !== "" && now < spokenAt,
    isRead: (now: number) => now > readAt,
    /** Keeps the bubble next to Pip and inside the page, with its tail towards Pip. */
    place(x: number, lift: number, shown: number, size: number) {
      const width = bubble.offsetWidth;
      const room = perch.clientWidth;
      const isOnLeft = x - size / 2 - width - 12 >= 0;
      const left = isAbove
        ? clamp(x - width / 2, 0, Math.max(0, room - width))
        : isOnLeft
          ? x - size / 2 - width - 10
          : Math.min(x + size / 2 + 10, Math.max(0, room - width));
      const tail = clamp(x - left, 18, Math.max(18, width - 18));
      bubble.dataset.tail = isAbove ? "below" : isOnLeft ? "right" : "left";
      bubble.style.setProperty("--tail", `${tail.toFixed(1)}px`);
      const origin = isAbove ? `${tail.toFixed(1)}px 100%` : isOnLeft ? "100% 70%" : "0 70%";
      bubble.style.transformOrigin = origin;
      bubble.style.transform = `translate(${left.toFixed(1)}px, ${((1 - shown) * 5 - lift).toFixed(1)}px) scale(${(0.7 + 0.3 * shown).toFixed(3)})`;
      bubble.style.opacity = clamp(shown * 1.3).toFixed(2);
    },
  };
};
