"use client";

import type { ReactNode } from "react";

import { DIALOG_ACTIONS, UI_TEXT } from "@constants";

import { Button, type ButtonProps, type ButtonVariant } from "@components/common/Button";

import { cn } from "@utils/cn";

export type DialogActionsLayout = "end" | "split";

export interface DialogActionsProps {
  children: ReactNode;
  className?: string;
  layout?: DialogActionsLayout;
}

/** Standard modal footer action row — stacks full-width on large phones, inline from `sm`. */
export function DialogActions({ children, className, layout = "end" }: DialogActionsProps) {
  return (
    <div
      className={cn(layout === "split" ? DIALOG_ACTIONS.SPLIT_CLASS : DIALOG_ACTIONS.END_CLASS, className)}
    >
      {children}
    </div>
  );
}

export type DialogCancelButtonProps = Omit<ButtonProps, "variant" | "size">;

export function DialogCancelButton({ className, ...props }: DialogCancelButtonProps) {
  return (
    <Button
      variant="outline"
      size="md"
      className={cn(DIALOG_ACTIONS.BUTTON_TOUCH_CLASS, DIALOG_ACTIONS.CANCEL_WIDTH_CLASS, className)}
      {...props}
    />
  );
}

export type DialogPrimaryButtonProps = Omit<ButtonProps, "size"> & {
  variant?: Extract<ButtonVariant, "primary" | "danger">;
};

export function DialogPrimaryButton({
  variant = "primary",
  className,
  ...props
}: DialogPrimaryButtonProps) {
  return (
    <Button
      variant={variant}
      size="md"
      className={cn(DIALOG_ACTIONS.BUTTON_TOUCH_CLASS, DIALOG_ACTIONS.PRIMARY_WIDTH_CLASS, className)}
      {...props}
    />
  );
}

export interface DialogConfirmPairProps {
  cancelLabel?: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
  cancelDisabled?: boolean;
  confirmDisabled?: boolean;
  confirmLoading?: boolean;
  confirmVariant?: Extract<ButtonVariant, "primary" | "danger">;
  confirmType?: "button" | "submit";
  confirmForm?: string;
  confirmLeftIcon?: ReactNode;
  className?: string;
}

/** Cancel (outlined) + confirm (primary or danger) for confirm / form dialogs. */
export function DialogConfirmPair({
  cancelLabel = UI_TEXT.CANCEL,
  confirmLabel = UI_TEXT.CONFIRM,
  onCancel,
  onConfirm,
  cancelDisabled,
  confirmDisabled,
  confirmLoading,
  confirmVariant = "primary",
  confirmType = "button",
  confirmForm,
  confirmLeftIcon,
  className,
}: DialogConfirmPairProps) {
  return (
    <DialogActions className={className}>
      <DialogCancelButton onClick={onCancel} disabled={cancelDisabled || confirmLoading}>
        {cancelLabel}
      </DialogCancelButton>
      <DialogPrimaryButton
        type={confirmType}
        form={confirmForm}
        onClick={confirmType === "button" ? onConfirm : undefined}
        loading={confirmLoading}
        disabled={confirmDisabled}
        variant={confirmVariant}
        leftIcon={confirmLeftIcon}
      >
        {confirmLabel}
      </DialogPrimaryButton>
    </DialogActions>
  );
}