"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";

import dynamic from "next/dynamic";
import readXlsxFile from "read-excel-file/browser";

import {
  CURRENCY_SYMBOL,
  DESIGN_SYSTEM_UI,
  ERROR_MESSAGES,
  GMAIL_DEFAULTS,
  GMAIL_ERROR_MESSAGES,
  GMAIL_UI_TEXT,
  IMPORT_FILE_STATUS,
  IMPORT_JOB_STATUS,
  IMPORT_CHIP_WRAP_CLASS,
  IMPORT_MOBILE_SOURCE,
  IMPORT_PREVIEW_SORT,
  IMPORT_PROGRESS_STAGES,
  IMPORT_RECORD_STATUS,
  IMPORT_STREAM,
  IMPORT_STREAM_UI,
  IMPORT_TRIAGE_FILTERS,
  PERCENTAGE_THRESHOLDS,
  RESPONSIVE,
  STATEMENT_IMPORT,
  TIMEOUTS,
  TRANSACTION_TYPES,
  UI_TEXT,
} from "@constants";
import type { ImportMobileSource } from "@constants";

import { DEFAULT_CATEGORY_COLOR } from "@constants/firestore";

import type { GmailLockedAttachment, GmailSyncResponse } from "@/types/gmail";

import {
  Chip,
  DesktopOnly,
  MobileOnly,
  PageShell,
  Section,
  SegmentedTabs,
  SkeletonBlock,
  Stack,
  SurfaceCard,
  Text,
} from "@ui";

import { Button } from "@components/common/Button";
import { ConfirmDialog } from "@components/common/ConfirmDialog";
import { DialogPrimaryButton } from "@components/common/DialogActions";
import { ProgressPercent } from "@components/common/ProgressPercent";
import { Spinner } from "@components/common/Spinner";
import { GmailIntegrationCard } from "@components/features/settings/GmailIntegrationCard";
import {
  ImportFileNameChip,
  ImportLockedWaitingCount,
  ImportPdfLockedSourceMeta,
} from "@components/features/transactions/importPdfLockedUi";
import ImportPreviewRow from "@components/features/transactions/ImportPreviewRow";
import { ImportPreviewTable } from "@components/features/transactions/ImportPreviewTable";
import { ImportStepper, type ImportStep } from "@components/features/transactions/ImportStepper";
import { ImportTrustCards } from "@components/features/transactions/ImportTrustCards";
import {
  AddIcon,
  BoltIcon,
  CloseIcon,
  CloudUploadIcon,
  DeleteIcon,
  DownloadIcon,
  HelpOutlineIcon,
  KeyIcon,
  ListAltIcon,
  ShieldLockIcon,
  VisibilityIcon,
  VisibilityOffIcon,
  WarningIcon,
} from "@components/icons";
import { ImportMobilePageHeader } from "@components/screens/transactions/ImportMobilePageHeader";
import { TransactionModal } from "@components/screens/transactions/TransactionModal";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useDuplicateKeys } from "@hooks/useDuplicateKeys";
import { useEstimatedProgress } from "@hooks/useEstimatedProgress";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { addCategoriesBulk } from "@store/slices/categoriesSlice";
import {
  addTransactionsBulk,
  deleteImportedTransactions,
  deleteTransactionsByIds,
} from "@store/slices/transactionsSlice";
import { detectColumnMapping, extractTransactionData } from "@utils/bankStatementParser";
import { collectNovelCategories, mergeDiscoveredCategories } from "@utils/categoryNormalize";
import { cn } from "@utils/cn";
import { filterDuplicates, hasDuplicate } from "@utils/duplicateDetection";
import { enrichStagingCategoriesWithAi } from "@utils/enrichStagingCategories";
import { focusUiOnImported } from "@utils/focusUiOnImported";
import { clearLockedQueue, mergeLockedQueue, readLockedQueue, removeLockedItem } from "@utils/gmailLockedQueue";
import { clearReviewStaging, readReviewStaging, takeReviewStaging } from "@utils/gmailReviewQueue";
import {
  parsedToStaging,
  prepareRowForDuplicateCheck,
  rawRowsToStaging,
  sortStagingRows,
  stagingRowNeedsReview,
  validateColumnMapping,
  type StagingRow,
} from "@utils/importHelpers";
import type { ImportStreamJob, ImportStreamProgress } from "@utils/importStream.types";
import {
  attachSourceToRows,
  buildImportFingerprint,
  clearImportStreamJob,
  countRecordsByStatus,
  createImportStreamJob,
  isStaleStreamingJob,
  jobHasRetryableWork,
  listFailedFileNames,
  listFailedRecordSamples,
  markJobInterrupted,
  preferFresherImportJob,
  readImportStreamJob,
  shouldAutoResumeImportJob,
  writeImportStreamJob,
} from "@utils/importStreamJob";
import { interruptImportStream, runImportStream } from "@utils/importStreamRunner";
import { safeParseJsonResponse } from "@utils/safeApiJson";
import { extractStatementPeriod } from "@utils/statementSourceMeta";
import { showError, showInfo, showSuccess } from "@utils/toast";
import { importFirestoreBlockedUserMessage } from "@utils/userFacingMessage";

import { streamApiHeaders } from "@/lib/api/sse";
import { authedFetch } from "@/lib/authedApiClient";
import { firestoreApi } from "@/lib/firestore";
import { mapStatementApiError } from "@/lib/statement/pdfPasswordError";
import type { DiscoveredCategories, ParsedStatementTransaction } from "@/lib/statement/types";
import type { Transaction } from "@/types";

import type { BankStatementImportProps } from "./BankStatementImport.types";

const GmailSyncPanel = dynamic(
  () =>
    import("@components/features/transactions/GmailSyncPanel").then((m) => ({
      default: m.GmailSyncPanel,
    })),
  {
    ssr: false,
    loading: () => (
      <SurfaceCard interactive={false}>
        <Stack
          direction="row"
          spacing={1.5}
          alignItems="center"
          justifyContent="center"
          className="py-2"
          aria-live="polite"
        >
          <Spinner className="h-4 w-4" />
          <Text variant="body" color="muted" className="!text-sm">
            {DESIGN_SYSTEM_UI.GMAIL_PANEL_LOADING}
          </Text>
        </Stack>
        <SkeletonBlock className="mt-3 h-16 w-full" />
      </SurfaceCard>
    ),
  },
);

function isAcceptedFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return STATEMENT_IMPORT.ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext));
}

function maxFileMb(): number {
  return Math.round(STATEMENT_IMPORT.MAX_FILE_BYTES / (1024 * 1024));
}

/** Uncheck rows that duplicate existing transactions (or earlier rows in-batch). */
function withDuplicatesUnchecked(rows: StagingRow[], existing: Transaction[]): StagingRow[] {
  if (!rows.length) return rows;

  const withIndex = rows.map((row, i) => ({ prep: prepareRowForDuplicateCheck(row), i })).filter((x) => x.prep != null);

  const prepared = withIndex.map((x) => x.prep!);
  const { duplicates } = filterDuplicates(prepared, existing);
  const dupSet = new Set(duplicates.map((d) => withIndex[d.index].i));

  if (dupSet.size === 0) return rows;
  return rows.map((row, i) => (dupSet.has(i) ? { ...row, selected: false } : row));
}

type ImportTriageFilter =
  (typeof IMPORT_TRIAGE_FILTERS)[keyof typeof IMPORT_TRIAGE_FILTERS];

export default function BankStatementImport({ onClose }: BankStatementImportProps) {
  const dispatch = useAppDispatch();
  const { formatCurrency, numericClassName } = useCurrencyFormatter();
  const userId = useAppSelector((s) => s.auth.user?.uid);
  const transactions = useAppSelector((s) => s.transactions.items);
  const catalog = useAppSelector((s) => s.categories.items);
  const rules = useAppSelector((s) => s.rules.items);
  const [dedupeLedger, setDedupeLedger] = useState(transactions);

  const [file, setFile] = useState<File | null>(null);
  const [staging, setStaging] = useState<StagingRow[]>([]);
  const [triageFilter, setTriageFilter] = useState<ImportTriageFilter>(IMPORT_TRIAGE_FILTERS.ALL);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<ImportStreamProgress | null>(null);
  const [streamJobSnapshot, setStreamJobSnapshot] = useState<ImportStreamJob | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [importedCount, setImportedCount] = useState(0);
  const [lastImportBatchIds, setLastImportBatchIds] = useState<string[]>([]);
  const importInFlightRef = useRef(false);
  const activeStreamJobRef = useRef<ImportStreamJob | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [pdfLocked, setPdfLocked] = useState(false);
  const [pdfPassword, setPdfPassword] = useState("");
  const [showPdfPassword, setShowPdfPassword] = useState(false);
  const [pdfPasswordError, setPdfPasswordError] = useState<string | null>(null);
  const [gmailLockedQueue, setGmailLockedQueue] = useState<GmailLockedAttachment[]>([]);
  /** Session baseline for unlock progress (unlocked = baseline − remaining). */
  const [initialLockedTotal, setInitialLockedTotal] = useState(0);
  const [unlockingGmail, setUnlockingGmail] = useState(false);
  const [showCleanupDialog, setShowCleanupDialog] = useState(false);
  const [isAddTransactionModalOpen, setIsAddTransactionModalOpen] = useState(false);
  const [importSource, setImportSource] = useState<ImportMobileSource>(IMPORT_MOBILE_SOURCE.GMAIL);
  const [canRetryParse, setCanRetryParse] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const unlockPanelRef = useRef<HTMLDivElement>(null);
  const shouldScrollToPreviewRef = useRef(false);
  const shouldScrollToUnlockRef = useRef(false);
  const lastFailedFileRef = useRef<File | null>(null);
  const prevGmailLockedCountRef = useRef(0);
  const parseProgress = useEstimatedProgress(parsing, { stages: IMPORT_PROGRESS_STAGES });

  useEffect(() => {
    if (!userId) {
      setGmailLockedQueue([]);
      setInitialLockedTotal(0);
      prevGmailLockedCountRef.current = 0;
      return;
    }

    const refreshQueue = () => {
      setGmailLockedQueue(readLockedQueue(userId));
    };

    refreshQueue();

    const onQueueChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ userId?: string }>).detail;
      if (detail?.userId && detail.userId !== userId) return;
      refreshQueue();
    };

    const onVisible = () => {
      if (document.visibilityState === GMAIL_DEFAULTS.DOCUMENT_VISIBLE_STATE) refreshQueue();
    };

    window.addEventListener(GMAIL_DEFAULTS.LOCKED_QUEUE_CHANGED_EVENT, onQueueChanged);
    window.addEventListener(GMAIL_DEFAULTS.WINDOW_FOCUS_EVENT, refreshQueue);
    document.addEventListener(GMAIL_DEFAULTS.DOCUMENT_VISIBILITY_EVENT, onVisible);
    return () => {
      window.removeEventListener(GMAIL_DEFAULTS.LOCKED_QUEUE_CHANGED_EVENT, onQueueChanged);
      window.removeEventListener(GMAIL_DEFAULTS.WINDOW_FOCUS_EVENT, refreshQueue);
      document.removeEventListener(GMAIL_DEFAULTS.DOCUMENT_VISIBILITY_EVENT, onVisible);
    };
  }, [userId]);

  useEffect(() => {
    const remaining = gmailLockedQueue.length;
    if (remaining === 0) {
      setInitialLockedTotal(0);
      prevGmailLockedCountRef.current = 0;
      return;
    }
    setInitialLockedTotal((prev) => {
      if (prev === 0) {
        shouldScrollToUnlockRef.current = true;
        return remaining;
      }
      const grewBy = Math.max(0, remaining - prevGmailLockedCountRef.current);
      if (grewBy > 0) shouldScrollToUnlockRef.current = true;
      return prev + grewBy;
    });
    prevGmailLockedCountRef.current = remaining;
  }, [gmailLockedQueue]);

  useEffect(() => {
    if (!shouldScrollToPreviewRef.current || staging.length === 0) return;
    shouldScrollToPreviewRef.current = false;
    previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [staging.length]);

  useEffect(() => {
    setDedupeLedger((prev) => {
      if (!transactions.length) return prev;
      const byId = new Map(prev.map((tx) => [tx.id, tx]));
      for (const tx of transactions) byId.set(tx.id, tx);
      return [...byId.values()];
    });
  }, [transactions]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void firestoreApi
      .fetchAllTransactions(userId)
      .then((all) => {
        if (!cancelled) setDedupeLedger(all);
      })
      .catch(() => {
        if (!cancelled) setDedupeLedger((prev) => (prev.length ? prev : transactions));
      });
    return () => {
      cancelled = true;
    };
    // transactions is read only as a fallback snapshot; length changes trigger a rescan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, transactions.length]);

  const duplicateKeys = useDuplicateKeys(staging, dedupeLedger);

  /** Mobile card list — default date sort (desktop TanStack owns interactive sort). */
  const mobileStaging = useMemo(
    () =>
      sortStagingRows(
        staging,
        IMPORT_PREVIEW_SORT.DEFAULT_KEY,
        IMPORT_PREVIEW_SORT.DEFAULT_DIRECTION,
        duplicateKeys,
      ),
    [staging, duplicateKeys],
  );

  const importedTransactionsCount = useMemo(
    () => transactions.filter((t) => t.imported === true).length,
    [transactions],
  );

  const selectedCount = useMemo(() => staging.filter((r) => r.selected).length, [staging]);

  const importableSelectedRows = useMemo(
    () => staging.filter((r) => r.selected && !duplicateKeys.has(r.key)),
    [staging, duplicateKeys],
  );

  const selectedTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const row of importableSelectedRows) {
      const abs = Math.abs(Number(row.amount) || 0);
      if (row.type === TRANSACTION_TYPES.INCOME) income += abs;
      else expense += abs;
    }
    return { income, expense };
  }, [importableSelectedRows]);

  const reviewCount = useMemo(
    () => staging.filter((r) => stagingRowNeedsReview(r, duplicateKeys.has(r.key))).length,
    [staging, duplicateKeys],
  );

  const duplicateCount = duplicateKeys.size;
  const selectedDuplicateCount = useMemo(
    () => staging.filter((r) => r.selected && duplicateKeys.has(r.key)).length,
    [staging, duplicateKeys],
  );

  const aiDuplicateCount = useMemo(
    () => staging.filter((r) => r.possibleAiDuplicate && !duplicateKeys.has(r.key)).length,
    [staging, duplicateKeys],
  );
  const selectedAiDuplicateCount = useMemo(
    () => staging.filter((r) => r.selected && r.possibleAiDuplicate && !duplicateKeys.has(r.key)).length,
    [staging, duplicateKeys],
  );

  const totalFlaggedDuplicatesCount = duplicateCount + aiDuplicateCount;

  useEffect(() => {
    if (staging.length === 0 && triageFilter !== IMPORT_TRIAGE_FILTERS.ALL) {
      setTriageFilter(IMPORT_TRIAGE_FILTERS.ALL);
    }
  }, [staging.length, triageFilter]);

  const matchesTriageFilter = useCallback(
    (row: StagingRow) => {
      const isDup = duplicateKeys.has(row.key);
      switch (triageFilter) {
        case IMPORT_TRIAGE_FILTERS.SELECTED:
          return row.selected && !isDup;
        case IMPORT_TRIAGE_FILTERS.REVIEW:
          return stagingRowNeedsReview(row, isDup);
        case IMPORT_TRIAGE_FILTERS.DUPLICATES:
          return isDup || Boolean(row.possibleAiDuplicate);
        case IMPORT_TRIAGE_FILTERS.ALL:
        default:
          return true;
      }
    },
    [duplicateKeys, triageFilter],
  );

  const filteredStaging = useMemo(
    () => (triageFilter === IMPORT_TRIAGE_FILTERS.ALL ? staging : staging.filter(matchesTriageFilter)),
    [matchesTriageFilter, staging, triageFilter],
  );

  const filteredMobileStaging = useMemo(
    () =>
      triageFilter === IMPORT_TRIAGE_FILTERS.ALL ? mobileStaging : mobileStaging.filter(matchesTriageFilter),
    [matchesTriageFilter, mobileStaging, triageFilter],
  );

  const categorizedPct = useMemo(() => {
    if (!staging.length) return 0;
    const withCat = staging.filter((r) => Boolean(r.category)).length;
    return Math.round((withCat / staging.length) * 100);
  }, [staging]);

  const activeGmailLocked = gmailLockedQueue[0] ?? null;
  const showUnlockPanel = pdfLocked || gmailLockedQueue.length > 0;

  useEffect(() => {
    if (!shouldScrollToUnlockRef.current || !showUnlockPanel) return;
    shouldScrollToUnlockRef.current = false;
    unlockPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [showUnlockPanel, gmailLockedQueue.length]);

  const gmailLockedRemaining = gmailLockedQueue.length;
  const gmailLockedTotal = Math.max(initialLockedTotal, gmailLockedRemaining);
  const gmailUnlockedCount = Math.max(0, gmailLockedTotal - gmailLockedRemaining);
  const unlockProgressPercent = pdfLocked
    ? PERCENTAGE_THRESHOLDS.MIN
    : gmailLockedTotal > 0
      ? (gmailUnlockedCount / gmailLockedTotal) * PERCENTAGE_THRESHOLDS.MAX
      : PERCENTAGE_THRESHOLDS.MIN;
  const unlockWaitingCount = pdfLocked ? 1 : gmailLockedRemaining;
  const unlockProgressUnlocked = pdfLocked ? 0 : gmailUnlockedCount;
  const unlockProgressTotal = pdfLocked ? 1 : gmailLockedTotal;
  const activeStep: ImportStep = importing || importedCount > 0 ? 3 : staging.length > 0 || showUnlockPanel ? 2 : 1;
  const showSourcePicker = staging.length === 0 && !showUnlockPanel && activeStep === 1;

  const persistDiscoveredCategories = useCallback(
    (discovered: DiscoveredCategories | undefined) => {
      if (!userId) return;
      const income = discovered?.income ?? [];
      const expense = discovered?.expense ?? [];
      const count = income.length + expense.length;
      if (count === 0) return;
      const createdAt = new Date().toISOString();
      const existing = new Set(catalog.map((c) => `${c.type}:${c.name.toLowerCase()}`));
      const toAdd = [
        ...income
          .filter((name) => !existing.has(`income:${name.toLowerCase()}`))
          .map((name) => ({
            userId,
            name,
            type: "income" as const,
            color: DEFAULT_CATEGORY_COLOR,
            isDefault: false,
            createdAt,
          })),
        ...expense
          .filter((name) => !existing.has(`expense:${name.toLowerCase()}`))
          .map((name) => ({
            userId,
            name,
            type: "expense" as const,
            color: DEFAULT_CATEGORY_COLOR,
            isDefault: false,
            createdAt,
          })),
      ];
      if (toAdd.length === 0) return;
      void dispatch(addCategoriesBulk(toAdd));
      showInfo(UI_TEXT.IMPORT_NEW_CATEGORIES_ADDED.replace("{count}", String(toAdd.length)));
    },
    [catalog, dispatch, userId],
  );

  const resetStaging = useCallback(() => {
    // Never clear mid-stream — wiping sessionStorage while batches are in flight
    // would let the runner re-persist a zombie job and race UI state.
    if (importInFlightRef.current) {
      showError(IMPORT_STREAM_UI.BUSY_DISCARD);
      return;
    }
    // Remount / other-tab: importInFlightRef is local — still block discard on fresh STREAMING.
    const stored = userId ? readImportStreamJob(userId) : null;
    const live = preferFresherImportJob(streamJobSnapshot, stored, userId || undefined);
    if (live?.status === IMPORT_JOB_STATUS.STREAMING && !isStaleStreamingJob(live)) {
      showError(IMPORT_STREAM_UI.BUSY_DISCARD);
      return;
    }
    setStaging([]);
    setFile(null);
    setParsing(false);
    setImporting(false);
    setImportProgress(null);
    setStreamJobSnapshot(null);
    activeStreamJobRef.current = null;
    setParseError(null);
    setPdfLocked(false);
    setPdfPassword("");
    setPdfPasswordError(null);
    setUnlockingGmail(false);
    lastFailedFileRef.current = null;
    setCanRetryParse(false);
    if (userId) {
      clearReviewStaging(userId);
      clearImportStreamJob(userId);
    }
    if (inputRef.current) inputRef.current.value = "";
  }, [streamJobSnapshot, userId]);

  const resetImport = useCallback(() => {
    resetStaging();
    if (userId) {
      clearLockedQueue(userId);
      clearReviewStaging(userId);
    }
    setGmailLockedQueue([]);
    setInitialLockedTotal(0);
    prevGmailLockedCountRef.current = 0;
  }, [resetStaging, userId]);

  const applyStaging = useCallback(
    (rows: StagingRow[], sourceName?: string) => {
      const named = sourceName
        ? attachSourceToRows(rows, {
          id: `local:${sourceName}`,
          name: sourceName,
          statementPeriod: extractStatementPeriod(sourceName) ?? undefined,
        })
        : rows;
      setStaging(withDuplicatesUnchecked(named, dedupeLedger));
    },
    [dedupeLedger],
  );

  const catalogLists = useMemo(
    () => ({
      income: catalog.filter((c) => c.type === "income").map((c) => c.name),
      expense: catalog.filter((c) => c.type === "expense").map((c) => c.name),
    }),
    [catalog],
  );

  const parseViaApi = useCallback(
    async (selected: File, password?: string) => {
      const form = new FormData();
      form.append(STATEMENT_IMPORT.FIELD_NAME, selected);
      if (password?.trim()) {
        form.append(STATEMENT_IMPORT.PASSWORD_FIELD_NAME, password.trim());
      }

      const res = await authedFetch("/api/parse-statement", {
        method: "POST",
        headers: streamApiHeaders(),
        body: form,
      });

      type ParseStatementBody = {
        transactions?: ParsedStatementTransaction[];
        meta?: { discoveredCategories?: DiscoveredCategories };
        error?: string;
        code?: string;
      };
      const { ok, status, data, error } = await safeParseJsonResponse<ParseStatementBody>(
        res,
        ERROR_MESSAGES.PARSE_STATEMENT_FAILED,
      );

      if (!ok) {
        const mapped = mapStatementApiError(
          status,
          data ?? { error: error ?? undefined },
          ERROR_MESSAGES.PARSE_STATEMENT_FAILED,
        );
        const err = new Error(mapped.message) as Error & { code?: string };
        if (mapped.kind === "pdf_password" && mapped.code) {
          err.code = mapped.code;
        }
        throw err;
      }

      if (!data?.transactions?.length) {
        throw new Error(ERROR_MESSAGES.STATEMENT_NO_TRANSACTIONS);
      }

      const { rows, discovered: enrichedDiscovered } = await enrichStagingCategoriesWithAi(
        parsedToStaging(data.transactions),
        { income: catalogLists.income, expense: catalogLists.expense },
        rules,
      );
      const discovered = mergeDiscoveredCategories(
        data.meta?.discoveredCategories,
        enrichedDiscovered,
        collectNovelCategories(rows, {
          income: catalogLists.income,
          expense: catalogLists.expense,
        }),
      );
      return { rows, discovered };
    },
    [catalogLists.expense, catalogLists.income, rules],
  );

  const isPdfPasswordError = useCallback((err: unknown): err is Error & { code: string } => {
    if (!(err instanceof Error)) return false;
    const code = (err as Error & { code?: string }).code;
    return (
      code === STATEMENT_IMPORT.PDF_PASSWORD_CODES.REQUIRED || code === STATEMENT_IMPORT.PDF_PASSWORD_CODES.INCORRECT
    );
  }, []);

  const parseExcelClient = useCallback(
    async (selected: File) => {
      const sheets = await readXlsxFile(selected);
      if (!sheets || sheets.length === 0) {
        throw new Error(ERROR_MESSAGES.EXCEL_NO_SHEETS);
      }

      const first = sheets[0] as { data?: unknown[][] } | unknown[];
      const rows: unknown[][] =
        Array.isArray(first) && !("data" in (first as object))
          ? (first as unknown[][])
          : ((first as { data?: unknown[][] }).data ?? []);

      if (!rows || rows.length < 2) {
        throw new Error(ERROR_MESSAGES.EXCEL_EMPTY);
      }

      const headers = rows[0].map((h) => String(h ?? "").trim());
      if (headers.length === 0 || headers.every((h) => !h)) {
        throw new Error(ERROR_MESSAGES.EXCEL_NO_HEADERS);
      }

      const mapping = detectColumnMapping(headers);
      const validation = validateColumnMapping(mapping);
      if (!validation.valid) {
        throw new Error(
          ERROR_MESSAGES.EXCEL_MISSING_COLUMNS.replace(
            "{missing}",
            (validation.missingColumns ?? []).join(", "),
          ).replace("{found}", headers.join(", ")),
        );
      }

      const parsed = [];
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (!Array.isArray(row) || row.length === 0) continue;
        const values = row.map((cell) => {
          if (cell === null || cell === undefined) return "";
          if (typeof cell === "number") return String(cell);
          if (cell instanceof Date) return cell.toISOString().slice(0, 10);
          return String(cell || "").trim();
        });
        if (values.every((v) => !v || v === "")) continue;
        parsed.push(extractTransactionData(values, mapping));
      }

      if (parsed.length === 0) {
        throw new Error(ERROR_MESSAGES.EXCEL_NO_TRANSACTIONS);
      }

      const stagingRows = rawRowsToStaging(parsed);
      const existing = {
        income: catalogLists.income,
        expense: catalogLists.expense,
      };
      return enrichStagingCategoriesWithAi(stagingRows, existing, rules);
    },
    [catalogLists.expense, catalogLists.income, rules],
  );

  const handleFile = useCallback(
    async (selected: File, password?: string) => {
      if (!isAcceptedFile(selected)) {
        showError(ERROR_MESSAGES.STATEMENT_UNSUPPORTED_TYPE);
        return;
      }

      if (selected.size > STATEMENT_IMPORT.MAX_FILE_BYTES) {
        showError(ERROR_MESSAGES.STATEMENT_FILE_TOO_LARGE.replace("{maxMb}", String(maxFileMb())));
        return;
      }

      setFile(selected);
      setParsing(true);
      setStaging([]);
      setParseError(null);
      setPdfPasswordError(null);
      if (!password) {
        setPdfLocked(false);
        setPdfPassword("");
      }
      lastFailedFileRef.current = selected;
      setCanRetryParse(true);

      try {
        const name = selected.name.toLowerCase();
        let rows: StagingRow[];
        let discovered: DiscoveredCategories = { income: [], expense: [] };

        if (name.endsWith(".xlsx")) {
          showInfo(UI_TEXT.IMPORT_PARSING);
          const result = await parseExcelClient(selected);
          rows = result.rows;
          discovered = result.discovered;
        } else if (name.endsWith(".xls") && !name.endsWith(".xlsx")) {
          throw new Error(ERROR_MESSAGES.EXCEL_LEGACY_XLS_UNSUPPORTED);
        } else {
          showInfo(password ? UI_TEXT.IMPORT_PDF_UNLOCKING : UI_TEXT.IMPORT_PARSING);
          const result = await parseViaApi(selected, password);
          rows = result.rows;
          discovered = result.discovered;
        }

        persistDiscoveredCategories(discovered);
        applyStaging(rows, selected.name);
        lastFailedFileRef.current = null;
        setCanRetryParse(false);
        setPdfLocked(false);
        setPdfPassword("");
        setPdfPasswordError(null);
      } catch (err) {
        if (isPdfPasswordError(err)) {
          setPdfLocked(true);
          setParseError(null);
          setPdfPasswordError(
            err.code === STATEMENT_IMPORT.PDF_PASSWORD_CODES.INCORRECT
              ? ERROR_MESSAGES.PDF_PASSWORD_INCORRECT
              : ERROR_MESSAGES.PDF_PASSWORD_REQUIRED,
          );
          setCanRetryParse(true);
          return;
        }

        const message = err instanceof Error && err.message ? err.message : ERROR_MESSAGES.PARSE_STATEMENT_FAILED;
        setParseError(message);
        showError(message);
        setFile(null);
        setPdfLocked(false);
      } finally {
        setParsing(false);
      }
    },
    [applyStaging, isPdfPasswordError, parseExcelClient, parseViaApi, persistDiscoveredCategories],
  );

  const handleUnlockPdf = useCallback(() => {
    const lockedFile = lastFailedFileRef.current ?? file;
    if (!lockedFile) return;
    setPdfPasswordError(null);
    void handleFile(lockedFile, pdfPassword.trim() || undefined);
  }, [file, handleFile, pdfPassword]);

  const appendStagingRows = useCallback(
    (rows: StagingRow[]) => {
      const withSource = rows.map((row) =>
        row.sourceFileId
          ? row
          : {
            ...row,
            sourceFileId: IMPORT_STREAM.FALLBACK_FILE_ID,
            sourceFileName: IMPORT_STREAM.FALLBACK_FILE_NAME,
          },
      );
      setStaging((prev) => {
        const existingPrep = prev
          .map((row) => prepareRowForDuplicateCheck(row))
          .filter((x): x is NonNullable<typeof x> => x != null);
        const novel: StagingRow[] = [];
        for (const row of withSource) {
          const prep = prepareRowForDuplicateCheck(row);
          if (prep && hasDuplicate(prep, existingPrep)) continue;
          novel.push(row);
          if (prep) existingPrep.push(prep);
        }
        if (novel.length === 0) return prev;
        return withDuplicatesUnchecked([...prev, ...novel], dedupeLedger);
      });
    },
    [dedupeLedger],
  );

  /** Hydrate session review queue (auto-sync / cross-route handoff) into the staging table. */
  useEffect(() => {
    if (!userId) return;

    let hydrating = false;

    const hydrateReviewQueue = () => {
      if (hydrating) return;
      // Peek first so concurrent focus/visibility events cannot drain a partial write mid-merge.
      if (readReviewStaging(userId).length === 0) return;

      hydrating = true;
      const pending = takeReviewStaging(userId);
      if (pending.length === 0) {
        hydrating = false;
        return;
      }

      shouldScrollToPreviewRef.current = true;
      void enrichStagingCategoriesWithAi(pending, { income: catalogLists.income, expense: catalogLists.expense }, rules)
        .then(({ rows, discovered }) => {
          appendStagingRows(rows);
          persistDiscoveredCategories(discovered);
        })
        .catch(() => {
          appendStagingRows(pending);
        })
        .finally(() => {
          hydrating = false;
        });
    };

    hydrateReviewQueue();

    const onReviewChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ userId?: string }>).detail;
      if (detail?.userId && detail.userId !== userId) return;
      hydrateReviewQueue();
    };

    const onVisible = () => {
      if (document.visibilityState === GMAIL_DEFAULTS.DOCUMENT_VISIBLE_STATE) hydrateReviewQueue();
    };

    window.addEventListener(GMAIL_DEFAULTS.REVIEW_QUEUE_CHANGED_EVENT, onReviewChanged);
    window.addEventListener(GMAIL_DEFAULTS.WINDOW_FOCUS_EVENT, hydrateReviewQueue);
    document.addEventListener(GMAIL_DEFAULTS.DOCUMENT_VISIBILITY_EVENT, onVisible);
    return () => {
      window.removeEventListener(GMAIL_DEFAULTS.REVIEW_QUEUE_CHANGED_EVENT, onReviewChanged);
      window.removeEventListener(GMAIL_DEFAULTS.WINDOW_FOCUS_EVENT, hydrateReviewQueue);
      document.removeEventListener(GMAIL_DEFAULTS.DOCUMENT_VISIBILITY_EVENT, onVisible);
    };
  }, [appendStagingRows, catalogLists.expense, catalogLists.income, persistDiscoveredCategories, rules, userId]);

  const unlockInFlightRef = useRef(false);

  const handleUnlockGmailAttachment = useCallback(async () => {
    if (!userId || !activeGmailLocked) return;
    if (unlockInFlightRef.current) return;
    // Blank field: server tries bank-specific combinations first, then generic ones.
    // A typed password is sent as the first candidate and still works as before.
    const typedPassword = pdfPassword.trim();

    unlockInFlightRef.current = true;
    setUnlockingGmail(true);
    setPdfPasswordError(null);
    showInfo(UI_TEXT.IMPORT_PDF_UNLOCKING);

    try {
      const res = await authedFetch("/api/gmail/unlock-attachment", {
        method: "POST",
        headers: streamApiHeaders(),
        body: JSON.stringify({
          userId,
          messageId: activeGmailLocked.messageId,
          attachmentId: activeGmailLocked.attachmentId,
          filename: activeGmailLocked.filename,
          subject: activeGmailLocked.subject,
          from: activeGmailLocked.from,
          bankLabel: activeGmailLocked.bankLabel,
          passwordHint: activeGmailLocked.passwordHint,
          ...(typedPassword ? { pdfPassword: typedPassword } : {}),
        }),
      });

      type UnlockAttachmentBody = {
        transactions?: ParsedStatementTransaction[];
        meta?: {
          discoveredCategories?: DiscoveredCategories;
          pdfUnlockPassword?: string;
          pdfUnlockRuleId?: string;
          pdfUnlockPatternId?: string;
          pdfUnlockBankLabel?: string;
        };
        error?: string;
        code?: string;
      };
      const { ok, status, data, error } = await safeParseJsonResponse<UnlockAttachmentBody>(
        res,
        GMAIL_ERROR_MESSAGES.UNLOCK_ATTACHMENT_FAILED,
      );

      if (!ok) {
        const mapped = mapStatementApiError(
          status,
          data ?? { error: error ?? undefined },
          GMAIL_ERROR_MESSAGES.UNLOCK_ATTACHMENT_FAILED,
        );
        if (mapped.kind === "pdf_password") {
          setPdfPasswordError(mapped.message);
          return;
        }
        // Auth 401 / UNAUTHORIZED — never show incorrect-password copy.
        setPdfPasswordError(mapped.message);
        showError(mapped.message);
        return;
      }

      if (!data?.transactions?.length) {
        throw new Error(ERROR_MESSAGES.STATEMENT_NO_TRANSACTIONS);
      }

      const baseRows = parsedToStaging(data.transactions);
      let rows = baseRows;
      let discovered: DiscoveredCategories | undefined;
      try {
        const enriched = await enrichStagingCategoriesWithAi(
          baseRows,
          { income: catalogLists.income, expense: catalogLists.expense },
          rules,
        );
        rows = enriched.rows;
        discovered = enriched.discovered;
      } catch {
        rows = baseRows;
      }
      const sourced = attachSourceToRows(rows, {
        id: `gmail:${activeGmailLocked.messageId}:${activeGmailLocked.attachmentId}`,
        name: activeGmailLocked.filename || IMPORT_STREAM.FALLBACK_FILE_NAME,
        messageId: activeGmailLocked.messageId,
        attachmentId: activeGmailLocked.attachmentId,
        bankLabel:
          activeGmailLocked.bankLabel || data.meta?.pdfUnlockBankLabel || undefined,
        statementPeriod:
          extractStatementPeriod(activeGmailLocked.subject, activeGmailLocked.filename) ?? undefined,
      });
      shouldScrollToPreviewRef.current = true;
      appendStagingRows(sourced);
      // Prefer AI-enriched discoveries from staging; skip duplicate meta persist.
      persistDiscoveredCategories(discovered);

      const nextQueue = removeLockedItem(userId, activeGmailLocked.id);
      setGmailLockedQueue(nextQueue);
      setPdfPassword("");
      setPdfPasswordError(null);
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : GMAIL_ERROR_MESSAGES.UNLOCK_ATTACHMENT_FAILED;
      setPdfPasswordError(message);
      showError(message);
    } finally {
      unlockInFlightRef.current = false;
      setUnlockingGmail(false);
    }
  }, [
    activeGmailLocked,
    appendStagingRows,
    catalogLists.expense,
    catalogLists.income,
    pdfPassword,
    persistDiscoveredCategories,
    rules,
    userId,
  ]);

  const handleSkipGmailLocked = useCallback(() => {
    if (!userId || !activeGmailLocked) return;
    const skippedName = activeGmailLocked.filename || IMPORT_STREAM.FALLBACK_FILE_NAME;
    const nextQueue = removeLockedItem(userId, activeGmailLocked.id);
    setGmailLockedQueue(nextQueue);
    setPdfPassword("");
    setPdfPasswordError(null);
    showInfo(IMPORT_STREAM_UI.FILE_FAILURE_BANNER.replace("{count}", "1").replace("{names}", skippedName));
  }, [activeGmailLocked, userId]);

  const handleUnlockSubmit = useCallback(() => {
    if (pdfLocked) {
      handleUnlockPdf();
      return;
    }
    void handleUnlockGmailAttachment();
  }, [handleUnlockGmailAttachment, handleUnlockPdf, pdfLocked]);

  const handleGmailTransactions = useCallback(
    (parsed: ParsedStatementTransaction[], meta: GmailSyncResponse["meta"]) => {
      setFile(null);
      setParseError(null);
      setPdfLocked(false);
      setPdfPassword("");
      setPdfPasswordError(null);

      const locked = meta.lockedAttachments ?? [];
      if (userId && locked.length > 0) {
        setGmailLockedQueue(mergeLockedQueue(userId, locked));
      } else if (userId) {
        setGmailLockedQueue(readLockedQueue(userId));
      }

      if (parsed.length > 0) {
        shouldScrollToPreviewRef.current = true;
        const source = {
          id: `gmail:sync:${Date.now()}`,
          name: GMAIL_UI_TEXT.SECTION_AUTOMATION,
        };
        const baseRows = parsedToStaging(parsed);
        // Same AI/keyword enrichment as Excel import — Gmail alerts often land as Other.
        void enrichStagingCategoriesWithAi(
          baseRows,
          { income: catalogLists.income, expense: catalogLists.expense },
          rules,
        )
          .then(({ rows, discovered }) => {
            appendStagingRows(attachSourceToRows(rows, source));
            persistDiscoveredCategories(discovered);
            if (meta.discoveredCategories) {
              persistDiscoveredCategories(meta.discoveredCategories);
            }
          })
          .catch(() => {
            appendStagingRows(attachSourceToRows(baseRows, source));
            if (meta.discoveredCategories) {
              persistDiscoveredCategories(meta.discoveredCategories);
            }
          });
      } else if (meta.discoveredCategories) {
        persistDiscoveredCategories(meta.discoveredCategories);
      }
    },
    [appendStagingRows, catalogLists.expense, catalogLists.income, persistDiscoveredCategories, rules, userId],
  );

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) void handleFile(selected);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const selected = e.dataTransfer.files?.[0];
    if (selected) void handleFile(selected);
  };

  const handleToggle = useCallback(
    (key: string, selected: boolean) => {
      // Exact hard duplicates cannot be selected for import.
      if (selected && duplicateKeys.has(key)) return;
      setStaging((prev) => prev.map((row) => (row.key === key ? { ...row, selected } : row)));
    },
    [duplicateKeys],
  );

  const handleRowChange = useCallback((key: string, patch: Partial<StagingRow>) => {
    setStaging((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch, userOverridden: true } : row)));
  }, []);

  const finishStreamResult = useCallback(
    (result: Awaited<ReturnType<typeof runImportStream>>, selectedDupCount: number) => {
      const { job, savedIds, fullySuccessful } = result;
      const counts = countRecordsByStatus(job);
      setStreamJobSnapshot(job);
      setImportProgress(counts);
      activeStreamJobRef.current = job;

      if (savedIds.length > 0) {
        setLastImportBatchIds(savedIds);
        setImportedCount(counts.importedRecords);
        const focusRows = job.rows
          .filter((row) => job.records[row.key]?.status === IMPORT_RECORD_STATUS.IMPORTED)
          .map(
            (row) =>
              ({
                id: row.key,
                date: row.date,
                amount: row.amount,
                type: row.type,
                title: row.title,
              }) as Transaction,
          );
        focusUiOnImported(dispatch, focusRows);
      }

      if (fullySuccessful) {
        resetStaging();
        if (selectedDupCount > 0) {
          showSuccess(
            UI_TEXT.IMPORT_SUCCESS_WITH_DUPLICATES.replace("{count}", String(counts.importedRecords)).replace(
              "{duplicates}",
              String(selectedDupCount),
            ),
          );
        } else {
          showSuccess(UI_TEXT.IMPORT_SUCCESS_COUNT.replace("{count}", String(counts.importedRecords)));
        }
        window.setTimeout(() => setImportedCount(0), TIMEOUTS.IMPORT_SUCCESS);
        return;
      }

      if (job.lastError === IMPORT_STREAM.USER_MISMATCH_REASON) {
        showError(ERROR_MESSAGES.IMPORT_USER_MISMATCH);
        return;
      }

      if (job.lastError === IMPORT_STREAM.PERSIST_FAILED_REASON) {
        showError(IMPORT_STREAM_UI.PERSIST_FAILED);
        // Mid-stream interrupt: persist warning is enough. After completed_with_errors, keep banners.
        if (job.status === IMPORT_JOB_STATUS.INTERRUPTED) return;
      }

      const failedFiles = listFailedFileNames(job);
      const failedSamples = listFailedRecordSamples(job);

      if (counts.pendingRecords > 0) {
        showError(IMPORT_STREAM_UI.COMPLETE_GATE_BLOCKED.replace("{pending}", String(counts.pendingRecords)));
      } else if (counts.failedRecords > 0) {
        showError(
          IMPORT_STREAM_UI.PARTIAL_FAILURE.replace("{imported}", String(counts.importedRecords))
            .replace("{rows}", String(counts.totalRecords))
            .replace("{failed}", String(counts.failedRecords))
            .replace("{skipped}", String(counts.skippedRecords))
            .replace("{sample}", failedSamples.join(", ") || "—"),
        );
      }

      if (failedFiles.length > 0) {
        showInfo(
          IMPORT_STREAM_UI.FILE_FAILURE_BANNER.replace("{count}", String(failedFiles.length)).replace(
            "{names}",
            failedFiles.join(", "),
          ),
        );
      }

      if (counts.failedRecords > 0 && failedSamples.length > 0) {
        showInfo(
          IMPORT_STREAM_UI.RECORD_FAILURE_BANNER.replace("{count}", String(counts.failedRecords)).replace(
            "{sample}",
            failedSamples.join(", "),
          ),
        );
      }
    },
    [dispatch, resetStaging],
  );

  const executeImportStream = useCallback(
    async (job: ImportStreamJob, selectedDupCount: number) => {
      if (!userId || importInFlightRef.current) return;
      if (job.userId !== userId) {
        showError(ERROR_MESSAGES.IMPORT_USER_MISMATCH);
        return;
      }
      importInFlightRef.current = true;
      setImporting(true);
      activeStreamJobRef.current = job;
      setStreamJobSnapshot(job);
      setImportProgress(countRecordsByStatus(job));

      try {
        const result = await runImportStream(job, {
          commitBatch: async (items) => dispatch(addTransactionsBulk(items)).unwrap(),
          onProgress: (progress, liveJob) => {
            activeStreamJobRef.current = liveJob;
            setStreamJobSnapshot(liveJob);
            setImportProgress(progress);
          },
        });
        // Release before finishStreamResult so full-success resetStaging is not blocked.
        importInFlightRef.current = false;
        finishStreamResult(result, selectedDupCount);
      } catch (err) {
        const raw =
          typeof err === "string"
            ? err
            : err && typeof err === "object" && "message" in err
              ? String((err as { message?: unknown }).message || "")
              : "";
        const message = /permission|insufficient/i.test(raw)
          ? importFirestoreBlockedUserMessage()
          : raw || ERROR_MESSAGES.SAVE_FAILED;
        const interrupted = markJobInterrupted(activeStreamJobRef.current || job);
        if (!writeImportStreamJob(userId, interrupted)) {
          showInfo(IMPORT_STREAM_UI.PERSIST_FAILED);
        }
        activeStreamJobRef.current = interrupted;
        setStreamJobSnapshot(interrupted);
        setImportProgress(countRecordsByStatus(interrupted));
        showError(message);
      } finally {
        importInFlightRef.current = false;
        setImporting(false);
      }
    },
    [dispatch, finishStreamResult, userId],
  );

  const handleImport = async () => {
    if (!userId) {
      showError(ERROR_MESSAGES.IMPORT_REQUIRES_SIGN_IN);
      return;
    }

    const selected = staging.filter((r) => r.selected && !duplicateKeys.has(r.key));
    if (selected.length === 0) {
      showError(UI_TEXT.IMPORT_NONE_SELECTED);
      return;
    }

    const selectedKeys = selected.map((r) => r.key);
    const fingerprint = buildImportFingerprint(selectedKeys);
    // Prefer live snapshot over sessionStorage when persist failed mid-stream (stale resume map).
    const existing = preferFresherImportJob(streamJobSnapshot, readImportStreamJob(userId), userId);
    // Fresh STREAMING (any fingerprint) = another runner is likely live; don't start a second stream.
    if (existing?.status === IMPORT_JOB_STATUS.STREAMING && !isStaleStreamingJob(existing)) {
      setStreamJobSnapshot(existing);
      setImportProgress(countRecordsByStatus(existing));
      showInfo(IMPORT_STREAM_UI.BUSY_IN_PROGRESS);
      return;
    }
    // Only auto-resume when the pending job matches the current selection fingerprint.
    if (existing && jobHasRetryableWork(existing) && existing.fingerprint === fingerprint) {
      showInfo(
        IMPORT_STREAM_UI.RESUMING.replace("{current}", String(existing.completedBatches + 1)).replace(
          "{total}",
          String(Math.max(existing.totalBatches, 1)),
        ),
      );
      await executeImportStream(existing, selected.filter((r) => duplicateKeys.has(r.key)).length);
      return;
    }

    // Account for every staging row: selected → pending, deselected → skipped (flagged).
    // Hard duplicates are force-skipped at job creation (never written to the ledger).
    const hardDuplicateKeys = new Set(duplicateKeys.keys());
    const job = createImportStreamJob(userId, staging, { hardDuplicateKeys });
    // Persist best-effort; runImportStream + finishStreamResult warn if resume map is not durable.
    if (!writeImportStreamJob(userId, job)) {
      showInfo(IMPORT_STREAM_UI.PERSIST_FAILED);
    }
    const selectedDupCount = selected.filter((r) => hardDuplicateKeys.has(r.key)).length;
    await executeImportStream(job, selectedDupCount);
  };

  const handleRetryFailedImport = useCallback(async () => {
    if (!userId) return;
    const job = preferFresherImportJob(streamJobSnapshot, readImportStreamJob(userId), userId);
    if (!job || !jobHasRetryableWork(job)) {
      showError(UI_TEXT.IMPORT_NONE_SELECTED);
      return;
    }
    if (job.status === IMPORT_JOB_STATUS.STREAMING && !isStaleStreamingJob(job)) {
      setStreamJobSnapshot(job);
      setImportProgress(countRecordsByStatus(job));
      showInfo(IMPORT_STREAM_UI.BUSY_IN_PROGRESS);
      return;
    }
    showInfo(
      IMPORT_STREAM_UI.RESUMING.replace("{current}", String(job.completedBatches + 1)).replace(
        "{total}",
        String(Math.max(job.totalBatches, 1)),
      ),
    );
    await executeImportStream(job, 0);
  }, [executeImportStream, streamJobSnapshot, userId]);

  /** Auto-resume interrupted streaming imports; persist interrupt on page hide. */
  useEffect(() => {
    if (!userId) return;

    const existing = readImportStreamJob(userId);
    // Storage key is per-user; still require job.userId bind before resume/UI hydrate.
    if (existing && existing.userId === userId && shouldAutoResumeImportJob(existing)) {
      setStreamJobSnapshot(existing);
      setImportProgress(countRecordsByStatus(existing));
      showInfo(
        IMPORT_STREAM_UI.RESUMING.replace("{current}", String(existing.completedBatches + 1)).replace(
          "{total}",
          String(Math.max(existing.totalBatches, 1)),
        ),
      );
      void executeImportStream(existing, 0);
    } else if (existing && existing.userId === userId) {
      // Fresh STREAMING: show progress only — another runner may still be live.
      setStreamJobSnapshot(existing);
      setImportProgress(countRecordsByStatus(existing));
    }

    const onHide = () => {
      if (document.visibilityState === GMAIL_DEFAULTS.DOCUMENT_VISIBLE_STATE) return;
      const live = activeStreamJobRef.current;
      if (!live || !importInFlightRef.current) return;
      const interrupted = interruptImportStream(live);
      activeStreamJobRef.current = interrupted;
      setStreamJobSnapshot(interrupted);
    };

    document.addEventListener(GMAIL_DEFAULTS.DOCUMENT_VISIBILITY_EVENT, onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener(GMAIL_DEFAULTS.DOCUMENT_VISIBILITY_EVENT, onHide);
      window.removeEventListener("pagehide", onHide);
    };
    // One-shot resume per signed-in user; avoid re-firing on callback identity churn.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [userId]);

  const confirmCleanup = async () => {
    if (!userId) return;
    const count = importedTransactionsCount;
    try {
      await dispatch(deleteImportedTransactions(userId)).unwrap();
      setLastImportBatchIds([]);
      showSuccess(UI_TEXT.CLEANUP_SUCCESS.replace("{count}", count.toString()));
    } catch {
      showError(ERROR_MESSAGES.SAVE_FAILED);
    } finally {
      setShowCleanupDialog(false);
    }
  };

  const handleUndoLastImport = async () => {
    if (!lastImportBatchIds.length) return;
    try {
      const removed = await dispatch(deleteTransactionsByIds(lastImportBatchIds)).unwrap();
      setLastImportBatchIds([]);
      setImportedCount(0);
      showSuccess(UI_TEXT.IMPORT_UNDO_SUCCESS.replace("{count}", String(removed.length)));
    } catch {
      showError(ERROR_MESSAGES.SAVE_FAILED);
    }
  };

  const onSupport = () => {
    showInfo(UI_TEXT.IMPORT_SUPPORT_TIP);
  };

  const setAllSelected = (selected: boolean) => {
    setStaging((prev) =>
      prev.map((row) => ({
        ...row,
        // Never select exact hard duplicates (AI near-dupes remain toggleable).
        selected: selected ? !duplicateKeys.has(row.key) : false,
      })),
    );
  };

  const toggleVisibleSelected = useCallback(
    (selected: boolean) => {
      const visibleKeys = new Set(filteredStaging.map((r) => r.key));
      setStaging((prev) =>
        prev.map((row) => {
          if (!visibleKeys.has(row.key)) return row;
          return {
            ...row,
            selected: selected ? !duplicateKeys.has(row.key) : false,
          };
        }),
      );
    },
    [duplicateKeys, filteredStaging],
  );

  const manualDropzoneProps: ManualStatementDropzoneProps = {
    dragOver,
    setDragOver,
    onDrop,
    onInputChange,
    parsing,
    parseProgress,
    inputRef,
    file,
  };

  const importTrustCards =
    staging.length === 0 && !parsing && !showUnlockPanel ? (
      <ImportTrustCards />
    ) : null;

  return (
    <PageShell className="bg-surface px-4 py-4 sm:px-6 sm:py-5 md:py-6">
      <ImportMobilePageHeader
        onClose={onClose}
        onSupport={onSupport}
        sampleCsvHref={UI_TEXT.SAMPLE_CSV_PATH}
        sampleCsvDownload={UI_TEXT.SAMPLE_CSV_FILENAME}
        importedTransactionsCount={importedTransactionsCount}
        onRequestCleanup={() => setShowCleanupDialog(true)}
      />

      <DesktopOnly>
        <Stack
          direction="row"
          spacing={3}
          alignItems="flex-start"
          justifyContent="space-between"
          fullWidth
        >
          <Stack spacing={0.5} className="min-w-0 flex-1">
            <Text variant="body" color="muted">
              {UI_TEXT.IMPORT_TRANSACTIONS_SUBTITLE}
            </Text>
          </Stack>

          <Stack
            direction="row"
            spacing={1}
            flexWrap="wrap"
            alignItems="center"
            className="shrink-0"
          >
            {onClose ? (
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={onClose}
                className="min-h-11"
                leftIcon={<CloseIcon className="h-4 w-4" />}
              >
                {UI_TEXT.CANCEL}
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onSupport}
              className="min-h-11"
              leftIcon={<HelpOutlineIcon className="h-4 w-4" />}
            >
              {UI_TEXT.IMPORT_SUPPORT}
            </Button>
            <a
              href={UI_TEXT.SAMPLE_CSV_PATH}
              download={UI_TEXT.SAMPLE_CSV_FILENAME}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-outline-variant/60 bg-card px-4 text-sm font-medium text-brand-deep transition hover:bg-surface-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-main/40"
            >
              <DownloadIcon className="h-4 w-4" />
              {UI_TEXT.IMPORT_SAMPLE_CSV}
            </a>
            {importedTransactionsCount > 0 ? (
              <Button
                variant="danger"
                size="md"
                onClick={() => setShowCleanupDialog(true)}
                className="min-h-11"
                leftIcon={<DeleteIcon className="h-4 w-4" />}
              >
                {UI_TEXT.CLEANUP_IMPORTED_DATA}
                <span className="ml-1">({importedTransactionsCount})</span>
              </Button>
            ) : null}
          </Stack>
        </Stack>
      </DesktopOnly>

      <ImportStepper activeStep={activeStep} className="max-md:!py-3" />

      {showSourcePicker ? (
        <Stack spacing={2} fullWidth>
          <SegmentedTabs
            variant="compact"
            ariaLabel={UI_TEXT.IMPORT_SOURCE_TABS_ARIA}
            value={importSource}
            onChange={setImportSource}
            options={[
              { value: IMPORT_MOBILE_SOURCE.UPLOAD, label: UI_TEXT.IMPORT_SOURCE_TAB_UPLOAD },
              { value: IMPORT_MOBILE_SOURCE.GMAIL, label: UI_TEXT.IMPORT_SOURCE_TAB_GMAIL },
            ]}
          />
          {importSource === IMPORT_MOBILE_SOURCE.GMAIL ? (
            <>
              <MobileOnly>
                <Stack spacing={2} fullWidth>
                  <GmailIntegrationCard />
                  <GmailSyncPanel
                    hidePanelTitle
                    hideConnectionHeader
                    onTransactionsFetched={handleGmailTransactions}
                  />
                </Stack>
              </MobileOnly>
              <div className="hidden md:contents">
                <Section
                  title={GMAIL_UI_TEXT.SECTION_AUTOMATION}
                  titleId="import-automation-heading"
                  enter
                  enterDelay={1}
                >
                  <Text variant="caption" className="-mt-1 block">
                    {GMAIL_UI_TEXT.SECTION_AUTOMATION_HINT}
                  </Text>
                  <GmailSyncPanel onTransactionsFetched={handleGmailTransactions} />
                </Section>
              </div>
            </>
          ) : (
            <>
              <MobileOnly>
                <Stack spacing={2} fullWidth>
                  <Text variant="caption" color="muted" className="leading-snug">
                    {GMAIL_UI_TEXT.SECTION_MANUAL_HINT}
                  </Text>
                  <ManualStatementDropzone {...manualDropzoneProps} compact />
                  <ImportAddTransactionRow onOpen={() => setIsAddTransactionModalOpen(true)} />
                </Stack>
              </MobileOnly>
              <div className="hidden md:contents">
                <Section
                  title={GMAIL_UI_TEXT.SECTION_MANUAL}
                  titleId="import-manual-heading"
                  enter
                  enterDelay={2}
                >
                  <Text variant="caption" className="-mt-1 block">
                    {GMAIL_UI_TEXT.SECTION_MANUAL_HINT}
                  </Text>
                  <ManualStatementDropzone {...manualDropzoneProps} />
                </Section>
                <ImportAddTransactionRow onOpen={() => setIsAddTransactionModalOpen(true)} />
              </div>
            </>
          )}
          {importTrustCards}
        </Stack>
      ) : null}

      {importedCount > 0 ? (
        <SurfaceCard
          enter
          interactive={false}
          className="!border-income/30 !bg-success-soft"
          contentClassName="!py-3"
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            alignItems={{ sm: "center" }}
            justifyContent="space-between"
            fullWidth
          >
            <Text variant="body" color="income" className="!font-medium">
              {UI_TEXT.IMPORT_SUCCESS_COUNT.replace("{count}", String(importedCount))}
            </Text>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              {lastImportBatchIds.length > 0 ? (
                <Button type="button" variant="outline" size="sm" onClick={() => void handleUndoLastImport()}>
                  {UI_TEXT.IMPORT_UNDO_LAST}
                </Button>
              ) : null}
              {onClose ? (
                <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                  {UI_TEXT.DONE}
                </Button>
              ) : null}
            </Stack>
          </Stack>
        </SurfaceCard>
      ) : null}

      {parseError && !parsing ? (
        <SurfaceCard interactive={false} enter className="!border-warning/35 !bg-warning-soft">
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            alignItems={{ sm: "flex-start" }}
            justifyContent="space-between"
            fullWidth
          >
            <Stack direction="row" spacing={1.5} alignItems="flex-start" className="min-w-0">
              <WarningIcon className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
              <Stack spacing={0.5} className="min-w-0">
                <Text variant="body" className="!font-semibold">
                  {UI_TEXT.IMPORT_PARSE_ERROR_TITLE}
                </Text>
                <Text variant="caption">{parseError}</Text>
              </Stack>
            </Stack>
            <Stack direction="row" spacing={1} flexWrap="wrap" className="shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canRetryParse}
                onClick={() => {
                  const retry = lastFailedFileRef.current;
                  if (retry) void handleFile(retry);
                }}
              >
                {UI_TEXT.IMPORT_PARSE_RETRY}
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  setParseError(null);
                  inputRef.current?.click();
                }}
              >
                {UI_TEXT.IMPORT_PARSE_CHOOSE_ANOTHER}
              </Button>
            </Stack>
          </Stack>
        </SurfaceCard>
      ) : null}

      <TransactionModal open={isAddTransactionModalOpen} onClose={() => setIsAddTransactionModalOpen(false)} />

      {showUnlockPanel ? (
        <div ref={unlockPanelRef}>
          <Section
            title={UI_TEXT.IMPORT_PDF_LOCKED_TITLE}
            titleId="import-pdf-locked-heading"
            titleClassName="hidden md:block"
            enter
            className="max-md:[&>div>div:first-child]:hidden"
            actions={
              <Stack
                spacing={0.5}
                alignItems="flex-end"
                className="hidden min-w-0 md:flex"
              >
                <ImportPdfLockedSourceMeta
                  pdfLocked={pdfLocked}
                  fileName={file?.name}
                  gmailItem={activeGmailLocked}
                />
                <ImportLockedWaitingCount count={unlockWaitingCount} />
              </Stack>
            }
          >
            <SurfaceCard interactive={false} disableContentPadding className="!border-warning/35">
              <div className="border-b border-warning/20 bg-warning-soft/60 px-3 py-2.5 md:hidden">
                <Stack spacing={0.75} className="min-w-0">
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    justifyContent="space-between"
                    className="min-w-0 gap-2"
                  >
                    <Stack direction="row" spacing={1} alignItems="center" className="min-w-0 flex-1">
                      <ShieldLockIcon className="h-4 w-4 shrink-0 text-warning" aria-hidden />
                      <Text
                        variant="subtitle"
                        component="h3"
                        id="import-pdf-locked-heading"
                        truncate
                        className="!text-sm !font-semibold !text-brand-deep"
                      >
                        {UI_TEXT.IMPORT_PDF_LOCKED_TITLE}
                      </Text>
                    </Stack>
                    <ImportLockedWaitingCount count={unlockWaitingCount} />
                  </Stack>
                  <ImportPdfLockedSourceMeta
                    pdfLocked={pdfLocked}
                    fileName={file?.name}
                    gmailItem={activeGmailLocked}
                    compact
                  />
                </Stack>
              </div>
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                className="hidden border-b border-warning/20 bg-warning-soft/60 px-4 py-3 md:flex sm:px-5"
              >
                <ShieldLockIcon className="h-5 w-5 shrink-0 text-warning" aria-hidden />
                <Text variant="caption" className="!font-semibold !text-brand-deep">
                  {UI_TEXT.IMPORT_STEP_REVIEW}
                </Text>
              </Stack>
              <Stack spacing={{ xs: 1.5, md: 2 }} className="px-3 py-3.5 sm:px-5 md:py-5">
                <Text variant="body" color="muted" className="max-md:!text-xs max-md:leading-snug">
                  {pdfLocked ? UI_TEXT.IMPORT_PDF_LOCKED_BODY : GMAIL_UI_TEXT.IMPORT_GMAIL_LOCKED_BODY}
                </Text>

                <ProgressPercent
                  value={unlockProgressPercent}
                  label={(pdfLocked ? UI_TEXT.IMPORT_PDF_LOCKED_PROGRESS : GMAIL_UI_TEXT.IMPORT_GMAIL_LOCKED_PROGRESS)
                    .replace("{unlocked}", String(unlockProgressUnlocked))
                    .replace("{total}", String(unlockProgressTotal))}
                  ariaLabel={
                    pdfLocked ? UI_TEXT.IMPORT_PDF_LOCKED_PROGRESS_ARIA : GMAIL_UI_TEXT.IMPORT_GMAIL_LOCKED_PROGRESS_ARIA
                  }
                  className="max-w-md"
                />

                {!pdfLocked && gmailLockedQueue.length > 1 ? (
                  <ul
                    className={IMPORT_CHIP_WRAP_CLASS}
                    aria-label={GMAIL_UI_TEXT.IMPORT_GMAIL_LOCKED_QUEUE_ARIA}
                  >
                    {gmailLockedQueue.map((item, index) => {
                      const bankLabel = item.bankLabel || GMAIL_UI_TEXT.IMPORT_GMAIL_BANK_LABEL_FALLBACK;
                      return (
                        <li key={item.id} className="max-w-full min-w-0">
                          <ImportFileNameChip name={item.filename} bankLabel={bankLabel} active={index === 0} />
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                <Stack spacing={1} className="max-w-md">
                  <label htmlFor="import-pdf-password" className="text-sm font-semibold text-brand-deep">
                    {UI_TEXT.IMPORT_PDF_PASSWORD_LABEL}
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                      <KeyIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
                      <input
                        id="import-pdf-password"
                        type={showPdfPassword ? "text" : "password"}
                        autoComplete="off"
                        value={pdfPassword}
                        disabled={parsing || unlockingGmail}
                        placeholder={UI_TEXT.IMPORT_PDF_PASSWORD_PLACEHOLDER}
                        onChange={(e) => {
                          setPdfPassword(e.target.value);
                          if (pdfPasswordError) setPdfPasswordError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleUnlockSubmit();
                          }
                        }}
                        className="h-11 w-full rounded-xl border border-outline-variant bg-surface-low pl-9 pr-12 text-sm text-brand-deep outline-none ring-primary-main/30 placeholder:text-on-surface-variant focus:ring-2 disabled:opacity-60"
                      />
                      <button
                        type="button"
                        disabled={parsing || unlockingGmail}
                        onClick={() => setShowPdfPassword((prev) => !prev)}
                        aria-label={
                          showPdfPassword ? DESIGN_SYSTEM_UI.HIDE_PASSWORD : DESIGN_SYSTEM_UI.SHOW_PASSWORD
                        }
                        className={cn(
                          "absolute right-1 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-brand-deep disabled:opacity-50",
                          RESPONSIVE.TOUCH_TARGET_CLASS,
                        )}
                      >
                        {showPdfPassword ? (
                          <VisibilityOffIcon className="h-4 w-4" aria-hidden />
                        ) : (
                          <VisibilityIcon className="h-4 w-4" aria-hidden />
                        )}
                      </button>
                    </div>
                    <DialogPrimaryButton
                      type="button"
                      loading={parsing || unlockingGmail}
                      disabled={parsing || unlockingGmail}
                      onClick={handleUnlockSubmit}
                      className="sm:min-w-35"
                    >
                      {UI_TEXT.IMPORT_PDF_UNLOCK}
                    </DialogPrimaryButton>
                  </div>
                  {!pdfLocked && activeGmailLocked ? (
                    <p className="text-xs leading-relaxed text-on-surface-variant dark:text-on-surface-variant">
                      <span className="font-semibold text-brand-deep/80 dark:text-on-surface">
                        {GMAIL_UI_TEXT.IMPORT_GMAIL_PASSWORD_HINT_LABEL}:{" "}
                      </span>
                      {activeGmailLocked.passwordHint || GMAIL_UI_TEXT.IMPORT_GMAIL_PASSWORD_HINT_FALLBACK}{" "}
                      {GMAIL_UI_TEXT.PDF_PASSWORD_HINT}
                    </p>
                  ) : null}
                  {pdfPasswordError ? (
                    <p role="alert" className="text-xs text-expense">
                      {pdfPasswordError}
                    </p>
                  ) : null}
                </Stack>

                <Stack direction="row" spacing={1} flexWrap="wrap" className="pt-1">
                  {pdfLocked ? (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={parsing || importing}
                        onClick={resetStaging}
                      >
                        {UI_TEXT.IMPORT_DISCARD_ALL}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={parsing}
                        onClick={() => {
                          setPdfLocked(false);
                          setPdfPassword("");
                          setPdfPasswordError(null);
                          setFile(null);
                          lastFailedFileRef.current = null;
                          inputRef.current?.click();
                        }}
                      >
                        {UI_TEXT.IMPORT_PARSE_CHOOSE_ANOTHER}
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={unlockingGmail}
                      onClick={handleSkipGmailLocked}
                    >
                      {GMAIL_UI_TEXT.IMPORT_GMAIL_LOCKED_SKIP}
                    </Button>
                  )}
                </Stack>
              </Stack>
            </SurfaceCard>
          </Section>
        </div>
      ) : null}

      {staging.length > 0 ? (
        <div ref={previewRef}>
          <SurfaceCard interactive={false} disableContentPadding enter>
            <div
              role="status"
              className="border-b border-primary-main/15 bg-primary-soft/40 px-4 py-3 sm:px-6"
            >
              <Text variant="body" className="!text-sm !font-semibold">
                {UI_TEXT.IMPORT_READY_TO_REVIEW.replace("{count}", String(staging.length))}
              </Text>
            </div>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              alignItems={{ sm: "center" }}
              justifyContent="space-between"
              className="border-b border-outline-variant/60 px-4 py-4 sm:px-6"
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <ListAltIcon className="h-5 w-5 shrink-0 text-primary-main" aria-hidden />
                <Text variant="title" component="h2">
                  {UI_TEXT.IMPORT_PREVIEW_TITLE}
                </Text>
              </Stack>
              <Stack
                direction="row"
                spacing={{ xs: 1, sm: 1.5 }}
                flexWrap="wrap"
                alignItems="center"
                className="text-xs sm:text-sm"
              >
                <Text variant="caption" className="!font-medium">
                  {UI_TEXT.IMPORT_AUTO_MAPPING}{" "}
                  <span className="font-semibold text-income">{UI_TEXT.IMPORT_AUTO_MAPPING_ACTIVE}</span>
                </Text>
                <span className="hidden h-4 w-px bg-outline-variant sm:block" aria-hidden />
                <Text variant="caption" className="!font-medium">
                  {UI_TEXT.IMPORT_TRANSACTIONS_FOUND.replace("{count}", String(staging.length))}
                </Text>
                <button
                  type="button"
                  onClick={() => setAllSelected(true)}
                  className="inline-flex min-h-11 items-center text-primary-main hover:underline"
                >
                  {UI_TEXT.IMPORT_SELECT_ALL}
                </button>
                <button
                  type="button"
                  onClick={() => setAllSelected(false)}
                  className="inline-flex min-h-11 items-center text-on-surface-variant hover:underline"
                >
                  {UI_TEXT.IMPORT_DESELECT_ALL}
                </button>
              </Stack>
            </Stack>

            {duplicateCount > 0 ? (
              <Stack
                direction="row"
                spacing={1.5}
                alignItems="flex-start"
                className="border-b border-warning/30 bg-warning-soft px-4 py-3 sm:px-6"
                component="div"
              >
                <WarningIcon className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
                <Text variant="body" className="!font-medium">
                  {selectedDuplicateCount > 0
                    ? UI_TEXT.IMPORT_DUPLICATE_BANNER.replace("{count}", String(duplicateCount)).replace(
                      "{selected}",
                      String(selectedDuplicateCount),
                    )
                    : UI_TEXT.IMPORT_DUPLICATE_BANNER_NONE_SELECTED.replace("{count}", String(duplicateCount))}
                </Text>
              </Stack>
            ) : null}

            {aiDuplicateCount > 0 ? (
              <Stack
                direction="row"
                spacing={1.5}
                alignItems="flex-start"
                className="border-b border-info/30 bg-info-soft px-4 py-3 sm:px-6"
                component="div"
              >
                <WarningIcon className="mt-0.5 h-5 w-5 shrink-0 text-info" aria-hidden />
                <Text variant="body" className="!font-medium">
                  {selectedAiDuplicateCount > 0
                    ? UI_TEXT.IMPORT_AI_DUPLICATE_BANNER.replace("{count}", String(aiDuplicateCount)).replace(
                      "{selected}",
                      String(selectedAiDuplicateCount),
                    )
                    : UI_TEXT.IMPORT_AI_DUPLICATE_BANNER_NONE_SELECTED.replace("{count}", String(aiDuplicateCount))}
                </Text>
              </Stack>
            ) : null}

            <div
              role="radiogroup"
              aria-label={DESIGN_SYSTEM_UI.IMPORT_FILTER_ARIA}
              className="flex flex-wrap items-center gap-1.5 border-b border-outline-variant/60 bg-surface-low/60 px-4 py-2.5 sm:px-6"
            >
              {(
                [
                  {
                    id: IMPORT_TRIAGE_FILTERS.ALL,
                    label: DESIGN_SYSTEM_UI.IMPORT_FILTER_ALL,
                    count: staging.length,
                  },
                  {
                    id: IMPORT_TRIAGE_FILTERS.SELECTED,
                    label: DESIGN_SYSTEM_UI.IMPORT_FILTER_SELECTED,
                    count: importableSelectedRows.length,
                  },
                  {
                    id: IMPORT_TRIAGE_FILTERS.REVIEW,
                    label: DESIGN_SYSTEM_UI.IMPORT_FILTER_REVIEW,
                    count: reviewCount,
                  },
                  {
                    id: IMPORT_TRIAGE_FILTERS.DUPLICATES,
                    label: DESIGN_SYSTEM_UI.IMPORT_FILTER_DUPLICATES,
                    count: totalFlaggedDuplicatesCount,
                  },
                ] as const
              ).map((pill) => {
                const active = triageFilter === pill.id;
                return (
                  <Chip
                    key={pill.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    size="sm"
                    tone="brand"
                    selected={active}
                    onClick={() => setTriageFilter(pill.id)}
                    className={cn(!active && "!bg-card !text-on-surface-variant")}
                  >
                    {`${pill.label} (${pill.count})`}
                  </Chip>
                );
              })}
            </div>

            <DesktopOnly>
              <ImportPreviewTable
                rows={filteredStaging}
                duplicateKeys={duplicateKeys}
                onToggle={handleToggle}
                onRowChange={handleRowChange}
                onToggleAll={toggleVisibleSelected}
                emptyMessage={
                  triageFilter === IMPORT_TRIAGE_FILTERS.ALL
                    ? DESIGN_SYSTEM_UI.EMPTY_TABLE
                    : DESIGN_SYSTEM_UI.IMPORT_FILTER_EMPTY
                }
              />
            </DesktopOnly>

            <MobileOnly>
              <Stack spacing={1} className="p-3 pb-28">
                {filteredMobileStaging.length === 0 ? (
                  <Text variant="body" color="muted" className="py-8 text-center">
                    {triageFilter === IMPORT_TRIAGE_FILTERS.ALL
                      ? DESIGN_SYSTEM_UI.EMPTY_TABLE
                      : DESIGN_SYSTEM_UI.IMPORT_FILTER_EMPTY}
                  </Text>
                ) : (
                  filteredMobileStaging.map((row) => (
                    <ImportPreviewRow
                      key={row.key}
                      row={row}
                      isDuplicate={duplicateKeys.has(row.key)}
                      duplicateReason={duplicateKeys.get(row.key)}
                      onToggle={handleToggle}
                      onRowChange={handleRowChange}
                      variant="card"
                    />
                  ))
                )}
              </Stack>
            </MobileOnly>

            <Stack
              spacing={2}
              className="sticky bottom-0 z-20 border-t border-outline-variant/60 bg-card/95 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-6 lg:static lg:bg-card lg:pb-4 lg:backdrop-blur-none"
            >
              {(importing || importProgress) && importProgress ? (
                <div className="w-full space-y-2">
                  <ProgressPercent
                    value={importProgress.percent}
                    label={IMPORT_STREAM_UI.PROGRESS.replace(
                      "{current}",
                      String(
                        Math.min(importProgress.completedBatches + (importing ? 1 : 0), importProgress.totalBatches),
                      ),
                    )
                      .replace("{total}", String(importProgress.totalBatches))
                      .replace("{imported}", String(importProgress.importedRecords))
                      .replace("{rows}", String(importProgress.totalRecords))}
                    ariaLabel={IMPORT_STREAM_UI.PROGRESS_ARIA}
                  />
                  <p className="text-xs tabular-nums text-on-surface-variant">
                    {IMPORT_STREAM_UI.RECORDS_SUMMARY.replace("{imported}", String(importProgress.importedRecords))
                      .replace("{failed}", String(importProgress.failedRecords))
                      .replace("{skipped}", String(importProgress.skippedRecords))
                      .replace("{pending}", String(importProgress.pendingRecords))}
                  </p>
                  {streamJobSnapshot ? (
                    <p className="text-xs tabular-nums text-on-surface-variant">
                      {IMPORT_STREAM_UI.FILES_SUMMARY.replace(
                        "{imported}",
                        String(streamJobSnapshot.files.filter((f) => f.status === IMPORT_FILE_STATUS.IMPORTED).length),
                      )
                        .replace(
                          "{failed}",
                          String(streamJobSnapshot.files.filter((f) => f.status === IMPORT_FILE_STATUS.FAILED).length),
                        )
                        .replace(
                          "{skipped}",
                          String(streamJobSnapshot.files.filter((f) => f.status === IMPORT_FILE_STATUS.SKIPPED).length),
                        )
                        .replace(
                          "{pending}",
                          String(
                            streamJobSnapshot.files.filter(
                              (f) => f.status === IMPORT_FILE_STATUS.PENDING || f.status === IMPORT_FILE_STATUS.IMPORTING,
                            ).length,
                          ),
                        )}
                    </p>
                  ) : null}
                </div>
              ) : null}
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-main">
                      <BoltIcon className="h-4 w-4" aria-hidden />
                    </div>
                    <p className="text-xs font-medium text-on-surface-variant sm:text-sm">
                      {UI_TEXT.IMPORT_AI_SUGGESTED.replace("{pct}", String(categorizedPct))}
                    </p>
                  </div>
                  <span className="hidden h-4 w-px bg-outline-variant/60 sm:block" aria-hidden />
                  <div
                    aria-live="polite"
                    className={cn(
                      "inline-flex flex-wrap items-center gap-2 rounded-md border border-outline-variant/60 bg-surface-low px-2.5 py-1 text-xs font-medium text-on-surface-variant",
                      numericClassName,
                    )}
                  >
                    <span className="font-semibold text-brand-deep">
                      {DESIGN_SYSTEM_UI.IMPORT_SELECTED_SUMMARY.replace(
                        "{count}",
                        String(importableSelectedRows.length),
                      )}
                    </span>
                    {selectedTotals.income > 0 && (
                      <span className="font-semibold text-income">
                        +{CURRENCY_SYMBOL}
                        {formatCurrency(selectedTotals.income)}
                      </span>
                    )}
                    {selectedTotals.expense > 0 && (
                      <span className="font-semibold text-expense">
                        -{CURRENCY_SYMBOL}
                        {formatCurrency(selectedTotals.expense)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                  <Button
                    onClick={resetImport}
                    variant="ghost"
                    disabled={
                      importing ||
                      (streamJobSnapshot?.status === IMPORT_JOB_STATUS.STREAMING &&
                        !isStaleStreamingJob(streamJobSnapshot))
                    }
                    className="sm:min-w-30"
                  >
                    {UI_TEXT.IMPORT_DISCARD_ALL}
                  </Button>
                  {streamJobSnapshot &&
                    !importing &&
                    jobHasRetryableWork(streamJobSnapshot) &&
                    (streamJobSnapshot.status === IMPORT_JOB_STATUS.FAILED ||
                      streamJobSnapshot.status === IMPORT_JOB_STATUS.INTERRUPTED ||
                      streamJobSnapshot.status === IMPORT_JOB_STATUS.COMPLETED_WITH_ERRORS) ? (
                    <Button onClick={() => void handleRetryFailedImport()} variant="primary" className="sm:min-w-40">
                      {IMPORT_STREAM_UI.RETRY_FAILED.replace(
                        "{count}",
                        String(importProgress?.failedRecords || importProgress?.pendingRecords || 0),
                      )}
                    </Button>
                  ) : (
                    <Button
                      onClick={() => void handleImport()}
                      variant="primary"
                      size="md"
                      loading={
                        importing ||
                        (streamJobSnapshot?.status === IMPORT_JOB_STATUS.STREAMING &&
                          !isStaleStreamingJob(streamJobSnapshot))
                      }
                      className="w-full min-h-11 font-semibold shadow-card sm:min-w-44"
                      aria-label={UI_TEXT.IMPORT_STEP_FINISH}
                    >
                      {UI_TEXT.IMPORT_ITEMS.replace("{count}", String(selectedCount))}
                    </Button>
                  )}
                </div>
              </div>
            </Stack>
          </SurfaceCard>
        </div>
      ) : null}

      <ConfirmDialog
        open={showCleanupDialog}
        onCancel={() => setShowCleanupDialog(false)}
        onConfirm={() => void confirmCleanup()}
        title={UI_TEXT.CLEANUP_IMPORTED_TITLE}
        message={`${UI_TEXT.CONFIRM_CLEANUP_IMPORTED} ${UI_TEXT.CONFIRM_CLEANUP_IMPORTED_COUNT.replace("{count}", String(importedTransactionsCount))}`}
        confirmLabel={UI_TEXT.DELETE}
        danger
      />
    </PageShell>
  );
}

type ManualStatementDropzoneProps = {
  dragOver: boolean;
  setDragOver: (value: boolean) => void;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
  onInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  parsing: boolean;
  parseProgress: { visible: boolean; percent: number; label: string };
  inputRef: React.RefObject<HTMLInputElement | null>;
  file: File | null;
  /** Slightly shorter vertical padding on phone. */
  compact?: boolean;
};

function ManualStatementDropzone({
  dragOver,
  setDragOver,
  onDrop,
  onInputChange,
  parsing,
  parseProgress,
  inputRef,
  file,
  compact = false,
}: ManualStatementDropzoneProps) {
  return (
    <SurfaceCard
      interactive
      disableContentPadding
      className={cn(
        "group !border !border-dashed !bg-card/80 transition-colors duration-fast ease-standard",
        dragOver
          ? "!border-primary-main !bg-primary-soft/40"
          : "!border-outline-variant hover:!border-primary-main/50 hover:!bg-card",
        (parsing || parseProgress.visible) && "pointer-events-none opacity-70",
      )}
    >
      <div
        className={cn(
          "cursor-pointer px-4 text-center",
          compact ? "py-8 sm:py-10" : "py-10 sm:py-14",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
      >
        <input ref={inputRef} type="file" accept=".csv,.pdf,.xlsx" onChange={onInputChange} className="hidden" />
        {parseProgress.visible ? (
          <div className="mx-auto w-full max-w-sm px-2">
            <ProgressPercent
              value={parseProgress.percent}
              label={parseProgress.label || UI_TEXT.IMPORT_PARSING}
              ariaLabel={UI_TEXT.IMPORT_PROGRESS_ARIA}
            />
          </div>
        ) : (
          <>
            <div
              className={cn(
                "mx-auto mb-4 flex items-center justify-center rounded-2xl bg-primary-main/5 text-primary-main transition-transform duration-300 group-hover:scale-110",
                compact ? "h-14 w-14 sm:h-16 sm:w-16" : "h-16 w-16 sm:h-20 sm:w-20",
              )}
            >
              <CloudUploadIcon className={cn(compact ? "h-9 w-9 sm:h-10 sm:w-10" : "h-10 w-10 sm:h-12 sm:w-12")} />
            </div>
            <Text variant="title" component="h3" className={compact ? "!text-base sm:!text-lg" : undefined}>
              {file ? <span className="break-all">{file.name}</span> : UI_TEXT.UPLOAD_DROP_HINT}
            </Text>
            <Text variant="body" color="muted" className="mt-1 block text-sm">
              {UI_TEXT.UPLOAD_BROWSE_HINT.replace("{maxMb}", String(maxFileMb()))}
            </Text>
            <Stack direction="row" spacing={1} flexWrap="wrap" justifyContent="center" className="mt-4">
              {[UI_TEXT.IMPORT_EXT_CSV, UI_TEXT.IMPORT_EXT_XLSX, UI_TEXT.IMPORT_EXT_PDF].map((ext) => (
                <Chip key={ext} as="span" size="sm" tone="neutral" className="uppercase tracking-wide">
                  {ext}
                </Chip>
              ))}
            </Stack>
          </>
        )}
      </div>
    </SurfaceCard>
  );
}

function ImportAddTransactionRow({ onOpen }: { onOpen: () => void }) {
  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems="center" justifyContent="center">
      <Text variant="label">{UI_TEXT.AUTH_OR}</Text>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onOpen}
        className="min-h-11 w-full max-w-xs sm:w-auto"
        leftIcon={<AddIcon className="h-4 w-4" />}
      >
        {UI_TEXT.ADD_TRANSACTION}
      </Button>
    </Stack>
  );
}

