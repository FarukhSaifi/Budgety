"use client";

import { useCallback, useEffect, useState } from "react";

import { UI_TEXT } from "@constants";

import { Button, Stack, SurfaceCard, Text } from "@ui";

import { ConfirmDialog } from "@components/common/ConfirmDialog";

import { useAppDispatch } from "@store/hooks";
import { deleteTransactionsByIds } from "@store/slices/transactionsSlice";
import { findDuplicateExtras } from "@utils/duplicateDetection";
import { showError, showSuccess } from "@utils/toast";

import { firestoreApi } from "@/lib/firestore";

interface DuplicateCleanupBannerProps {
  userId: string | undefined;
  /** Bumps a rescan after the visible ledger changes. */
  ledgerSize: number;
}

export function DuplicateCleanupBanner({ userId, ledgerSize }: DuplicateCleanupBannerProps) {
  const dispatch = useAppDispatch();
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removing, setRemoving] = useState(false);

  const scan = useCallback(async () => {
    if (!userId) {
      setExtraIds([]);
      return;
    }
    try {
      const all = await firestoreApi.fetchAllTransactions(userId);
      setExtraIds(findDuplicateExtras(all).map((tx) => tx.id));
    } catch {
      setExtraIds([]);
      showError(UI_TEXT.DUPLICATE_COPIES_SCAN_FAILED);
    }
  }, [userId]);

  useEffect(() => {
    void scan();
  }, [scan, ledgerSize]);

  const removeExtras = async () => {
    if (!extraIds.length) return;
    setRemoving(true);
    try {
      const removed = await dispatch(deleteTransactionsByIds(extraIds)).unwrap();
      showSuccess(UI_TEXT.DUPLICATE_COPIES_REMOVED.replace("{count}", String(removed.length)));
      setConfirmOpen(false);
      setExtraIds([]);
    } catch {
      showError(UI_TEXT.DUPLICATE_COPIES_FAILED);
    } finally {
      setRemoving(false);
    }
  };

  if (!extraIds.length) return null;

  const count = String(extraIds.length);

  return (
    <>
      <SurfaceCard interactive={false} aria-label={UI_TEXT.DUPLICATE_COPIES_TITLE}>
        <Stack spacing={1.5} fullWidth>
          <Text variant="title">{UI_TEXT.DUPLICATE_COPIES_TITLE}</Text>
          <Text variant="body" color="muted">
            {UI_TEXT.DUPLICATE_COPIES_BODY.replace("{count}", count)}
          </Text>
          <Button type="button" variant="outline" size="sm" onClick={() => setConfirmOpen(true)}>
            {UI_TEXT.DUPLICATE_COPIES_REMOVE}
          </Button>
        </Stack>
      </SurfaceCard>
      <ConfirmDialog
        open={confirmOpen}
        title={UI_TEXT.DUPLICATE_COPIES_CONFIRM_TITLE}
        message={UI_TEXT.DUPLICATE_COPIES_CONFIRM.replace("{count}", count)}
        confirmLabel={UI_TEXT.DUPLICATE_COPIES_REMOVE}
        loading={removing}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          void removeExtras();
        }}
      />
    </>
  );
}
