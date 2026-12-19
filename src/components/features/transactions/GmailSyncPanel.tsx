"use client";

import { useEffect, useState } from "react";


import {
  DESIGN_SYSTEM_UI,
  FONT_NUMERIC,
  GMAIL_AUTO_SYNC_INTERVALS,
  GMAIL_DATE_PRESETS,
  GMAIL_DEFAULTS,
  GMAIL_ERROR_MESSAGES,
  GMAIL_SYNC_PROGRESS_STAGES,
  GMAIL_UI_TEXT,
} from "@constants";

import { Button, ProgressPercent, Spinner } from "@common";

import { BudgetyDatePicker, Chip, Stack, SurfaceCard, Text } from "@ui";


import {
  CheckCircleIcon,
  CloseIcon,
  CloudUploadIcon,
  RefreshIcon,
  VisibilityIcon,
  VisibilityOffIcon,
  WarningIcon,
} from "@components/icons";

import { useEstimatedProgress } from "@hooks/useEstimatedProgress";
import { consumeGmailJustConnected, useGmailIntegration } from "@hooks/useGmailIntegration";
import { useAppSelector } from "@store/hooks";
import { showError } from "@utils/toast";
import { gmailOAuthNotConfiguredHint } from "@utils/userFacingMessage";

import type { GmailSyncPanelProps } from "./GmailSyncPanel.types";

/**
 * Manual / on-demand Gmail sync into the shared import staging table.
 * Background auto-sync lives in `useGmailAutoSync` (AppShell) so it is not duplicated here.
 */
export function GmailSyncPanel({
  onTransactionsFetched,
  hidePanelTitle = false,
  hideConnectionHeader = false,
}: GmailSyncPanelProps) {
  const userId = useAppSelector((s) => s.auth.user?.uid) || GMAIL_DEFAULTS.DEFAULT_USER_ID;
  const existingTransactions = useAppSelector((s) => s.transactions.items);

  const {
    status,
    isConfigured,
    loading: checkingStatus,
    syncing,
    syncSummary,
    setSyncSummary,
    justConnected,
    connectGmail,
    disconnectGmail,
    updateAutoSync,
    syncGmail,
  } = useGmailIntegration(userId);

  const syncProgress = useEstimatedProgress(syncing, { stages: GMAIL_SYNC_PROGRESS_STAGES });

  const [showOptions, setShowOptions] = useState(true);

  useEffect(() => {
    if (justConnected || consumeGmailJustConnected(userId)) {
      setShowOptions(true);
    }
  }, [justConnected, userId]);
  const [rangeMode, setRangeMode] = useState<"preset" | "custom">("preset");
  const [daysBack, setDaysBack] = useState<number>(GMAIL_DEFAULTS.DAYS_BACK);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [pdfPassword, setPdfPassword] = useState("");
  const [showPdfPassword, setShowPdfPassword] = useState(false);
  const [includeAlerts, setIncludeAlerts] = useState(true);
  const [includeAttachments, setIncludeAttachments] = useState(true);

  const setMonthRange = (offsetMonths: number) => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() - offsetMonths;
    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0);

    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

    setStartDate(fmt(start));
    setEndDate(fmt(end));
    setRangeMode("custom");
  };

  const handleSync = () => {
    if (rangeMode === "custom") {
      if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
        showError(GMAIL_ERROR_MESSAGES.INVALID_DATE_RANGE);
        return;
      }
    }

    void syncGmail(
      {
        daysBack: rangeMode === "preset" ? daysBack : undefined,
        startDate: rangeMode === "custom" && startDate ? startDate : undefined,
        endDate: rangeMode === "custom" && endDate ? endDate : undefined,
        pdfPassword,
        includeAlerts,
        includeAttachments,
        existingTransactions,
      },
      onTransactionsFetched,
    );
  };

  const syncStatusLive = syncing
    ? GMAIL_UI_TEXT.SCANNING
    : status.connected
      ? DESIGN_SYSTEM_UI.CONNECTED_STATUS
      : DESIGN_SYSTEM_UI.DISCONNECTED_STATUS;

  const hasSyncSurface = status.connected || syncing || Boolean(syncSummary) || checkingStatus;
  if (hideConnectionHeader && !hasSyncSurface) {
    return null;
  }

  const panelTitleId = "gmail-sync-panel-title";
  const panelAriaLabel = hideConnectionHeader ? GMAIL_UI_TEXT.SYNC_ACTIONS_ARIA : undefined;

  const syncActionButtons = checkingStatus ? (
    <div className="flex min-h-11 w-full items-center justify-center gap-2 text-xs text-on-surface-variant">
      <Spinner className="h-4 w-4" /> {GMAIL_UI_TEXT.CHECKING}
    </div>
  ) : status.connected ? (
    <>
      <Button
        type="button"
        variant="secondary"
        size="md"
        aria-expanded={showOptions}
        aria-controls="gmail-sync-options-panel"
        onClick={() => setShowOptions(!showOptions)}
        className="min-h-11 flex-1 text-xs sm:flex-none"
      >
        {showOptions ? GMAIL_UI_TEXT.HIDE_OPTIONS : GMAIL_UI_TEXT.SHOW_OPTIONS}
      </Button>
      <Button
        type="button"
        variant="primary"
        size="md"
        disabled={syncing}
        onClick={handleSync}
        className="flex min-h-11 flex-1 items-center justify-center gap-1.5 text-xs font-medium sm:flex-none"
      >
        {syncing ? (
          <>
            <Spinner className="h-3.5 w-3.5" />
            <span>{GMAIL_UI_TEXT.SCANNING}</span>
          </>
        ) : (
          <>
            <RefreshIcon className="h-3.5 w-3.5" />
            <span>{GMAIL_UI_TEXT.SYNC_BUTTON}</span>
          </>
        )}
      </Button>
    </>
  ) : (
    <Button
      type="button"
      variant="primary"
      size="md"
      onClick={connectGmail}
      disabled={!isConfigured}
      className="flex min-h-11 w-full items-center justify-center gap-1.5 text-xs font-medium sm:w-auto"
    >
      <span>{GMAIL_UI_TEXT.CONNECT_BUTTON}</span>
    </Button>
  );

  return (
    <SurfaceCard
      enter
      interactive={false}
      aria-labelledby={panelAriaLabel ? undefined : panelTitleId}
      aria-label={panelAriaLabel}
    >
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {syncStatusLive}
        {syncProgress.visible ? ` ${syncProgress.label}` : ""}
      </div>
      {hideConnectionHeader ? (
        <>
          <Text id={panelTitleId} variant="body" className="sr-only">
            {GMAIL_UI_TEXT.SYNC_ACTIONS_ARIA}
          </Text>
          {status.connected ? (
            <Stack spacing={2} fullWidth>
              {status.autoSyncEnabled ? (
                <Chip as="span" tone="info" size="sm" className="w-fit">
                  {GMAIL_UI_TEXT.AUTO_SYNC_ACTIVE}
                </Chip>
              ) : null}
              <div className="flex w-full flex-wrap items-center gap-2">{syncActionButtons}</div>
            </Stack>
          ) : checkingStatus ? (
            <div className="flex min-h-11 w-full items-center justify-center gap-2 text-xs text-on-surface-variant">
              <Spinner className="h-4 w-4" /> {GMAIL_UI_TEXT.CHECKING}
            </div>
          ) : null}
        </>
      ) : (
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-main">
              <CloudUploadIcon className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {hidePanelTitle ? (
                  <Text id={panelTitleId} variant="body" className="sr-only">
                    {GMAIL_UI_TEXT.SECTION_AUTOMATION}
                  </Text>
                ) : (
                  <Text id={panelTitleId} variant="subtitle" component="h3">
                    {GMAIL_UI_TEXT.TITLE}
                  </Text>
                )}
                {status.connected ? (
                  <>
                    <Chip as="span" tone="success" size="sm">
                      {DESIGN_SYSTEM_UI.CONNECTED_STATUS}
                    </Chip>
                    {status.autoSyncEnabled && (
                      <Chip as="span" tone="info" size="sm">
                        {GMAIL_UI_TEXT.AUTO_SYNC_ACTIVE}
                      </Chip>
                    )}
                  </>
                ) : (
                  <Chip as="span" tone="neutral" size="sm">
                    {DESIGN_SYSTEM_UI.DISCONNECTED_STATUS}
                  </Chip>
                )}
              </div>
              <Text variant="caption" className="mt-0.5 block">
                {status.connected && status.email
                  ? GMAIL_UI_TEXT.CONNECTED_SUBTITLE.replace("{email}", status.email)
                  : GMAIL_UI_TEXT.DISCONNECTED_SUBTITLE}
              </Text>
              {status.connected && status.lastSyncAt && (
                <p className="mt-1 text-[11px] text-on-surface-variant/80">
                  {GMAIL_UI_TEXT.LAST_SYNCED.replace("{time}", new Date(status.lastSyncAt).toLocaleString())}
                </p>
              )}
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{syncActionButtons}</div>
        </div>
      )}

      {!hideConnectionHeader && !isConfigured && (
        <div className="mt-3 flex items-center gap-2 rounded-md bg-warning-soft p-2.5 text-xs text-warning">
          <WarningIcon className="h-4 w-4 shrink-0" />
          <span>{gmailOAuthNotConfiguredHint()}</span>
        </div>
      )}

      {syncProgress.visible && (
        <div className="mt-4 rounded-md border border-outline-variant/60 bg-surface-low/60 p-3">
          <ProgressPercent
            value={syncProgress.percent}
            label={syncProgress.label}
            ariaLabel={GMAIL_UI_TEXT.SYNC_PROGRESS_ARIA}
          />
        </div>
      )}

      {status.connected && showOptions && (
        <div
          id="gmail-sync-options-panel"
          className="motion-disclosure-in mt-4 space-y-4 border-t border-outline-variant/60 pt-4 text-xs"
        >
          <div className="rounded-md bg-surface-low/80 p-3">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-brand-deep">{GMAIL_UI_TEXT.DATE_RANGE_TYPE}</label>
              <div
                role="radiogroup"
                aria-label={GMAIL_UI_TEXT.DATE_RANGE_TYPE}
                className="flex gap-1 rounded-md bg-surface-container p-0.5"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={rangeMode === "preset"}
                  onClick={() => setRangeMode("preset")}
                  className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors duration-fast ease-standard ${rangeMode === "preset"
                      ? "bg-card text-brand-deep shadow-card"
                      : "text-on-surface-variant hover:text-brand-deep"
                    }`}
                >
                  {GMAIL_UI_TEXT.DATE_RANGE_PRESET}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={rangeMode === "custom"}
                  onClick={() => setRangeMode("custom")}
                  className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors duration-fast ease-standard ${rangeMode === "custom"
                      ? "bg-card text-brand-deep shadow-card"
                      : "text-on-surface-variant hover:text-brand-deep"
                    }`}
                >
                  {GMAIL_UI_TEXT.DATE_RANGE_CUSTOM}
                </button>
              </div>
            </div>

            {rangeMode === "preset" ? (
              <div className="mt-2.5">
                <select
                  value={daysBack}
                  onChange={(e) => setDaysBack(Number(e.target.value))}
                  aria-label={GMAIL_UI_TEXT.DATE_RANGE_TYPE}
                  className="w-full rounded-md border border-outline-variant/60 bg-card p-2 text-xs text-brand-deep"
                >
                  {GMAIL_DATE_PRESETS.map((preset) => (
                    <option key={preset.value} value={preset.value}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="mt-2.5 space-y-2">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <BudgetyDatePicker
                    label={GMAIL_UI_TEXT.START_DATE}
                    value={startDate || null}
                    views={["year", "month", "day"]}
                    onChange={(iso) => setStartDate(iso || "")}
                  />
                  <BudgetyDatePicker
                    label={GMAIL_UI_TEXT.END_DATE}
                    value={endDate || null}
                    minDate={startDate || undefined}
                    views={["year", "month", "day"]}
                    onChange={(iso) => setEndDate(iso || "")}
                  />
                </div>
                <div className="flex gap-2 pt-1 text-[11px]">
                  <span className="text-on-surface-variant">{GMAIL_UI_TEXT.QUICK_SETS_LABEL}</span>
                  <button
                    type="button"
                    onClick={() => setMonthRange(0)}
                    className="text-primary-main underline hover:opacity-80"
                  >
                    {GMAIL_UI_TEXT.QUICK_SET_THIS_MONTH}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMonthRange(1)}
                    className="text-primary-main underline hover:opacity-80"
                  >
                    {GMAIL_UI_TEXT.QUICK_SET_LAST_MONTH}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-md bg-surface-low/80 p-3">
              <label className="block font-semibold text-brand-deep">{GMAIL_UI_TEXT.AUTO_SYNC_TITLE}</label>
              <div className="mt-2 space-y-2">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(status.autoSyncEnabled)}
                    onChange={(e) => void updateAutoSync(e.target.checked)}
                    className="h-4 w-4 rounded border-outline-variant text-primary-main focus:ring-primary-main/40"
                  />
                  <span className="font-medium text-brand-deep">{GMAIL_UI_TEXT.AUTO_SYNC_ENABLE}</span>
                </label>

                {status.autoSyncEnabled && (
                  <div>
                    <label className="block text-[11px] text-on-surface-variant">
                      {GMAIL_UI_TEXT.AUTO_SYNC_INTERVAL}
                    </label>
                    <select
                      value={status.autoSyncIntervalHours || GMAIL_DEFAULTS.AUTO_SYNC_INTERVAL_HOURS}
                      onChange={(e) => void updateAutoSync(true, Number(e.target.value))}
                      className="mt-1 w-full rounded-md border border-outline-variant/60 bg-card p-1.5 text-xs text-brand-deep"
                    >
                      {GMAIL_AUTO_SYNC_INTERVALS.map((opt) => (
                        <option key={opt.hours} value={opt.hours}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-md bg-surface-low/80 p-3">
              <label className="block font-semibold text-brand-deep">{GMAIL_UI_TEXT.SOURCES}</label>
              <div className="mt-2 space-y-1.5">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={includeAlerts}
                    onChange={(e) => setIncludeAlerts(e.target.checked)}
                    className="rounded border-outline-variant text-primary-main"
                  />
                  <span>{GMAIL_UI_TEXT.SOURCE_ALERTS}</span>
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={includeAttachments}
                    onChange={(e) => setIncludeAttachments(e.target.checked)}
                    className="rounded border-outline-variant text-primary-main"
                  />
                  <span>{GMAIL_UI_TEXT.SOURCE_STATEMENTS}</span>
                </label>
              </div>
            </div>

            <div className="rounded-md bg-surface-low/80 p-3">
              <label htmlFor="gmail-sync-pdf-password" className="block font-semibold text-brand-deep">
                {GMAIL_UI_TEXT.PDF_PASSWORD}
              </label>
              <div className="relative mt-1.5">
                <input
                  id="gmail-sync-pdf-password"
                  type={showPdfPassword ? "text" : "password"}
                  autoComplete="off"
                  placeholder={GMAIL_UI_TEXT.PDF_PASSWORD_PLACEHOLDER}
                  value={pdfPassword}
                  onChange={(e) => setPdfPassword(e.target.value)}
                  className="w-full rounded-md border border-outline-variant/60 bg-card py-1.5 pl-2.5 pr-8 text-xs text-brand-deep outline-none focus:ring-2 focus:ring-primary-main/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPdfPassword((prev) => !prev)}
                  aria-label={
                    showPdfPassword ? DESIGN_SYSTEM_UI.HIDE_PASSWORD : DESIGN_SYSTEM_UI.SHOW_PASSWORD
                  }
                  className="absolute right-1.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-on-surface-variant transition-colors hover:bg-surface-low hover:text-brand-deep"
                >
                  {showPdfPassword ? (
                    <VisibilityOffIcon className="h-3.5 w-3.5" aria-hidden />
                  ) : (
                    <VisibilityIcon className="h-3.5 w-3.5" aria-hidden />
                  )}
                </button>
              </div>
              <span className="mt-1 block text-[10px] text-on-surface-variant">
                {GMAIL_UI_TEXT.PDF_PASSWORD_HINT}
              </span>
            </div>
          </div>

          {!hideConnectionHeader ? (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={disconnectGmail}
                className="text-xs text-expense underline hover:opacity-80"
              >
                {GMAIL_UI_TEXT.DISCONNECT_BUTTON}
              </button>
            </div>
          ) : null}
        </div>
      )}

      {syncSummary && (
        <div className="mt-3 rounded-md border border-outline-variant/60 bg-surface-low/60 p-3 text-xs shadow-card">
          <div className="flex items-center justify-between font-semibold text-brand-deep">
            <span className="flex items-center gap-1.5 text-income">
              <CheckCircleIcon className="h-4 w-4" />
              {GMAIL_UI_TEXT.SYNC_SUMMARY}
            </span>
            <button
              type="button"
              onClick={() => setSyncSummary(null)}
              aria-label={DESIGN_SYSTEM_UI.DISMISS_SUMMARY}
              className="inline-flex h-6 w-6 items-center justify-center rounded text-on-surface-variant transition-colors hover:bg-surface-container hover:text-brand-deep"
            >
              <CloseIcon className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
          <div className="mt-2 rounded-md border border-primary-main/15 bg-primary-soft/40 px-3 py-2">
            <p className="text-[11px] font-medium uppercase tracking-wide text-on-surface-variant">
              {GMAIL_UI_TEXT.NEW_TRANSACTIONS}
            </p>
            <p className={`mt-0.5 text-sm font-bold text-brand-deep ${FONT_NUMERIC.CLASS}`}>
              {GMAIL_UI_TEXT.NEW_TRANSACTIONS_COUNT.replace("{count}", String(syncSummary.newCount ?? 0))}
            </p>
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-2 text-on-surface-variant sm:grid-cols-5">
            <div>
              {GMAIL_UI_TEXT.EMAILS_SCANNED}:{" "}
              <span className={`font-bold text-brand-deep ${FONT_NUMERIC.CLASS}`}>
                {syncSummary.emailsScanned}
              </span>
            </div>
            <div>
              {GMAIL_UI_TEXT.ALERTS_FOUND}:{" "}
              <span className={`font-bold text-brand-deep ${FONT_NUMERIC.CLASS}`}>
                {syncSummary.alertEmailsFound}
              </span>
            </div>
            <div>
              {GMAIL_UI_TEXT.STATEMENTS_FOUND}:{" "}
              <span className={`font-bold text-brand-deep ${FONT_NUMERIC.CLASS}`}>
                {syncSummary.statementAttachmentsFound}
              </span>
            </div>
            <div>
              {GMAIL_UI_TEXT.CRED_BILLS_FOUND}:{" "}
              <span className={`font-bold text-brand-deep ${FONT_NUMERIC.CLASS}`}>
                {syncSummary.credBillsFound ?? 0}
              </span>
            </div>
            <div>
              {GMAIL_UI_TEXT.DUPLICATES_SKIPPED}:{" "}
              <span className={`font-bold text-warning ${FONT_NUMERIC.CLASS}`}>
                {syncSummary.duplicatesCount}
              </span>
            </div>
          </div>
          {(() => {
            const lockedCount = syncSummary.lockedAttachments?.length ?? 0;
            if (lockedCount === 0) return null;
            return (
              <div className="mt-2 text-[11px] font-medium text-warning">
                {GMAIL_UI_TEXT.LOCKED_FOUND}:{" "}
                <span className={`font-bold ${FONT_NUMERIC.CLASS}`}>{lockedCount}</span>
                {" — "}
                {GMAIL_UI_TEXT.SYNC_LOCKED_NEED_PASSWORD.replace("{count}", String(lockedCount))}
              </div>
            );
          })()}
          {syncSummary.errors.length > 0 && (
            <div className="mt-2 text-[11px] text-expense">{syncSummary.errors[0]}</div>
          )}
        </div>
      )}
    </SurfaceCard>
  );
}
