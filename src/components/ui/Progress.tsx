"use client";

import Box from "@mui/material/Box";
import CircularProgress, { type CircularProgressProps } from "@mui/material/CircularProgress";
import LinearProgress, { type LinearProgressProps } from "@mui/material/LinearProgress";

import { cn } from "@utils/cn";

export type LinearLoadProgressProps = LinearProgressProps & {
  label?: string;
  className?: string;
};

/** MUI indeterminate/determinate loader — prefer `ProgressBar` for 0–100 budget bars. */
export function LinearLoadProgress({ label, className, ...props }: LinearLoadProgressProps) {
  return (
    <Box className={cn("min-w-0", className)}>
      {label ? (
        <span className="mb-1 block text-xs font-medium text-on-surface-variant">{label}</span>
      ) : null}
      <LinearProgress
        {...props}
        className="!h-2 !rounded-full !bg-surface-container"
        sx={{
          "& .MuiLinearProgress-bar": {
            borderRadius: 9999,
            backgroundImage: "linear-gradient(90deg, var(--color-primary), var(--color-primary-container))",
          },
        }}
      />
    </Box>
  );
}

export type SpinnerRingProps = CircularProgressProps;

export function SpinnerRing({ size = 28, ...props }: SpinnerRingProps) {
  return (
    <CircularProgress
      size={size}
      thickness={4}
      {...props}
      className={cn("!text-primary-main", props.className)}
    />
  );
}