"use client";

import { useCallback, useEffect, useState } from "react";

import { GMAIL_DEFAULTS, GMAIL_ENDPOINTS, GMAIL_ERROR_MESSAGES, GMAIL_UI_TEXT } from "@constants";

import type { GmailConnectionStatus, GmailSyncOptions, GmailSyncResponse } from "@/types/gmail";

import { useAppSelector } from "@store/hooks";
import { applyCredBills, credBillsToastMessage } from "@utils/applyCredBills";
import type { DuplicateCheckable } from "@utils/duplicateDetection";
import { toDuplicateCheckPayload } from "@utils/duplicatePayload";
import { mergeLockedQueue } from "@utils/gmailLockedQueue";
import { safeParseJsonResponse } from "@utils/safeApiJson";
import { showError, showInfo, showSuccess, showWarning } from "@utils/toast";
import { gmailOAuthNotConfiguredUserMessage } from "@utils/userFacingMessage";

import { authedFetch } from "@/lib/authedApiClient";
import type { ParsedStatementTransaction } from "@/lib/statement/types";

function notifyGmailStatusChanged(detail: { userId?: string; justConnected?: boolean; connected?: boolean }) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(GMAIL_DEFAULTS.STATUS_CHANGED_EVENT, { detail }));
}

export function consumeGmailJustConnected(userId: string): boolean {
  if (typeof window === "undefined" || !userId || userId === GMAIL_DEFAULTS.DEFAULT_USER_ID) {
    return false;
  }
  const key = `${GMAIL_DEFAULTS.JUST_CONNECTED_KEY_PREFIX}${userId}`;
  try {
    if (sessionStorage.getItem(key) === "1") {
      sessionStorage.removeItem(key);
      return true;
    }
  } catch {
    // Ignore storage access errors (private browsing, etc.).
  }
  return false;
}

export function useGmailIntegration(userId: string = GMAIL_DEFAULTS.DEFAULT_USER_ID) {
  const existingBills = useAppSelector((s) => s.bills.items);
  const [status, setStatus] = useState<GmailConnectionStatus>({ connected: false });
  const [isConfigured, setIsConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [syncSummary, setSyncSummary] = useState<GmailSyncResponse["meta"] | null>(null);
  const [justConnected, setJustConnected] = useState(false);

  const fetchStatus = useCallback(
    async (signal?: AbortSignal) => {
      if (!userId || userId === GMAIL_DEFAULTS.DEFAULT_USER_ID) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const res = await authedFetch(`/api/gmail/status?userId=${encodeURIComponent(userId)}`, {
          signal,
        });
        if (signal?.aborted) return;
        const { ok, data } = await safeParseJsonResponse<GmailConnectionStatus & { isConfigured: boolean }>(res);
        if (ok && data) {
          setStatus(data);
          setIsConfigured(data.isConfigured !== false);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        // Status check is best-effort; UI stays on last known connection state.
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [userId],
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchStatus(controller.signal);

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      const gmailConnected = url.searchParams.get("gmail");
      const gmailError = url.searchParams.get("gmail_error");
      const email = url.searchParams.get("email");
      const hasRealUser = Boolean(userId && userId !== GMAIL_DEFAULTS.DEFAULT_USER_ID);

      if (gmailConnected === "connected" && hasRealUser) {
        try {
          sessionStorage.removeItem(`${GMAIL_DEFAULTS.SESSION_SYNC_KEY_PREFIX}${userId}`);
          sessionStorage.setItem(`${GMAIL_DEFAULTS.JUST_CONNECTED_KEY_PREFIX}${userId}`, "1");
        } catch {
          // Ignore storage access errors.
        }
        setJustConnected(true);
        showSuccess(
          GMAIL_UI_TEXT.CONNECTED_TOAST.replace("{email}", email ? ` (${email})` : ""),
        );
        window.history.replaceState({}, document.title, window.location.pathname);
        notifyGmailStatusChanged({ userId, justConnected: true, connected: true });
      } else if (gmailError) {
        showError(
          GMAIL_UI_TEXT.CONNECTION_FAILED_TOAST.replace("{error}", decodeURIComponent(gmailError)),
        );
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      const onStatusChanged = (event: Event) => {
        const detail = (event as CustomEvent<{ userId?: string; justConnected?: boolean; connected?: boolean }>)
          .detail;
        if (detail?.userId && detail.userId !== userId) return;
        if (detail?.justConnected) setJustConnected(true);
        if (detail?.connected === false) {
          setStatus({ connected: false });
          setSyncSummary(null);
          return;
        }
        void fetchStatus(controller.signal);
      };

      window.addEventListener(GMAIL_DEFAULTS.STATUS_CHANGED_EVENT, onStatusChanged);
      return () => {
        controller.abort();
        window.removeEventListener(GMAIL_DEFAULTS.STATUS_CHANGED_EVENT, onStatusChanged);
      };
    }

    return () => controller.abort();
  }, [fetchStatus, userId]);

  const connectGmail = useCallback(async () => {
    try {
      const res = await authedFetch(`/api/auth/gmail/url?userId=${encodeURIComponent(userId)}`);
      const { ok, data, error } = await safeParseJsonResponse<{ url?: string; error?: string }>(
        res,
        GMAIL_ERROR_MESSAGES.OAUTH_NOT_CONFIGURED,
      );

      if (!ok || !data?.url) {
        showError(error || data?.error || gmailOAuthNotConfiguredUserMessage());
        return;
      }

      // Defense in depth: only navigate to Google's OAuth consent endpoint.
      const authPrefix = `${GMAIL_ENDPOINTS.AUTH}?`;
      if (!data.url.startsWith(authPrefix)) {
        showError(gmailOAuthNotConfiguredUserMessage());
        return;
      }

      window.location.href = data.url;
    } catch (err) {
      showError(err instanceof Error ? err.message : gmailOAuthNotConfiguredUserMessage());
    }
  }, [userId]);

  const disconnectGmail = useCallback(async () => {
    setDisconnecting(true);
    try {
      const res = await authedFetch("/api/gmail/disconnect", {
        method: "POST",
        body: JSON.stringify({ userId }),
      });
      const { ok, error } = await safeParseJsonResponse(res, GMAIL_ERROR_MESSAGES.DISCONNECT_FAILED);
      if (ok) {
        setStatus({ connected: false });
        setSyncSummary(null);
        setJustConnected(false);
        notifyGmailStatusChanged({ userId, connected: false });
        showInfo(GMAIL_UI_TEXT.DISCONNECTED_TOAST);
      } else {
        showError(error || GMAIL_ERROR_MESSAGES.DISCONNECT_FAILED);
      }
    } catch {
      showError(GMAIL_ERROR_MESSAGES.DISCONNECT_FAILED);
    } finally {
      setDisconnecting(false);
    }
  }, [userId]);

  const updateAutoSync = useCallback(
    async (autoSyncEnabled: boolean, autoSyncIntervalHours?: number) => {
      try {
        const res = await authedFetch("/api/gmail/settings", {
          method: "POST",
          body: JSON.stringify({
            userId,
            autoSyncEnabled,
            autoSyncIntervalHours,
          }),
        });
        const { ok, error } = await safeParseJsonResponse(
          res,
          GMAIL_ERROR_MESSAGES.SETTINGS_UPDATE_FAILED,
        );
        if (ok) {
          setStatus((prev) => ({
            ...prev,
            autoSyncEnabled,
            autoSyncIntervalHours: autoSyncIntervalHours ?? prev.autoSyncIntervalHours,
          }));
          if (autoSyncEnabled && typeof window !== "undefined") {
            try {
              sessionStorage.removeItem(`${GMAIL_DEFAULTS.SESSION_SYNC_KEY_PREFIX}${userId}`);
            } catch {
              // Ignore storage access errors.
            }
          }
          notifyGmailStatusChanged({ userId, connected: true });
          showSuccess(
            autoSyncEnabled ? GMAIL_UI_TEXT.AUTO_SYNC_ENABLED_TOAST : GMAIL_UI_TEXT.AUTO_SYNC_DISABLED_TOAST,
          );
        } else {
          showError(error || GMAIL_ERROR_MESSAGES.SETTINGS_UPDATE_FAILED);
        }
      } catch {
        showError(GMAIL_ERROR_MESSAGES.SETTINGS_UPDATE_FAILED);
      }
    },
    [userId],
  );

  const syncGmail = useCallback(
    async (
      options: GmailSyncOptions & { existingTransactions?: DuplicateCheckable[] },
      onSuccess?: (transactions: ParsedStatementTransaction[], meta: GmailSyncResponse["meta"]) => void,
      silent = false,
    ) => {
      setSyncing(true);
      setSyncSummary(null);

      try {
        const existing = options.existingTransactions
          ? toDuplicateCheckPayload(options.existingTransactions)
          : [];

        const res = await authedFetch("/api/gmail/sync", {
          method: "POST",
          body: JSON.stringify({
            userId,
            daysBack: options.daysBack ?? GMAIL_DEFAULTS.DAYS_BACK,
            startDate: options.startDate?.trim() || undefined,
            endDate: options.endDate?.trim() || undefined,
            pdfPassword: options.pdfPassword?.trim() || undefined,
            includeAlerts: options.includeAlerts !== false,
            includeAttachments: options.includeAttachments !== false,
            existingTransactions: existing,
          }),
        });

        const { ok, data, error } = await safeParseJsonResponse<GmailSyncResponse & { error?: string }>(
          res,
          GMAIL_ERROR_MESSAGES.SYNC_FAILED,
        );

        if (!ok || !data || !data.meta || !Array.isArray(data.transactions)) {
          throw new Error(error || GMAIL_ERROR_MESSAGES.SYNC_FAILED);
        }

        const locked = data.meta.lockedAttachments ?? [];
        if (locked.length > 0) {
          mergeLockedQueue(userId, locked);
        }

        const credBills = data.credBills ?? [];
        let credUpserted = 0;
        if (credBills.length > 0) {
          const applied = await applyCredBills(userId, credBills, existingBills);
          credUpserted = applied.upserted;
        }

        setSyncSummary({
          ...data.meta,
          lockedAttachments: locked,
          credBillsFound: credUpserted || data.meta.credBillsFound,
        });
        fetchStatus();

        if (data.transactions.length > 0) {
          onSuccess?.(data.transactions, { ...data.meta, lockedAttachments: locked });
          if (!silent) {
            showSuccess(GMAIL_UI_TEXT.SYNC_FOUND_STAGED.replace("{count}", String(data.transactions.length)));
          }
        } else if (data.meta.duplicatesCount > 0) {
          if (!silent) {
            showInfo(GMAIL_UI_TEXT.SYNC_ALL_DUPLICATES.replace("{count}", String(data.meta.duplicatesCount)));
          }
        } else if (!silent && locked.length === 0 && credUpserted === 0) {
          showInfo(GMAIL_UI_TEXT.SYNC_NONE_FOUND);
        }

        if (!silent && credUpserted > 0) {
          showSuccess(credBillsToastMessage(credUpserted));
        }

        if (!silent && locked.length > 0) {
          showWarning(GMAIL_UI_TEXT.SYNC_LOCKED_NEED_PASSWORD.replace("{count}", String(locked.length)));
          if (data.transactions.length === 0) {
            onSuccess?.([], { ...data.meta, lockedAttachments: locked });
          }
        }
      } catch (err) {
        if (!silent) {
          showError(err instanceof Error ? err.message : GMAIL_ERROR_MESSAGES.SYNC_FAILED);
        }
      } finally {
        setSyncing(false);
      }
    },
    [existingBills, fetchStatus, userId],
  );

  return {
    status,
    isConfigured,
    loading,
    syncing,
    disconnecting,
    syncSummary,
    setSyncSummary,
    justConnected,
    connectGmail,
    disconnectGmail,
    updateAutoSync,
    syncGmail,
    fetchStatus,
  };
}
