"use client";

import { UI_TEXT } from "@constants";

import { CheckIcon } from "@components/icons";

import { cn } from "@utils/cn";

export type ImportStep = 1 | 2 | 3;

const STEPS: { step: ImportStep; label: string }[] = [
  { step: 1, label: UI_TEXT.IMPORT_STEP_UPLOAD },
  { step: 2, label: UI_TEXT.IMPORT_STEP_REVIEW },
  { step: 3, label: UI_TEXT.IMPORT_STEP_FINISH },
];

export interface ImportStepperProps {
  activeStep: ImportStep;
  className?: string;
}

export function ImportStepper({ activeStep, className }: ImportStepperProps) {
  return (
    <ol
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6",
        className,
      )}
      aria-label="Import progress"
    >
      {STEPS.map(({ step, label }) => {
        const active = step === activeStep;
        const complete = step < activeStep;

        return (
          <li
            key={step}
            aria-current={active ? "step" : undefined}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums transition-colors duration-fast ease-standard",
                  complete
                    ? "bg-income text-white dark:text-brand-deep"
                    : active
                      ? "bg-primary-light text-white"
                      : "bg-surface-container text-on-surface-variant",
                )}
              >
                {complete ? <CheckIcon className="h-4 w-4" aria-hidden /> : step}
              </span>
              <span
                className={cn(
                  "text-sm font-medium transition-colors duration-fast ease-standard",
                  active
                    ? "font-semibold text-brand-deep"
                    : complete
                      ? "text-primary-main"
                      : "text-on-surface-variant",
                )}
              >
                {label}
              </span>
            </div>
            <div
              className={cn(
                "h-1.5 w-full overflow-hidden rounded-full bg-surface-container transition-colors duration-normal ease-standard",
                active && "bg-primary-main",
                complete && "bg-income",
              )}
            >
              {step === activeStep + 1 ? (
                <div className="h-full w-1/3 rounded-full bg-primary-main/40" />
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
