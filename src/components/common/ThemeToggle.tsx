"use client";

import { THEME_TOGGLE, UI_TEXT } from "@constants";

import { DarkModeIcon } from "@components/icons";
import { useTheme } from "@components/providers/ThemeProvider";

import { cn } from "@utils/cn";

import type { ThemePreference } from "@/lib/theme";

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "light", label: UI_TEXT.THEME_LIGHT },
  { value: "dark", label: UI_TEXT.THEME_DARK },
  { value: "system", label: UI_TEXT.THEME_SYSTEM },
];

/** Circular day/night control for TopBar — intentionally `rounded-full`, not square IconButton chrome */
export function ThemeToggleIconButton({ className }: { className?: string }) {
  const { toggleLightDark, resolved } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleLightDark}
      className={cn(THEME_TOGGLE.ICON_BTN_CLASS, className)}
      aria-label={UI_TEXT.TOGGLE_THEME}
      aria-pressed={resolved === "dark"}
      title={resolved === "dark" ? UI_TEXT.THEME_LIGHT : UI_TEXT.THEME_DARK}
    >
      <DarkModeIcon className="h-5 w-5" aria-hidden />
    </button>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { preference, resolved, setPreference, toggleLightDark } = useTheme();

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary-main">
            <DarkModeIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-brand-deep">{UI_TEXT.APPEARANCE}</p>
            <p className="text-xs text-on-surface-variant">
              {resolved === "dark" ? UI_TEXT.THEME_DARK : UI_TEXT.THEME_LIGHT}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleLightDark}
          className={THEME_TOGGLE.QUICK_PILL_CLASS}
          aria-label={UI_TEXT.TOGGLE_THEME}
        >
          {resolved === "dark" ? UI_TEXT.THEME_LIGHT : UI_TEXT.THEME_DARK}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setPreference(opt.value)}
            className={cn(
              "rounded-xl border px-2 py-2 text-xs font-semibold transition-colors",
              preference === opt.value
                ? "border-primary-main bg-primary-soft text-primary-main"
                : "border-outline-variant/60 bg-card text-on-surface-variant",
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}