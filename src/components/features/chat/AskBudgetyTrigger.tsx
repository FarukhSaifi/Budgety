"use client";

import { UI_TEXT } from "@constants";

import { AutoAwesomeIcon } from "@components/icons";

import { useAppDispatch } from "@store/hooks";
import { toggleChatOpen } from "@store/slices/chatSlice";
import { cn } from "@utils/cn";

export interface AskBudgetyTriggerProps {
  className?: string;
  /** When true, show icon-only compact chip. */
  compact?: boolean;
}

/** Header chip to open Ask Budgety on mobile (floating FAB is desktop-only). */
export function AskBudgetyTrigger({ className, compact = false }: AskBudgetyTriggerProps) {
  const dispatch = useAppDispatch();

  return (
    <button
      type="button"
      onClick={() => dispatch(toggleChatOpen())}
      className={cn(
        "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary-soft/80 text-primary-main ring-1 ring-primary-main/15 transition hover:bg-primary-soft",
        compact ? "px-2.5" : "px-3",
        className,
      )}
      aria-label={UI_TEXT.ASK_BUDGETY}
    >
      <AutoAwesomeIcon className="h-5 w-5 shrink-0" aria-hidden />
      {!compact ? (
        <span className="max-w-[7rem] truncate text-xs font-semibold">{UI_TEXT.ASK_BUDGETY}</span>
      ) : null}
    </button>
  );
}