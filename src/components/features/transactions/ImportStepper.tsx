"use client";

import { UI_TEXT } from "@constants";

import { SurfaceCard, Text } from "@ui";

import { CheckIcon } from "@components/icons";

import { cn } from "@utils/cn";

export type ImportStep = 1 | 2 | 3;

const STEPS: {
  step: ImportStep;
  label: string;
  shortLabel: string;
}[] = [
  { step: 1, label: UI_TEXT.IMPORT_STEP_UPLOAD, shortLabel: UI_TEXT.IMPORT_STEP_UPLOAD_SHORT },
  { step: 2, label: UI_TEXT.IMPORT_STEP_REVIEW, shortLabel: UI_TEXT.IMPORT_STEP_REVIEW_SHORT },
  { step: 3, label: UI_TEXT.IMPORT_STEP_FINISH, shortLabel: UI_TEXT.IMPORT_STEP_FINISH_SHORT },
];

export interface ImportStepperProps {
  activeStep: ImportStep;
  className?: string;
}

function StepBadge({
  step,
  active,
  complete,
  compact = false,
}: {
  step: ImportStep;
  active: boolean;
  complete: boolean;
  compact?: boolean;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-bold tabular-nums transition-colors duration-fast ease-standard",
        compact
          ? "h-7 w-7 text-xs"
          : "h-9 w-9 text-sm md:h-8 md:w-8",
        complete
          ? "bg-income text-white dark:text-brand-deep"
          : active
            ? cn(
                "bg-primary-light text-white ring-2 ring-primary-main/25 ring-offset-card",
                compact ? "ring-offset-1" : "ring-offset-2",
              )
            : "bg-surface-container text-on-surface-variant",
      )}
    >
      {complete ? (
        <CheckIcon className={cn(compact ? "h-3.5 w-3.5" : "h-4 w-4")} aria-hidden />
      ) : (
        step
      )}
    </span>
  );
}

function StepLabel({
  label,
  active,
  complete,
  className,
}: {
  label: string;
  active: boolean;
  complete: boolean;
  className?: string;
}) {
  return (
    <Text
      variant="body"
      className={cn(
        "!text-sm leading-snug transition-colors duration-fast ease-standard",
        active
          ? "!font-semibold !text-brand-deep"
          : complete
            ? "!font-medium !text-primary-main"
            : "!text-on-surface-variant",
        className,
      )}
    >
      {label}
    </Text>
  );
}

export function ImportStepper({ activeStep, className }: ImportStepperProps) {
  return (
    <SurfaceCard
      dense
      interactive={false}
      enter
      aria-label="Import progress"
      className={className}
    >
      {/* Mobile: compact horizontal row */}
      <ol className="flex w-full items-start md:hidden">
        {STEPS.map(({ step, label, shortLabel }, index) => {
          const active = step === activeStep;
          const complete = step < activeStep;
          const isFirst = index === 0;
          const isLast = index === STEPS.length - 1;
          const prevComplete = step > 1 && (step - 1) < activeStep;

          return (
            <li
              key={step}
              aria-current={active ? "step" : undefined}
              aria-label={label}
              className="flex min-w-0 flex-1 flex-col items-center gap-1"
            >
              <div className="flex w-full items-center">
                {!isFirst ? (
                  <span
                    aria-hidden
                    className={cn(
                      "h-0.5 min-w-1 flex-1 rounded-full",
                      prevComplete ? "bg-income/70" : "bg-surface-container",
                    )}
                  />
                ) : (
                  <span aria-hidden className="min-w-0 flex-1" />
                )}
                <StepBadge step={step} active={active} complete={complete} compact />
                {!isLast ? (
                  <span
                    aria-hidden
                    className={cn(
                      "h-0.5 min-w-1 flex-1 rounded-full",
                      complete ? "bg-income/70" : "bg-surface-container",
                    )}
                  />
                ) : (
                  <span aria-hidden className="min-w-0 flex-1" />
                )}
              </div>
              <StepLabel
                label={shortLabel}
                active={active}
                complete={complete}
                className="!text-xs text-center leading-tight"
              />
            </li>
          );
        })}
      </ol>

      {/* Desktop: horizontal steps with segment progress */}
      <ol className="hidden grid-cols-3 gap-6 md:grid">
        {STEPS.map(({ step, label }) => {
          const active = step === activeStep;
          const complete = step < activeStep;

          return (
            <li
              key={step}
              aria-current={active ? "step" : undefined}
              className="flex min-w-0 flex-col gap-2"
            >
              <div className="flex items-center gap-2">
                <StepBadge step={step} active={active} complete={complete} />
                <StepLabel label={label} active={active} complete={complete} className="truncate" />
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
    </SurfaceCard>
  );
}