"use client";

import MuiAvatar, { type AvatarProps as MuiAvatarProps } from "@mui/material/Avatar";

import { cn } from "@utils/cn";

export type AvatarProps = MuiAvatarProps & {
  size?: "sm" | "md" | "lg";
};

const SIZE_CLASS: Record<NonNullable<AvatarProps["size"]>, string> = {
  sm: "h-9 w-9 text-sm",
  md: "h-11 w-11 text-base",
  lg: "h-14 w-14 text-lg",
};

export function Avatar({ size = "md", className, ...props }: AvatarProps) {
  return (
    <MuiAvatar
      {...props}
      className={cn(
        "!bg-primary-soft !font-semibold !text-primary-main",
        SIZE_CLASS[size],
        className,
      )}
    />
  );
}