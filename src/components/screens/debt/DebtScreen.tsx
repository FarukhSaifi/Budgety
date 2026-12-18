"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import Box from "@mui/material/Box";
import { v4 as uuidv4 } from "uuid";


import { CURRENCY_SYMBOL, DS_SPACING, NUMBER_FORMAT, RESPONSIVE, UI_TEXT } from "@constants";

import { DialogConfirmPair } from "@common";

import {
  Chip,
  ConfirmDialog,
  DsGrid,
  DsGridItem,
  EmptyState,
  Field,
  Input,
  Modal,
  PageShell,
  Section,
  Select,
  SkeletonBlock,
  Stack,
  SurfaceCard,
  Text,
} from "@ui";

import {
  AccountBalanceIcon,
  AddIcon,
  CreditCardIcon,
  DeleteIcon,
  EditIcon,
  MoreVertIcon,
  PaymentsIcon,
  TrendingDownIcon,
} from "@components/icons";
import { PageSectionPrimaryAddActions } from "@components/shell/PageSectionPrimaryAddActions";
import { ShellPrimaryCtaButton } from "@components/shell/ShellPrimaryCtaButton";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useResetOnOpen } from "@hooks/useResetOnOpen";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import {
  addDebt,
  deleteDebt,
  fetchDebts,
  setDebtStrategy,
  updateDebt,
} from "@store/slices/debtSlice";
import { cn } from "@utils/cn";
import {
  estimateMonthsToPayoff,
  formatDebtFreeDate,
  comparePayoffStrategies,
  sortDebts,
} from "@utils/debtPayoff";
import { showError, showSuccess } from "@utils/toast";

import type { Debt, DebtKind, DebtStrategy } from "@/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function kindLabel(kind: DebtKind): string {
  switch (kind) {
    case "credit_card":
      return "Credit Card";
    case "loan":
      return "Loan";
    default:
      return "Other";
  }
}

function kindIcon(kind: DebtKind) {
  const cls = "h-5 w-5";
  if (kind === "credit_card") return <CreditCardIcon className={cls} />;
  if (kind === "loan") return <AccountBalanceIcon className={cls} />;
  return <PaymentsIcon className={cls} />;
}

// ---------------------------------------------------------------------------
// Card context menu
// ---------------------------------------------------------------------------

function DebtCardMenu({
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={cn(
          RESPONSIVE.TOUCH_TARGET_CLASS,
          "inline-flex items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-low hover:text-on-surface",
        )}
        aria-label={UI_TEXT.MORE_OPTIONS}
        aria-expanded={open}
      >
        <MoreVertIcon className="h-5 w-5" />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-36 overflow-hidden rounded-xl border border-outline-variant/60 bg-card py-1 shadow-elevated">
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-on-surface hover:bg-surface-low"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              onEdit();
            }}
          >
            <EditIcon className="h-4 w-4" />
            {UI_TEXT.EDIT}
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-expense hover:bg-red-50"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              onDelete();
            }}
          >
            <DeleteIcon className="h-4 w-4" />
            {UI_TEXT.DELETE}
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Add / Edit modal
// ---------------------------------------------------------------------------

interface DebtModalProps {
  open: boolean;
  onClose: () => void;
  debt?: Debt | null;
}

function DebtModal({ open, onClose, debt }: DebtModalProps) {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((s) => s.auth.user?.uid);

  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<DebtKind>("loan");
  const [principal, setPrincipal] = useState("");
  const [balance, setBalance] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [minimumPayment, setMinimumPayment] = useState("");
  const [dueDay, setDueDay] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useResetOnOpen(open, debt?.id, () => {
    setTitle(debt?.title ?? "");
    setKind(debt?.kind ?? "loan");
    setPrincipal(debt ? String(debt.principal) : "");
    setBalance(debt ? String(debt.balance) : "");
    setInterestRate(debt ? String(debt.interestRate) : "");
    setMinimumPayment(debt ? String(debt.minimumPayment) : "");
    setDueDay(debt?.dueDay != null ? String(debt.dueDay) : "");
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    if (!title.trim()) {
      showError(UI_TEXT.PLEASE_FILL_ALL_FIELDS);
      return;
    }
    const bal = Number(balance);
    const prin = Number(principal) || bal;
    const rate = Number(interestRate);
    const minPay = Number(minimumPayment);
    if (bal < 0 || rate < 0 || minPay < 0) {
      showError(UI_TEXT.AMOUNT_MUST_BE_GREATER_THAN_ZERO);
      return;
    }

    setSubmitting(true);
    try {
      if (debt) {
        await dispatch(
          updateDebt({
            id: debt.id,
            userId,
            patch: {
              title: title.trim(),
              kind,
              principal: prin,
              balance: bal,
              interestRate: rate,
              minimumPayment: minPay,
              dueDay: dueDay ? Number(dueDay) : undefined,
            },
          }),
        ).unwrap();
        showSuccess(UI_TEXT.SUCCESS_DEBT_UPDATED);
      } else {
        const newDebt: Debt = {
          id: uuidv4(),
          userId,
          title: title.trim(),
          kind,
          principal: prin,
          balance: bal,
          interestRate: rate,
          minimumPayment: minPay,
          dueDay: dueDay ? Number(dueDay) : undefined,
          createdAt: new Date().toISOString(),
        };
        await dispatch(addDebt(newDebt)).unwrap();
        showSuccess(UI_TEXT.SUCCESS_DEBT_ADDED);
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={debt ? UI_TEXT.EDIT_DEBT : UI_TEXT.ADD_DEBT}
      footer={
        <DialogConfirmPair
          onCancel={onClose}
          onConfirm={() => undefined}
          cancelDisabled={submitting}
          confirmLabel={UI_TEXT.SAVE}
          confirmType="submit"
          confirmForm="debt-form"
          confirmLoading={submitting}
        />
      }
    >
      <form id="debt-form" onSubmit={handleSubmit} className="space-y-4">
        <Field label={UI_TEXT.DEBT_TITLE} required>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Home Loan"
          />
        </Field>

        <Field label={UI_TEXT.DEBT_KIND} required>
          <Select value={kind} onChange={(e) => setKind(e.target.value as DebtKind)}>
            <option value="loan">Loan</option>
            <option value="credit_card">Credit Card</option>
            <option value="other">Other</option>
          </Select>
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={UI_TEXT.DEBT_PRINCIPAL}>
            <Input
              type="number"
              inputMode="decimal"
              step={NUMBER_FORMAT.STEP_VALUE}
              min={0}
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
              placeholder="0.00"
            />
          </Field>
          <Field label={UI_TEXT.DEBT_BALANCE} required>
            <Input
              type="number"
              inputMode="decimal"
              step={NUMBER_FORMAT.STEP_VALUE}
              min={0}
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              placeholder="0.00"
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={UI_TEXT.DEBT_INTEREST_RATE} required>
            <Input
              type="number"
              inputMode="decimal"
              step="0.01"
              min={0}
              max={100}
              value={interestRate}
              onChange={(e) => setInterestRate(e.target.value)}
              placeholder="e.g., 12.5"
            />
          </Field>
          <Field label={UI_TEXT.DEBT_MINIMUM_PAYMENT} required>
            <Input
              type="number"
              inputMode="decimal"
              step={NUMBER_FORMAT.STEP_VALUE}
              min={0}
              value={minimumPayment}
              onChange={(e) => setMinimumPayment(e.target.value)}
              placeholder="0.00"
            />
          </Field>
        </div>

        <Field label={UI_TEXT.DEBT_DUE_DAY}>
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={31}
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value)}
            placeholder="e.g., 15"
          />
        </Field>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Strategy toggle
// ---------------------------------------------------------------------------

function StrategyToggle({
  value,
  onChange,
}: {
  value: DebtStrategy;
  onChange: (s: DebtStrategy) => void;
}) {
  return (
    <SurfaceCard dense>
      <Text variant="label" className="mb-3 block">
        {UI_TEXT.PAYOFF_STRATEGY}
      </Text>
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-low p-1">
        {(
          [
            ["snowball", UI_TEXT.STRATEGY_SNOWBALL, UI_TEXT.STRATEGY_SNOWBALL_HINT],
            ["avalanche", UI_TEXT.STRATEGY_AVALANCHE, UI_TEXT.STRATEGY_AVALANCHE_HINT],
          ] as const
        ).map(([s, label, hint]) => (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className={cn(
              "rounded-lg px-3 py-2.5 text-left transition-colors",
              value === s
                ? "bg-card shadow-card"
                : "hover:bg-card/50",
            )}
          >
            <p
              className={cn(
                "text-sm font-semibold",
                value === s ? "text-primary-main" : "text-on-surface-variant",
              )}
            >
              {label}
            </p>
            <p className="mt-0.5 text-xs text-on-surface-variant">{hint}</p>
          </button>
        ))}
      </div>
    </SurfaceCard>
  );
}

// ---------------------------------------------------------------------------
// Payoff calculator
// ---------------------------------------------------------------------------

function PayoffCalculator({
  debts,
  strategy,
}: {
  debts: Debt[];
  strategy: DebtStrategy;
}) {
  const { formatCurrency } = useCurrencyFormatter();
  const [extra, setExtra] = useState("0");

  const extraNum = Math.max(0, Number(extra) || 0);
  const months = estimateMonthsToPayoff(debts, strategy, extraNum);
  const comparison = comparePayoffStrategies(debts, extraNum);
  const dateStr = formatDebtFreeDate(months, UI_TEXT.DEBT_INFINITY_HINT);
  const totalBalance = debts.reduce((s, d) => s + d.balance, 0);
  const ordered = sortDebts(debts, strategy);
  const finite = Number.isFinite(months);

  return (
    <Stack spacing={DS_SPACING.SECTION}>
      <SurfaceCard className="!border-primary-soft/40" enter>
        <Stack spacing={DS_SPACING.SECTION} fullWidth>
          <Stack direction="row" spacing={DS_SPACING.INLINE} alignItems="center">
            <TrendingDownIcon className="h-5 w-5 text-primary-main" />
            <Text variant="body" className="!font-semibold">
              {UI_TEXT.PAYOFF_CALCULATOR}
            </Text>
          </Stack>

          <DsGrid>
            <DsGridItem size={{ xs: 6 }}>
              <Box className="rounded-xl bg-surface-low p-3">
                <Text variant="label">{UI_TEXT.TOTAL_DEBT}</Text>
                <Text variant="body" color="expense" className="!text-lg !font-bold tabular-nums">
                  {CURRENCY_SYMBOL}
                  {formatCurrency(totalBalance)}
                </Text>
              </Box>
            </DsGridItem>
            <DsGridItem size={{ xs: 6 }}>
              <Box className="rounded-xl bg-surface-low p-3">
                <Text variant="label">{UI_TEXT.MONTHS_TO_PAYOFF}</Text>
                <Text variant="body" className="!text-lg !font-bold tabular-nums">
                  {finite ? months : "—"}
                </Text>
              </Box>
            </DsGridItem>
          </DsGrid>

          <Field label={UI_TEXT.EXTRA_MONTHLY_PAYMENT}>
            <Input
              type="number"
              inputMode="decimal"
              step={NUMBER_FORMAT.STEP_VALUE}
              min={0}
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              placeholder="0.00"
            />
          </Field>

          <Box
            className={cn(
              "rounded-xl px-card-pad py-3",
              finite ? "bg-primary-soft/40" : "bg-amber-50 dark:bg-amber-500/10",
            )}
          >
            <Text variant="caption">{UI_TEXT.ESTIMATED_DEBT_FREE}</Text>
            <Text
              variant="body"
              className={cn(
                "!font-bold",
                finite ? "!text-income" : "!text-amber-900 dark:!text-amber-100",
              )}
            >
              {finite ? dateStr : UI_TEXT.DEBT_INFINITY_HINT}
            </Text>
          </Box>
        </Stack>
      </SurfaceCard>

      <SurfaceCard dense enter enterDelay={1}>
        <Stack spacing={DS_SPACING.SECTION} fullWidth>
          <Stack spacing={DS_SPACING.TIGHT}>
            <Text variant="body" className="!font-semibold">
              {UI_TEXT.STRATEGY_COMPARE_TITLE}
            </Text>
            <Text variant="caption">{UI_TEXT.STRATEGY_COMPARE_SUBTITLE}</Text>
          </Stack>
          <DsGrid>
            {(
              [
                {
                  key: "snowball" as const,
                  label: UI_TEXT.STRATEGY_SNOWBALL,
                  months: comparison.snowballMonths,
                },
                {
                  key: "avalanche" as const,
                  label: UI_TEXT.STRATEGY_AVALANCHE,
                  months: comparison.avalancheMonths,
                },
              ] as const
            ).map((col) => {
              const colFinite = Number.isFinite(col.months);
              const active = strategy === col.key;
              return (
                <DsGridItem key={col.key} size={{ xs: 6 }}>
                  <Box
                    className={cn(
                      "rounded-xl border p-3",
                      active
                        ? "border-primary-main/40 bg-primary-soft/30"
                        : "border-outline-variant/60 bg-surface-low/60",
                    )}
                  >
                    <Text variant="caption" className="!font-semibold uppercase tracking-wide">
                      {col.label}
                    </Text>
                    <Text variant="title" className="!text-lg tabular-nums">
                      {colFinite ? `${col.months} mo` : "—"}
                    </Text>
                    <Text variant="caption">
                      {colFinite ? formatDebtFreeDate(col.months) : UI_TEXT.DEBT_INFINITY_HINT}
                    </Text>
                  </Box>
                </DsGridItem>
              );
            })}
          </DsGrid>
        </Stack>
      </SurfaceCard>

      <SurfaceCard dense enter enterDelay={2}>
        <Stack spacing={DS_SPACING.SECTION} fullWidth>
        <Text variant="body" className="!font-semibold">
          {UI_TEXT.PAYOFF_ORDER}
        </Text>
        <Box component="ol" className="m-0 list-none space-y-2 p-0">
          {ordered.map((d, idx) => (
            <li
              key={d.id}
              className="flex items-center gap-3 rounded-xl bg-surface-low/70 px-3 py-2.5"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary-main">
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-brand-deep">{d.title}</p>
                <p className="text-xs text-on-surface-variant">
                  {CURRENCY_SYMBOL}
                  {formatCurrency(d.balance)} · {d.interestRate}%
                </p>
              </div>
            </li>
          ))}
        </Box>
        </Stack>
      </SurfaceCard>
    </Stack>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export function DebtScreen() {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((s) => s.auth.user?.uid);
  const { items: debts, strategy, status } = useAppSelector((s) => s.debt);
  const { formatCurrency } = useCurrencyFormatter();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Debt | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Debt | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (userId && status === "idle") {
      void dispatch(fetchDebts(userId));
    }
  }, [dispatch, userId, status]);

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (d: Debt) => {
    setEditing(d);
    setModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await dispatch(deleteDebt(pendingDelete.id)).unwrap();
      showSuccess(UI_TEXT.SUCCESS_DEBT_DELETED);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleStrategyChange = (s: DebtStrategy) => {
    dispatch(setDebtStrategy(s));
  };

  const sorted = sortDebts(debts, strategy);

  const totalBalance = debts.reduce((s, d) => s + d.balance, 0);

  const headerActions = (
    <PageSectionPrimaryAddActions label={UI_TEXT.ADD_DEBT} onClick={openAdd} />
  );

  return (
    <PageShell>
      <Section
        title={UI_TEXT.DEBT_TRACKER}
        titleComponent="h1"
        titleClassName="md:hidden"
        eyebrow={UI_TEXT.DEBT_TRACKER_SUBTITLE}
        actions={headerActions}
        pageToolbarHeader
        enter
      />

      {debts.length > 0 ? (
        <Section
          eyebrow={UI_TEXT.TOTAL_DEBT}
          title={`${CURRENCY_SYMBOL}${formatCurrency(totalBalance)}`}
          enter
          enterDelay={1}
        >
          <Stack spacing={DS_SPACING.SECTION}>
            <StrategyToggle value={strategy} onChange={handleStrategyChange} />
            <PayoffCalculator debts={debts} strategy={strategy} />
          </Stack>
        </Section>
      ) : null}

      <Section enter enterDelay={2}>
        {status === "loading" && debts.length === 0 ? (
          <Stack spacing={DS_SPACING.SECTION}>
            <SkeletonBlock minHeightClassName="min-h-[140px]" label={UI_TEXT.LOADING} />
            <SkeletonBlock minHeightClassName="min-h-[140px]" label={UI_TEXT.LOADING} />
          </Stack>
        ) : debts.length === 0 ? (
          <EmptyState
            icon={<AccountBalanceIcon className="h-6 w-6" />}
            title={UI_TEXT.NO_DEBTS}
            action={
              <ShellPrimaryCtaButton label={UI_TEXT.ADD_DEBT} onClick={openAdd} />
            }
          />
        ) : (
          <Stack spacing={DS_SPACING.SECTION}>
            <DsGrid>
              {sorted.map((debt) => {
                const progressPct =
                  debt.principal > 0
                    ? Math.max(0, Math.min(100, ((debt.principal - debt.balance) / debt.principal) * 100))
                    : 0;

                return (
                  <DsGridItem key={debt.id} size={{ xs: 12, md: 6 }}>
                    <SurfaceCard dense interactive enter>
                      <Stack spacing={2}>
                        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                          <Stack direction="row" spacing={1.5} className="min-w-0">
                            <Box className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary-main">
                              {kindIcon(debt.kind)}
                            </Box>
                            <Box className="min-w-0">
                              <Text variant="body" className="!font-semibold truncate">
                                {debt.title}
                              </Text>
                              <Chip as="span" tone="neutral" size="sm">
                                {kindLabel(debt.kind)}
                              </Chip>
                            </Box>
                          </Stack>
                          <DebtCardMenu onEdit={() => openEdit(debt)} onDelete={() => setPendingDelete(debt)} />
                        </Stack>

                        <DsGrid>
                          <DsGridItem size={{ xs: 4 }}>
                            <Text variant="caption" className="uppercase tracking-wide">
                              {UI_TEXT.DEBT_BALANCE}
                            </Text>
                            <Text variant="body" className="!font-bold !text-expense tabular-nums">
                              {CURRENCY_SYMBOL}
                              {formatCurrency(debt.balance)}
                            </Text>
                          </DsGridItem>
                          <DsGridItem size={{ xs: 4 }}>
                            <Text variant="caption" className="uppercase tracking-wide">
                              {UI_TEXT.DEBT_INTEREST_RATE}
                            </Text>
                            <Text variant="body" className="!font-semibold tabular-nums">
                              {debt.interestRate}%
                            </Text>
                          </DsGridItem>
                          <DsGridItem size={{ xs: 4 }}>
                            <Text variant="caption" className="uppercase tracking-wide">
                              {UI_TEXT.DEBT_MINIMUM_PAYMENT}
                            </Text>
                            <Text variant="body" className="!font-semibold tabular-nums">
                              {CURRENCY_SYMBOL}
                              {formatCurrency(debt.minimumPayment)}
                            </Text>
                          </DsGridItem>
                        </DsGrid>

                        {debt.principal > 0 ? (
                          <Box>
                            <Stack direction="row" justifyContent="space-between">
                              <Text variant="caption">Paid off</Text>
                              <Text variant="caption">{Math.round(progressPct)}%</Text>
                            </Stack>
                            <Box className="mt-1 h-2 overflow-hidden rounded-full bg-surface-low">
                              <Box
                                className="h-full rounded-full bg-income transition-all"
                                style={{ width: `${progressPct}%` }}
                              />
                            </Box>
                          </Box>
                        ) : null}

                        {debt.dueDay != null ? (
                          <Text variant="caption">
                            {UI_TEXT.DUE} {debt.dueDay} of every month
                          </Text>
                        ) : null}
                      </Stack>
                    </SurfaceCard>
                  </DsGridItem>
                );
              })}
            </DsGrid>

            <button
              type="button"
              onClick={openAdd}
              className="w-full rounded-lg border-2 border-dashed border-primary-soft bg-surface/60 py-4 text-center transition-colors hover:border-primary-main/40 hover:bg-primary-soft/30"
            >
              <Stack spacing={1} alignItems="center">
                <AddIcon className="h-5 w-5 text-primary-main" />
                <Text variant="body" className="!font-semibold !text-primary-main">
                  {UI_TEXT.ADD_DEBT}
                </Text>
              </Stack>
            </button>
          </Stack>
        )}
      </Section>

      <DebtModal open={modalOpen} onClose={() => setModalOpen(false)} debt={editing} />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={UI_TEXT.DELETE_DEBT_TITLE}
        message={UI_TEXT.CONFIRM_DELETE_DEBT}
        confirmLabel={UI_TEXT.DELETE}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </PageShell>
  );
}
