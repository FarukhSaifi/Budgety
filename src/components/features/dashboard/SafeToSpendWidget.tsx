"use client";

import { CURRENCY_SYMBOL, DESIGN_SYSTEM_UI, DS_SPACING, UI_TEXT } from "@constants";

import { Stack, SurfaceCard, Text } from "@ui";

import { LightbulbIcon } from "@components/icons";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { cn } from "@utils/cn";

interface SafeToSpendWidgetProps {
  amount: number;
  daysLeft: number;
  dailyAmount: number;
  className?: string;
}

function WidgetEyebrow({ children }: { children: string }) {
  return (
    <Text variant="caption" color="muted" className="!font-medium normal-case !tracking-normal">
      {children}
    </Text>
  );
}

/** Real-time disposable income after upcoming bills and savings targets. */
export function SafeToSpendWidget({
  amount,
  daysLeft,
  dailyAmount,
  className,
}: SafeToSpendWidgetProps) {
  const { formatCurrency } = useCurrencyFormatter();
  const overcommitted = amount < 0;
  const displayAmount = overcommitted ? Math.abs(amount) : amount;
  const displayDaily = overcommitted ? 0 : Math.max(0, dailyAmount);

  const daysLeftLabel = DESIGN_SYSTEM_UI.SAFE_TO_SPEND_DAYS_LEFT.replace(
    "{count}",
    String(daysLeft),
  );

  const paceCaption =
    daysLeft > 0
      ? overcommitted
        ? DESIGN_SYSTEM_UI.SAFE_TO_SPEND_OVERCOMMITTED_HINT.replace("{daysLeft}", daysLeftLabel)
        : DESIGN_SYSTEM_UI.SAFE_TO_SPEND_DAILY_PACE.replace("{daily}", `${CURRENCY_SYMBOL}${formatCurrency(displayDaily)}`).replace(
            "{daysLeft}",
            daysLeftLabel,
          )
      : DESIGN_SYSTEM_UI.SAFE_TO_SPEND_END_OF_MONTH;

  return (
    <SurfaceCard
      interactive={false}
      dense
      className={cn(
        "h-full !border-outline-variant/50 !bg-gradient-to-br from-primary-soft/35 via-card to-card",
        className,
      )}
    >
      <Stack spacing={DS_SPACING.INLINE} fullWidth className="h-full">
        <Stack
          direction="row"
          spacing={DS_SPACING.INLINE}
          alignItems="center"
          className="min-w-0"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary-main"
            aria-hidden
          >
            <LightbulbIcon className="h-4 w-4" />
          </span>
          <WidgetEyebrow>{UI_TEXT.SAFE_TO_SPEND}</WidgetEyebrow>
        </Stack>

        <Text
          variant="numeric"
          color={overcommitted ? "inherit" : "default"}
          className={cn("!text-xl md:!text-2xl", overcommitted && "!text-warning")}
        >
          {overcommitted
            ? DESIGN_SYSTEM_UI.SAFE_TO_SPEND_OVERCOMMITTED.replace(
                "{amount}",
                `${CURRENCY_SYMBOL}${formatCurrency(displayAmount)}`,
              )
            : `${CURRENCY_SYMBOL}${formatCurrency(displayAmount)}`}
        </Text>

        <Stack spacing={DS_SPACING.TIGHT} className="mt-auto">
          <Text variant="caption" color="muted">
            {DESIGN_SYSTEM_UI.SAFE_TO_SPEND_FORMULA}
          </Text>
          <Text variant="caption" color="muted" className={overcommitted ? "!text-warning/90" : undefined}>
            {paceCaption}
          </Text>
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}