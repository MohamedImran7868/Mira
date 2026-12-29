import { useEffect, useRef } from "react";

const NEAR = 160;
const toBottom = () => window.scrollTo({ top: document.documentElement.scrollHeight });

/** Keeps the newest words in view while they arrive, unless the person scrolled up to read. */
export const useNewestInView = (chatKey: string, count: number, growing: number): void => {
  const isFollowing = useRef(true);
  useEffect(() => {
    const onScroll = () => {
      const page = document.documentElement;
      isFollowing.current = page.scrollHeight - window.scrollY - window.innerHeight < NEAR;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!count) return;
    isFollowing.current = true;
    toBottom();
  }, [chatKey, count]);
  useEffect(() => {
    if (growing && isFollowing.current) toBottom();
  }, [growing]);
};
