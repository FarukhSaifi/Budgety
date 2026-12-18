import { ICON_SYSTEM } from "@constants";

import { cn } from "@utils/cn";

/** Shared light-motion flags for design-system primitives. */
export type DsMotionProps = {
  /** Soft hover elevation (cards / surfaces). */
  interactive?: boolean;
  /** Click/press scale feedback (buttons, tappable rows). */
  press?: boolean;
  /** Soft enter animation. */
  enter?: boolean;
  /** Stagger delay for enter (0–2). */
  enterDelay?: 0 | 1 | 2;
};

export function dsMotionClassName({
  interactive = false,
  press = false,
  enter = false,
  enterDelay = 0,
}: DsMotionProps): string {
  return cn(
    interactive && ICON_SYSTEM.CARD_HOVER_CLASS,
    press && ICON_SYSTEM.PRESS_CLASS,
    enter && "motion-section-enter",
    enter && enterDelay === 1 && "motion-section-enter-delay-1",
    enter && enterDelay === 2 && "motion-section-enter-delay-2",
  );
}
