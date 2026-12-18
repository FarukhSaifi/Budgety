"use client";

import type { ReactNode } from "react";

import Link from "next/link";

import type { IconComponent } from "@components/icons/types";

import { cn } from "@utils/cn";

import { BudgetyIcon } from "./icons";
import { Text } from "./Text";


export interface NavRowProps {
  href?: string;
  label: string;
  icon?: IconComponent;
  active?: boolean;
  onClick?: () => void;
  trailing?: ReactNode;
  className?: string;
}

/** Sidebar / drawer nav row — Stitch icon + label. */
export function NavRow({ href, label, icon: Icon, active, onClick, trailing, className }: NavRowProps) {
  const inner = (
    <>
      {Icon ? <BudgetyIcon icon={Icon} size="sm" tone={active ? "primary" : "default"} /> : null}
      <Text variant="body" component="span" className={cn("min-w-0 flex-1 truncate !text-sm", active && "!font-semibold")}>
        {label}
      </Text>
      {trailing}
    </>
  );

  const classes = cn(
    "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 transition-colors",
    active ? "bg-primary-soft/70 text-primary-main" : "text-on-surface-variant hover:bg-surface-low",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={classes} aria-current={active ? "page" : undefined} onClick={onClick}>
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" className={classes} onClick={onClick} aria-current={active ? "page" : undefined}>
      {inner}
    </button>
  );
}