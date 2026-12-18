"use client";

import { useEffect, useRef } from "react";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { APP_LOGO_ALT, APP_LOGO_SRC, APP_NAME, DESIGN_SYSTEM_UI, RESPONSIVE, SHELL_LAYOUT } from "@constants";

import { CloseIcon } from "@components/icons";

import { useAdminAccess } from "@hooks/useAdminAccess";
import { useFocusTrap } from "@hooks/useFocusTrap";
import { cn } from "@utils/cn";

import { ADMIN_NAV_ITEM, PRIMARY_NAV_ITEMS, SECONDARY_NAV_ITEMS } from "./navigation";

export interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Full-screen mobile nav drawer (hamburger) for secondary destinations.
 * Primary tabs stay on BottomNav; this complements the rail on phone-sized viewports.
 */
export function MobileNavDrawer({ open, onClose }: MobileNavDrawerProps) {
  const asideRef = useRef<HTMLElement>(null);
  useFocusTrap(asideRef, open);

  const pathname = usePathname();
  const { isAdmin } = useAdminAccess();
  const secondaryItems = isAdmin ? [...SECONDARY_NAV_ITEMS, ADMIN_NAV_ITEM] : SECONDARY_NAV_ITEMS;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  const renderLink = (item: (typeof PRIMARY_NAV_ITEMS)[number]) => {
    const Icon = item.icon;
    const isActive = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href));
    return (
      <Link
        key={item.id}
        href={item.href}
        onClick={onClose}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
          isActive
            ? "bg-primary-soft text-primary-main"
            : "text-brand-deep hover:bg-surface-low",
        )}
      >
        <Icon className="h-5 w-5 shrink-0" aria-hidden />
        <span>{item.label}</span>
      </Link>
    );
  };

  return (
    <div
      className={cn("fixed inset-0 z-1100", SHELL_LAYOUT.MOBILE_FLEX_CHROME_ONLY_CLASS)}
      role="dialog"
      aria-modal="true"
      aria-label={DESIGN_SYSTEM_UI.MORE_NAV}
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/40 backdrop-blur-sm dark:bg-black/65"
        aria-label={DESIGN_SYSTEM_UI.CLOSE_NAV_MENU}
        onClick={onClose}
      />
      <aside
        ref={asideRef}
        className={cn(
          "absolute inset-y-0 left-0 flex w-[min(100%,20rem)] flex-col border-r border-outline-variant/60 bg-card shadow-elevated",
          RESPONSIVE.SAFE_AREA_TOP_CLASS,
          RESPONSIVE.SAFE_AREA_BOTTOM_CLASS,
          RESPONSIVE.SAFE_AREA_X_CLASS,
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-outline-variant/60 px-4 py-3">
          <Link href="/" onClick={onClose} className="flex min-h-11 items-center gap-2">
            <Image
              src={APP_LOGO_SRC}
              alt={APP_LOGO_ALT}
              width={RESPONSIVE.TOUCH_TARGET_MIN_PX}
              height={RESPONSIVE.TOUCH_TARGET_MIN_PX}
              className="h-11 w-11 rounded-2xl object-contain"
            />
            <span className="text-base font-bold text-brand-deep">{APP_NAME}</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className={cn(
              "inline-flex items-center justify-center rounded-full bg-surface-low text-brand-deep",
              RESPONSIVE.TOUCH_TARGET_CLASS,
            )}
            aria-label={DESIGN_SYSTEM_UI.CLOSE_NAV_MENU}
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
            {DESIGN_SYSTEM_UI.MORE_NAV}
          </p>
          {PRIMARY_NAV_ITEMS.map(renderLink)}
          <div className="my-3 h-px bg-outline-variant/60" />
          {secondaryItems.map(renderLink)}
        </nav>
      </aside>
    </div>
  );
}
