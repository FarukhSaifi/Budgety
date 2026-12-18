"use client";

import { useEffect, useState } from "react";

import { BREAKPOINTS } from "@constants";

/**
 * Subscribes to `min-width` media query — `true` when viewport is at least `minWidthPx`.
 */
export function useMediaMinWidth(minWidthPx: number = BREAKPOINTS.MD): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia(`(min-width: ${minWidthPx}px)`);
    const sync = () => setMatches(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [minWidthPx]);

  return matches;
}