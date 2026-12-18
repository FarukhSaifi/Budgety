"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { APP_LOGO_ALT, APP_LOGO_SRC, APP_NAME, DESIGN_SYSTEM_UI, ICON_SYSTEM, SHELL_LAYOUT } from "@constants";

import { useAdminAccess } from "@hooks/useAdminAccess";
import { cn } from "@utils/cn";


import { ADMIN_NAV_ITEM, PRIMARY_NAV_ITEMS, SECONDARY_NAV_ITEMS } from "./navigation";

export function Sidebar() {
  const pathname = usePathname();
  const { isAdmin } = useAdminAccess();
  const secondaryItems = isAdmin
    ? [...SECONDARY_NAV_ITEMS, ADMIN_NAV_ITEM]
    : SECONDARY_NAV_ITEMS;

  return (
    <aside
      className={cn(
        "glass-nav fixed left-0 top-0 z-1000 h-screen flex-col items-center border-r border-outline-variant/60 py-4",
        SHELL_LAYOUT.DESKTOP_FLEX_CHROME_ONLY_CLASS,
        SHELL_LAYOUT.SIDEBAR_WIDTH_CLASS,
      )}
    >
      <Link
        href="/"
        className="mb-6 flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl shadow-glow"
      >
        <Image
          src={APP_LOGO_SRC}
          alt={APP_LOGO_ALT}
          width={44}
          height={44}
          className="h-11 w-11 object-contain"
          priority
        />
      </Link>
      <p className="sr-only">{APP_NAME}</p>
      <nav aria-label={DESIGN_SYSTEM_UI.PRIMARY_NAVIGATION} className="flex flex-1 flex-col items-center gap-1 overflow-y-auto">
        {PRIMARY_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href));
          return (
            <Link
              key={item.id}
              href={item.href}
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group flex h-14 w-16 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-medium",
                ICON_SYSTEM.NAV_ITEM_CLASS,
                isActive
                  ? "bg-primary-soft text-primary-main"
                  : "text-on-surface-variant hover:bg-surface-low hover:text-brand-deep",
              )}
            >
              <Icon className={cn(ICON_SYSTEM.SIZE_CLASS.sm, ICON_SYSTEM.TRANSITION_CLASS)} />
              <span className="line-clamp-2 max-w-full px-0.5 text-center leading-tight">{item.label}</span>
            </Link>
          );
        })}
        <div className="my-2 h-px w-10 bg-outline-variant/60" />
        {secondaryItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname?.startsWith(item.href);
          return (
            <Link
              key={item.id}
              href={item.href}
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group flex h-14 w-16 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-medium",
                ICON_SYSTEM.NAV_ITEM_CLASS,
                isActive
                  ? "bg-primary-soft text-primary-main"
                  : "text-on-surface-variant hover:bg-surface-low hover:text-brand-deep",
              )}
            >
              <Icon className={cn(ICON_SYSTEM.SIZE_CLASS.sm, ICON_SYSTEM.TRANSITION_CLASS)} />
              <span className="line-clamp-2 max-w-full px-0.5 text-center leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
