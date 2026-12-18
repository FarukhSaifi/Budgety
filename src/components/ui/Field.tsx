"use client";

import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

import FormHelperText from "@mui/material/FormHelperText";

import { cn } from "@utils/cn";

import { Text } from "./Text";

export interface FieldProps {
  label?: ReactNode;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function Field({ label, htmlFor, error, hint, required, children, className }: FieldProps) {
  const errorId = error ? `${htmlFor ?? "field"}-error` : undefined;
  const hintId = hint && !error ? `${htmlFor ?? "field"}-hint` : undefined;

  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      {label ? (
        <label htmlFor={htmlFor} className="block cursor-pointer">
          <Text variant="label" component="span" className="!normal-case !tracking-normal">
            {label}
            {required ? <span className="ml-0.5 text-expense">*</span> : null}
          </Text>
        </label>
      ) : null}
      {children}
      {error ? (
        <FormHelperText error id={errorId} className="!mx-0 !text-xs">
          {error}
        </FormHelperText>
      ) : hint ? (
        <Text variant="caption" id={hintId} color="muted">
          {hint}
        </Text>
      ) : null}
    </div>
  );
}

const CONTROL_CLASSES =
  "w-full rounded-lg border border-outline-variant/50 bg-card/90 px-3 py-2.5 text-sm text-brand-deep shadow-none placeholder:text-on-surface-variant transition-[border-color,box-shadow] focus:border-primary-main/50 focus:outline-none focus:ring-2 focus:ring-primary-main/20 disabled:cursor-not-allowed disabled:bg-surface-low";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, "aria-describedby": describedBy, ...rest },
  ref,
) {
  return <input ref={ref} className={cn(CONTROL_CLASSES, className)} aria-describedby={describedBy} {...rest} />;
});

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function TextArea({ className, ...rest }, ref) {
    return <textarea ref={ref} className={cn(CONTROL_CLASSES, "min-h-20 resize-y", className)} {...rest} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...rest },
  ref,
) {
  return (
    <select ref={ref} className={cn(CONTROL_CLASSES, "appearance-none pr-9", className)} {...rest}>
      {children}
    </select>
  );
});