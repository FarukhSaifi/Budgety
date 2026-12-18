"use client";

import { createElement } from "react";

import type { AlertColor } from "@mui/material/Alert";
import { toast, type Id, type ToastOptions, type TypeOptions } from "react-toastify";

import { TIMEOUTS, UI_TEXT } from "@constants";

import { BudgetyToastContent } from "@components/ui/BudgetyToastContent";

/**
 * Toast notification utility functions
 * Provides consistent toast notifications throughout the app
 */

function resolveToastMessage(message: unknown, fallback: string): string {
  if (typeof message === "string") {
    const trimmed = message.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }
  if (message == null) return fallback;
  const asString = String(message).trim();
  return asString.length > 0 ? asString : fallback;
}

function fallbackForSeverity(severity: AlertColor): string {
  switch (severity) {
    case "success":
      return UI_TEXT.TOAST_FALLBACK_SUCCESS;
    case "error":
      return UI_TEXT.TOAST_FALLBACK_ERROR;
    case "warning":
      return UI_TEXT.TOAST_FALLBACK_WARNING;
    default:
      return UI_TEXT.TOAST_FALLBACK_INFO;
  }
}

function autoCloseForSeverity(severity: AlertColor): number {
  switch (severity) {
    case "error":
      return TIMEOUTS.TOAST_ERROR;
    case "warning":
      return TIMEOUTS.TOAST_WARNING;
    case "info":
      return TIMEOUTS.TOAST_INFO;
    default:
      return TIMEOUTS.TOAST_SUCCESS;
  }
}

function toastWithAlert(message: string, severity: AlertColor, options: ToastOptions = {}) {
  const text = resolveToastMessage(message, fallbackForSeverity(severity));
  return toast(createElement(BudgetyToastContent, { message: text, severity }), {
    position: "top-right",
    autoClose: autoCloseForSeverity(severity),
    hideProgressBar: true,
    closeOnClick: true,
    pauseOnHover: true,
    icon: false,
    ...options,
  });
}

export const showSuccess = (message: string, options: ToastOptions = {}) => {
  toastWithAlert(message, "success", options);
};

export const showError = (message: string, options: ToastOptions = {}) => {
  toastWithAlert(message, "error", options);
};

export const showWarning = (message: string, options: ToastOptions = {}) => {
  toastWithAlert(message, "warning", options);
};

export const showInfo = (message: string, options: ToastOptions = {}) => {
  toastWithAlert(message, "info", options);
};

export const showLoading = (message: string = UI_TEXT.LOADING): Id => {
  return toast.loading(resolveToastMessage(message, UI_TEXT.LOADING), {
    position: "top-right",
  });
};

export const updateToast = (
  toastId: Id,
  message: string,
  type: TypeOptions = "success",
) => {
  const severity: AlertColor =
    type === "error" ? "error" : type === "warning" ? "warning" : type === "info" ? "info" : "success";
  const text = resolveToastMessage(message, fallbackForSeverity(severity));
  toast.update(toastId, {
    render: createElement(BudgetyToastContent, { message: text, severity }),
    type: "default",
    isLoading: false,
    autoClose: autoCloseForSeverity(severity),
    hideProgressBar: true,
    icon: false,
  });
};

export const dismissToast = (toastId?: Id) => {
  toast.dismiss(toastId);
};