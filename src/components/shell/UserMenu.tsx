"use client";

import { useEffect, useRef, useState } from "react";

import { RESPONSIVE, UI_TEXT } from "@constants";

import { LogoutIcon, PersonIcon } from "@components/icons";

import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { signOutUser } from "@store/slices/authSlice";
import { cn } from "@utils/cn";
import { showSuccess } from "@utils/toast";

export function UserMenu() {
  const dispatch = useAppDispatch();
  const navigateToTab = useAppNavigation();
  const user = useAppSelector((state) => state.auth.user);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const displayName = user.displayName || user.email || "User";
  const initial = displayName.charAt(0).toUpperCase();

  const handleSignOut = async () => {
    await dispatch(signOutUser());
    showSuccess(UI_TEXT.AUTH_SUCCESS_SIGNED_OUT);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn(
          "inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft text-sm font-semibold text-primary-main ring-1 ring-outline-variant/50 transition-transform duration-fast ease-standard active:scale-95",
          RESPONSIVE.TOUCH_TARGET_CLASS,
          "min-h-9 min-w-9",
        )}
        aria-label={displayName}
      >
        {user.photoURL ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.photoURL}
            alt=""
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span aria-hidden>{initial}</span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="motion-popover-in absolute right-0 z-1000 mt-2 w-56 overflow-hidden rounded-lg border border-outline-variant/60 bg-card shadow-elevated"
        >
          <div className="border-b border-outline-variant/60 px-4 py-3">
            <p className="truncate text-sm font-semibold text-brand-deep">{displayName}</p>
            {user.email && <p className="truncate text-xs text-on-surface-variant">{user.email}</p>}
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              navigateToTab("profile");
            }}
            className="flex w-full items-center gap-2 px-4 py-3 text-sm text-brand-deep transition-colors duration-fast ease-standard hover:bg-surface-low"
          >
            <PersonIcon className="h-4 w-4" />
            {UI_TEXT.PROFILE_AND_SETTINGS}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 border-t border-outline-variant/60 px-4 py-3 text-sm text-brand-deep transition-colors duration-fast ease-standard hover:bg-surface-low"
          >
            <LogoutIcon className="h-4 w-4" />
            {UI_TEXT.SIGN_OUT}
          </button>
        </div>
      )}
    </div>
  );
}
