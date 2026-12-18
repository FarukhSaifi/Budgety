"use client";

import { ToastContainer, type ToastContainerProps } from "react-toastify";

import { TIMEOUTS } from "@constants";

import { cn } from "@utils/cn";

export { showError, showInfo, showSuccess, showWarning, dismissToast } from "@utils/toast";

export type ToastHostProps = Omit<ToastContainerProps, "theme" | "className"> & {
  theme?: "light" | "dark";
  className?: string;
};

/** Offset below compact TopBar + safe area. */
const TOAST_CONTAINER_TOP =
  "!top-[max(3.75rem,calc(env(safe-area-inset-top,0px)+3.25rem))] !right-3 !left-auto !w-auto !max-w-[min(100vw-1.5rem,380px)] !p-0 md:!right-5";

const TOAST_ITEM =
  "!flex !min-h-0 !w-full !max-w-none !items-center !gap-2 !rounded-lg !border-0 !bg-transparent !p-0 !shadow-none !mb-2";

/**
 * Toast host — MUI Alert bodies via `BudgetyToastContent` in `@utils/toast`.
 */
export function ToastHost({ theme = "light", className, ...props }: ToastHostProps) {
  return (
    <ToastContainer
      position="top-right"
      autoClose={TIMEOUTS.TOAST_SUCCESS}
      hideProgressBar
      newestOnTop
      closeOnClick
      pauseOnFocusLoss
      draggable={false}
      pauseOnHover
      theme={theme}
      icon={false}
      toastClassName={() => TOAST_ITEM}
      className={cn(TOAST_CONTAINER_TOP, className)}
      {...props}
    />
  );
}