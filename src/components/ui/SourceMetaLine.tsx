"use client";

import { Text } from "./Text";

export interface SourceMetaLineProps {
  /** Segments joined with middle dot (bank, card, import source, etc.). */
  parts: Array<string | null | undefined>;
  className?: string;
  "aria-label"?: string;
}

/** Quiet secondary line for auto-generated source / origin metadata. */
export function SourceMetaLine({ parts, className, "aria-label": ariaLabel }: SourceMetaLineProps) {
  const label = parts.map((p) => (p != null ? String(p).trim() : "")).filter(Boolean).join(" · ");
  if (!label) return null;
  return (
    <span aria-label={ariaLabel} title={label} className={className}>
      <Text variant="caption" color="muted" truncate>
        {label}
      </Text>
    </span>
  );
}