"use client";

import { useState } from "react";

import Image from "next/image";
import Link from "next/link";

import { APP_LOGO_ALT, APP_LOGO_SRC, APP_NAME, RESPONSIVE, UI_TEXT } from "@constants";

import { VisibilityIcon, VisibilityOffIcon } from "@components/icons";

import { useAuth } from "@context/AuthContext";
import { cn } from "@utils/cn";
import { showError, showSuccess } from "@utils/toast";
import { authNotConfiguredUserMessage } from "@utils/userFacingMessage";

import { getAuthErrorMessage } from "@/lib/auth-errors";

type AuthMode = "signin" | "signup";

interface AuthFormProps {
  mode: AuthMode;
}

type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
};

const INPUT_CLASSES =
  "w-full rounded-xl border border-outline-variant bg-card px-3 py-2.5 text-sm text-brand-deep outline-none transition placeholder:text-outline focus:border-primary-main focus:ring-2 focus:ring-primary-main/20";

const INPUT_ERROR_CLASSES = "border-expense focus:border-expense focus:ring-expense/20";

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function AuthForm({ mode }: AuthFormProps) {
  const { isConfigured, signIn, signUp, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);

  const isSignUp = mode === "signup";

  const validateFields = (): boolean => {
    const next: FieldErrors = {};
    if (isSignUp && !name.trim()) {
      next.name = UI_TEXT.AUTH_VALIDATION_NAME_REQUIRED;
    }
    if (!email.trim()) {
      next.email = UI_TEXT.AUTH_VALIDATION_EMAIL_REQUIRED;
    } else if (!isValidEmail(email)) {
      next.email = UI_TEXT.AUTH_VALIDATION_EMAIL_INVALID;
    }
    if (!password.trim()) {
      next.password = UI_TEXT.AUTH_VALIDATION_PASSWORD_REQUIRED;
    } else if (password.length < 6) {
      next.password = UI_TEXT.AUTH_VALIDATION_PASSWORD_MIN;
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateFields()) return;
    setLoading(true);
    try {
      if (isSignUp) {
        await signUp(email.trim(), password, name.trim());
        showSuccess(UI_TEXT.AUTH_SUCCESS_SIGNED_UP);
      } else {
        await signIn(email.trim(), password);
        showSuccess(UI_TEXT.AUTH_SUCCESS_SIGNED_IN);
      }
    } catch (err) {
      showError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const user = await signInWithGoogle();
      if (user) {
        showSuccess(UI_TEXT.AUTH_SUCCESS_SIGNED_IN);
      }
    } catch (err) {
      showError(getAuthErrorMessage(err));
      setLoading(false);
    }
  };

  const notConfiguredMessage = authNotConfiguredUserMessage();

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-surface-low via-surface to-primary-soft/40" />
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-primary-container/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-tertiary/10 blur-3xl" />

      <div className="relative w-full max-w-md rounded-2xl border border-outline-variant/60 bg-card/95 p-6 shadow-elevated backdrop-blur md:p-8">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl">
            <Image
              src={APP_LOGO_SRC}
              alt={APP_LOGO_ALT}
              width={48}
              height={48}
              className="h-12 w-12 object-contain"
              priority
            />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-brand-deep">{APP_NAME}</h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            {isSignUp ? UI_TEXT.AUTH_SIGN_UP_TITLE : UI_TEXT.AUTH_SIGN_IN_TITLE}
          </p>
        </div>

        {!isConfigured && (
          <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-center text-sm text-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
            {notConfiguredMessage}
          </p>
        )}

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading || !isConfigured}
          className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-outline-variant/80 bg-card px-4 py-3 text-sm font-semibold text-brand-deep shadow-sm transition hover:border-primary-main/30 hover:bg-primary-soft/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
            <path
              fill="#EA4335"
              d="M12 10.2v3.6h5.1c-.2 1.2-1.5 3.6-5.1 3.6-3.1 0-5.6-2.5-5.6-5.6S8.9 6.2 12 6.2c1.8 0 3 .7 3.7 1.4l2.5-2.4C16.8 3.8 14.6 2.8 12 2.8 6.9 2.8 2.8 6.9 2.8 12S6.9 21.2 12 21.2c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.7H12z"
            />
          </svg>
          {UI_TEXT.AUTH_CONTINUE_WITH_GOOGLE}
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-outline-variant" />
          <span className="text-xs uppercase tracking-wide text-on-surface-variant">{UI_TEXT.AUTH_OR_CONTINUE_WITH_EMAIL}</span>
          <div className="h-px flex-1 bg-outline-variant" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {isSignUp && (
            <div>
              <label htmlFor="auth-name" className="mb-1 block text-sm font-medium text-brand-deep">
                {UI_TEXT.NAME}
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder={UI_TEXT.AUTH_NAME_PLACEHOLDER}
                className={cn(INPUT_CLASSES, fieldErrors.name && INPUT_ERROR_CLASSES)}
                autoComplete="name"
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "auth-name-error" : undefined}
              />
              {fieldErrors.name ? (
                <p id="auth-name-error" className="mt-1 text-xs text-expense" role="alert">
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>
          )}
          <div>
            <label htmlFor="auth-email" className="mb-1 block text-sm font-medium text-brand-deep">
              {UI_TEXT.EMAIL}
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder={UI_TEXT.AUTH_EMAIL_PLACEHOLDER}
              className={cn(INPUT_CLASSES, fieldErrors.email && INPUT_ERROR_CLASSES)}
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "auth-email-error" : undefined}
            />
            {fieldErrors.email ? (
              <p id="auth-email-error" className="mt-1 text-xs text-expense" role="alert">
                {fieldErrors.email}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="auth-password" className="mb-1 block text-sm font-medium text-brand-deep">
              {UI_TEXT.PASSWORD}
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }}
                placeholder={UI_TEXT.AUTH_PASSWORD_HINT}
                className={cn(INPUT_CLASSES, "pr-11", fieldErrors.password && INPUT_ERROR_CLASSES)}
                autoComplete={isSignUp ? "new-password" : "current-password"}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "auth-password-error" : undefined}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className={cn(
                  RESPONSIVE.TOUCH_TARGET_CLASS,
                  "absolute right-1 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-low hover:text-brand-deep",
                )}
                aria-label={showPassword ? UI_TEXT.AUTH_HIDE_PASSWORD : UI_TEXT.AUTH_SHOW_PASSWORD}
              >
                {showPassword ? (
                  <VisibilityOffIcon className="h-5 w-5" aria-hidden />
                ) : (
                  <VisibilityIcon className="h-5 w-5" aria-hidden />
                )}
              </button>
            </div>
            {fieldErrors.password ? (
              <p id="auth-password-error" className="mt-1 text-xs text-expense" role="alert">
                {fieldErrors.password}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={loading || !isConfigured}
            className="w-full rounded-xl bg-primary-light px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-container/25 transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? UI_TEXT.LOADING : isSignUp ? UI_TEXT.SIGN_UP : UI_TEXT.SIGN_IN}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-on-surface-variant">
          {isSignUp ? UI_TEXT.AUTH_HAVE_ACCOUNT : UI_TEXT.AUTH_NO_ACCOUNT}{" "}
          <Link href={isSignUp ? "/login" : "/register"} className="font-semibold text-primary-main hover:underline">
            {isSignUp ? UI_TEXT.SIGN_IN : UI_TEXT.SIGN_UP}
          </Link>
        </p>
      </div>
    </div>
  );
}