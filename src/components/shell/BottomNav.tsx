"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { DESIGN_SYSTEM_UI, ICON_SYSTEM, RESPONSIVE, SHELL_LAYOUT, UI_TEXT } from "@constants";

import { isPrimaryNavPathActive } from "@constants/routes";

import { AddIcon } from "@components/icons";

import { cn } from "@utils/cn";

import { useAddTransaction } from "./AddTransactionProvider";
import { PRIMARY_NAV_ITEMS } from "./navigation";

export interface BottomNavProps {
  onFabClick?: () => void;
}

export function BottomNav({ onFabClick }: BottomNavProps) {
  const pathname = usePathname();
  const { openAdd } = useAddTransaction();
  const handleFab = onFabClick ?? openAdd;

  const left = PRIMARY_NAV_ITEMS.slice(0, 2);
  const right = PRIMARY_NAV_ITEMS.slice(2);

  const renderItem = (item: (typeof PRIMARY_NAV_ITEMS)[number]) => {
    const Icon = item.icon;
    const isActive = isPrimaryNavPathActive(pathname, item.id);
    return (
      <Link
        key={item.id}
        href={item.href}
        aria-label={item.label}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium",
          ICON_SYSTEM.NAV_ITEM_CLASS,
          ICON_SYSTEM.TRANSITION_CLASS,
          isActive ? "text-primary-main" : "text-on-surface-variant",
        )}
      >
        <Icon className={cn("h-5 w-5", ICON_SYSTEM.TRANSITION_CLASS, isActive && "scale-105")} />
        <span className="leading-none">{item.label}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label={DESIGN_SYSTEM_UI.MOBILE_NAVIGATION}
      className={cn(
        "glass-nav fixed bottom-0 left-0 right-0 z-1000 border-t border-outline-variant/60",
        SHELL_LAYOUT.MOBILE_CHROME_ONLY_CLASS,
        RESPONSIVE.SAFE_AREA_BOTTOM_CLASS,
        RESPONSIVE.SAFE_AREA_X_CLASS,
      )}
    >
      <div className="relative flex h-[68px] items-stretch px-1">
        {left.map(renderItem)}

        <div className="relative flex w-16 shrink-0 justify-center">
          <button
            type="button"
            onClick={handleFab}
            aria-label={UI_TEXT.ADD_TRANSACTION}
            className="absolute -top-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary-light text-white shadow-elevated transition-transform active:scale-95"
          >
            <AddIcon className="h-7 w-7" />
          </button>
        </div>

        {right.map(renderItem)}
      </div>
    </nav>
  );
}
