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

import { BREAKPOINTS, DESIGN_SYSTEM_UI, ICON_SYSTEM, SHELL_LAYOUT } from "@constants";

import { IconButton, MobileOnly } from "@ui";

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
    <MobileOnly>
      <IconButton
        onClick={openNav}
        aria-label={DESIGN_SYSTEM_UI.OPEN_NAV_MENU}
        aria-haspopup="dialog"
        className={cn(SHELL_LAYOUT.MOBILE_MENU_BTN_SURFACE_CLASS, className)}
      >
        <MenuIcon className={ICON_SYSTEM.SIZE_CLASS.sm} aria-hidden />
      </IconButton>
    </MobileOnly>
  );
}