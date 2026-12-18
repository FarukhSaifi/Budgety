"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

export interface UseSheetSwipeDismissOptions {
  enabled?: boolean;
  /** Minimum downward drag (px) before dismissing. */
  thresholdPx?: number;
}

/**
 * Touch / pointer swipe-down on a sheet header grabber to dismiss (Pro Max one-handed use).
 */
export function useSheetSwipeDismiss(
  sheetRef: RefObject<HTMLElement | null>,
  onDismiss: () => void,
  options: UseSheetSwipeDismissOptions = {},
) {
  const { enabled = true, thresholdPx = 72 } = options;
  const dragStartYRef = useRef<number | null>(null);
  const draggingRef = useRef(false);

  const resetTransform = useCallback(() => {
    const el = sheetRef.current;
    if (el) {
      el.style.transform = "";
      el.style.transition = "";
    }
  }, [sheetRef]);

  useEffect(() => {
    if (!enabled) return undefined;
    const sheet = sheetRef.current;
    if (!sheet) return undefined;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      draggingRef.current = true;
      dragStartYRef.current = e.clientY;
      sheet.setPointerCapture(e.pointerId);
      sheet.style.transition = "none";
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current || dragStartYRef.current == null) return;
      const delta = Math.max(0, e.clientY - dragStartYRef.current);
      sheet.style.transform = `translateY(${delta}px)`;
    };

    const finish = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      if (sheet.hasPointerCapture(e.pointerId)) {
        sheet.releasePointerCapture(e.pointerId);
      }
      const delta = dragStartYRef.current != null ? e.clientY - dragStartYRef.current : 0;
      dragStartYRef.current = null;
      resetTransform();
      if (delta >= thresholdPx) {
        onDismiss();
      }
    };

    sheet.addEventListener("pointerdown", onPointerDown);
    sheet.addEventListener("pointermove", onPointerMove);
    sheet.addEventListener("pointerup", finish);
    sheet.addEventListener("pointercancel", finish);

    return () => {
      sheet.removeEventListener("pointerdown", onPointerDown);
      sheet.removeEventListener("pointermove", onPointerMove);
      sheet.removeEventListener("pointerup", finish);
      sheet.removeEventListener("pointercancel", finish);
      resetTransform();
    };
  }, [enabled, onDismiss, resetTransform, sheetRef, thresholdPx]);

  return resetTransform;
}