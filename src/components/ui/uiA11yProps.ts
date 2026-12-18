import type { HTMLAttributes } from "react";

/** Optional ARIA / role props forwarded to DS layout primitives. */
export type UiA11yProps = Pick<
  HTMLAttributes<HTMLElement>,
  | "role"
  | "aria-label"
  | "aria-labelledby"
  | "aria-describedby"
  | "aria-live"
  | "aria-atomic"
  | "aria-busy"
  | "aria-hidden"
  | "aria-current"
  | "aria-checked"
  | "aria-expanded"
  | "aria-controls"
  | "aria-selected"
  | "aria-pressed"
>;