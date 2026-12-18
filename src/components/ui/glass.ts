import { cn } from "@utils/cn";

/** Shared glass / elevated surface tokens (Luminous Precision). */
export const GLASS_SURFACE_CLASS =
  "border border-outline-variant/35 bg-card/80 shadow-card backdrop-blur-xl";

export const GLASS_SURFACE_INTERACTIVE_CLASS = cn(
  GLASS_SURFACE_CLASS,
  "transition-[box-shadow,border-color,background-color] duration-normal ease-standard",
  "hover:border-outline-variant/50 hover:bg-card/90",
);