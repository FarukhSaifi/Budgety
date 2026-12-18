"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { BREAKPOINTS, DESIGN_SYSTEM_UI, ICON_SYSTEM, RESPONSIVE, SHELL_LAYOUT } from "@constants";

import { MenuIcon } from "@components/icons";

import { cn } from "@utils/cn";

import { MobileNavDrawer } from "./MobileNavDrawer";

type ShellMobileNavContextValue = {
  open: boolean;
  openNav: () => void;
  closeNav: () => void;
};

const ShellMobileNavContext = createContext<ShellMobileNavContextValue | null>(null);

export function ShellMobileNavProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  const closeNav = useCallback(() => setOpen(false), []);
  const openNav = useCallback(() => setOpen(true), []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia(`(min-width: ${BREAKPOINTS.MD}px)`);
    const onChange = () => {
      if (mq.matches) closeNav();
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [closeNav]);

  const value = useMemo(
    () => ({
      open,
      openNav,
      closeNav,
    }),
    [closeNav, open, openNav],
  );

  return (
    <ShellMobileNavContext.Provider value={value}>
      {children}
      <MobileNavDrawer open={open} onClose={closeNav} />
    </ShellMobileNavContext.Provider>
  );
}

export function useShellMobileNav(): ShellMobileNavContextValue {
  const ctx = useContext(ShellMobileNavContext);
  if (!ctx) {
    throw new Error("useShellMobileNav must be used within ShellMobileNavProvider");
  }
  return ctx;
}

export type MobileShellMenuButtonProps = {
  className?: string;
};

/** Hamburger trigger — visible only below `md`; opens the shared MobileNavDrawer */
export function MobileShellMenuButton({ className }: MobileShellMenuButtonProps) {
  const { openNav } = useShellMobileNav();

  return (
    <button
      type="button"
      onClick={openNav}
      className={cn(
        ICON_SYSTEM.INTERACTIVE_BTN_CLASS,
        ICON_SYSTEM.PRESS_CLASS,
        RESPONSIVE.TOUCH_TARGET_CLASS,
        SHELL_LAYOUT.MOBILE_INLINE_FLEX_CHROME_ONLY_CLASS,
        SHELL_LAYOUT.MOBILE_MENU_BTN_SURFACE_CLASS,
        className,
      )}
      aria-label={DESIGN_SYSTEM_UI.OPEN_NAV_MENU}
    >
      <MenuIcon className="h-5 w-5" aria-hidden />
    </button>
  );
}