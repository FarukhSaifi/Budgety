"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";

import { v4 as uuidv4 } from "uuid";

import { CURRENCY_SYMBOL, DS_SPACING, NUMBER_FORMAT, UI_TEXT } from "@constants";

import {
  ConfirmDialog,
  DialogActions,
  DialogConfirmPair,
  DialogPrimaryButton,
  Field,
  Input,
  Modal,
  Select,
} from "@common";

import { Button, Stack, SurfaceCard, Text } from "@ui";

import { AccountBalanceIcon, AddIcon, CreditCardIcon, DeleteIcon, EditIcon } from "@components/icons";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useResetOnOpen } from "@hooks/useResetOnOpen";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { addNetWorthItem, deleteNetWorthItem, updateNetWorthItem } from "@store/slices/netWorthSlice";
import { cn } from "@utils/cn";
import { showError, showSuccess } from "@utils/toast";

import type { NetWorthItem, NetWorthKind } from "@/types";

const KIND_OPTIONS: { value: NetWorthKind; label: string }[] = [
  { value: "bank", label: UI_TEXT.NET_WORTH_KIND_BANK },
  { value: "cash", label: UI_TEXT.NET_WORTH_KIND_CASH },
  { value: "investment", label: UI_TEXT.NET_WORTH_KIND_INVESTMENT },
  { value: "property", label: UI_TEXT.NET_WORTH_KIND_PROPERTY },
  { value: "vehicle", label: UI_TEXT.NET_WORTH_KIND_VEHICLE },
  { value: "other_asset", label: UI_TEXT.NET_WORTH_KIND_OTHER },
];

interface NetWorthManageModalProps {
  open: boolean;
  onClose: () => void;
}

function AssetFormModal({ open, onClose, item }: { open: boolean; onClose: () => void; item?: NetWorthItem | null }) {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((s) => s.auth.user?.uid);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<NetWorthKind>("bank");
  const [balance, setBalance] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useResetOnOpen(open, item?.id, () => {
    setName(item?.name ?? "");
    setKind(item?.kind ?? "bank");
    setBalance(item != null ? String(item.balance) : "");
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (!name.trim()) {
      showError(UI_TEXT.PLEASE_FILL_ALL_FIELDS);
      return;
    }
    const bal = Number(balance);
    if (!Number.isFinite(bal) || bal < 0) {
      showError(UI_TEXT.AMOUNT_MUST_BE_GREATER_THAN_ZERO);
      return;
    }

    setSubmitting(true);
    try {
      if (item) {
        await dispatch(
          updateNetWorthItem({
            id: item.id,
            userId,
            patch: { name: name.trim(), kind, balance: bal },
          }),
        ).unwrap();
        showSuccess(UI_TEXT.SUCCESS_NET_WORTH_UPDATED);
      } else {
        const created: NetWorthItem = {
          id: uuidv4(),
          userId,
          name: name.trim(),
          kind,
          balance: bal,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        await dispatch(addNetWorthItem(created)).unwrap();
        showSuccess(UI_TEXT.SUCCESS_NET_WORTH_ADDED);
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
      title={item ? UI_TEXT.NET_WORTH_EDIT : UI_TEXT.NET_WORTH_ADD}
      footer={
        <DialogConfirmPair
          onCancel={onClose}
          onConfirm={() => undefined}
          cancelDisabled={submitting}
          confirmLabel={UI_TEXT.SAVE}
          confirmType="submit"
          confirmForm="net-worth-form"
          confirmLoading={submitting}
        />
      }
    >
      <form id="net-worth-form" onSubmit={handleSubmit} className="space-y-4">
        <Field label={UI_TEXT.NET_WORTH_NAME} required>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Savings account" />
        </Field>
        <Field label={UI_TEXT.NET_WORTH_KIND}>
          <Select value={kind} onChange={(e) => setKind(e.target.value as NetWorthKind)}>
            {KIND_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={UI_TEXT.NET_WORTH_BALANCE} required>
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
      </form>
    </Modal>
  );
}

export function NetWorthManageModal({ open, onClose }: NetWorthManageModalProps) {
  const dispatch = useAppDispatch();
  const items = useAppSelector((s) => s.netWorth.items);
  const { formatCurrency } = useCurrencyFormatter();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<NetWorthItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<NetWorthItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const total = useMemo(() => items.reduce((s, i) => s + (i.balance || 0), 0), [items]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await dispatch(deleteNetWorthItem(pendingDelete.id)).unwrap();
      showSuccess(UI_TEXT.SUCCESS_NET_WORTH_DELETED);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={UI_TEXT.NET_WORTH_MANAGE}
        footer={
          <DialogActions>
            <DialogPrimaryButton
              leftIcon={<AddIcon className="h-4 w-4" />}
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              {UI_TEXT.NET_WORTH_ADD}
            </DialogPrimaryButton>
          </DialogActions>
        }
      >
        <p className="mb-3 text-sm text-on-surface-variant">
          {UI_TEXT.NET_WORTH_ASSETS}: {CURRENCY_SYMBOL}
          {formatCurrency(total)}
        </p>
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-on-surface-variant">{UI_TEXT.NET_WORTH_EMPTY}</p>
        ) : (
          <ul className="max-h-80 space-y-2 overflow-y-auto">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-outline-variant/60 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-brand-deep">{item.name}</p>
                  <p className="text-xs tabular-nums text-on-surface-variant">
                    {KIND_OPTIONS.find((k) => k.value === item.kind)?.label ?? item.kind} · {CURRENCY_SYMBOL}
                    {formatCurrency(item.balance)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    className="rounded-lg p-1.5 text-on-surface-variant transition-colors duration-fast ease-standard hover:bg-surface-low"
                    aria-label={UI_TEXT.EDIT}
                    onClick={() => {
                      setEditing(item);
                      setFormOpen(true);
                    }}
                  >
                    <EditIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="rounded-lg p-1.5 text-expense transition-colors duration-fast ease-standard hover:bg-expense-soft"
                    aria-label={UI_TEXT.DELETE}
                    onClick={() => setPendingDelete(item)}
                  >
                    <DeleteIcon className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Modal>

      <AssetFormModal open={formOpen} onClose={() => setFormOpen(false)} item={editing} />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={UI_TEXT.NET_WORTH_DELETE_TITLE}
        message={UI_TEXT.NET_WORTH_CONFIRM_DELETE}
        confirmLabel={UI_TEXT.DELETE}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}

interface NetWorthWidgetProps {
  assets: number;
  debt: number;
  onManage?: () => void;
  className?: string;
}

function BreakdownTile({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  tone: "income" | "expense";
}) {
  const soft = tone === "income" ? "bg-income-soft/60" : "bg-expense-soft/60";
  const iconTone = tone === "income" ? "text-income" : "text-expense";

  return (
    <Stack
      direction="row"
      spacing={DS_SPACING.INLINE}
      alignItems="center"
      className={cn("min-w-0 flex-1 rounded-md px-3 py-2", soft)}
    >
      <span className={cn("shrink-0", iconTone)} aria-hidden>
        {icon}
      </span>
      <Stack spacing={DS_SPACING.TIGHT} className="min-w-0">
        <Text variant="caption" color="muted">
          {label}
        </Text>
        <Text variant="amount" className="truncate">
          {value}
        </Text>
      </Stack>
    </Stack>
  );
}

export function NetWorthWidget({ assets, debt, onManage, className }: NetWorthWidgetProps) {
  const { formatCurrency } = useCurrencyFormatter();
  const netWorth = assets - debt;

  return (
    <SurfaceCard interactive={false} dense className={cn("h-full", className)}>
      <Stack spacing={DS_SPACING.INLINE} fullWidth className="h-full">
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={DS_SPACING.INLINE}
          fullWidth
        >
          <Text variant="caption" color="muted" className="!font-medium normal-case !tracking-normal">
            {UI_TEXT.NET_WORTH}
          </Text>
          {onManage ? (
            <Button type="button" variant="ghost" size="sm" onClick={onManage} className="!h-8 shrink-0 !px-2 !text-xs">
              {UI_TEXT.NET_WORTH_MANAGE}
            </Button>
          ) : null}
        </Stack>

        <Text variant="numeric" color={netWorth >= 0 ? "income" : "expense"}>
          {netWorth < 0 ? UI_TEXT.EXPENSE_SYMBOL : ""}
          {CURRENCY_SYMBOL}
          {formatCurrency(Math.abs(netWorth))}
        </Text>

        <Stack direction="row" spacing={DS_SPACING.INLINE} fullWidth className="mt-auto">
          <BreakdownTile
            tone="income"
            icon={<AccountBalanceIcon className="h-4 w-4" />}
            label={UI_TEXT.NET_WORTH_ASSETS}
            value={`${CURRENCY_SYMBOL}${formatCurrency(assets)}`}
          />
          <BreakdownTile
            tone="expense"
            icon={<CreditCardIcon className="h-4 w-4" />}
            label={UI_TEXT.NET_WORTH_DEBT}
            value={`${CURRENCY_SYMBOL}${formatCurrency(debt)}`}
          />
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}