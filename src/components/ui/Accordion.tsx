"use client";

import type { ReactNode } from "react";

import MuiAccordion from "@mui/material/Accordion";
import MuiAccordionDetails from "@mui/material/AccordionDetails";
import MuiAccordionSummary from "@mui/material/AccordionSummary";

import { ExpandMoreIcon } from "@components/icons";

import { cn } from "@utils/cn";

import { Text } from "./Text";

export interface AccordionItemProps {
  id: string;
  title: ReactNode;
  children: ReactNode;
  defaultExpanded?: boolean;
  disabled?: boolean;
  className?: string;
}

export function AccordionItem({
  title,
  children,
  defaultExpanded,
  disabled,
  className,
}: AccordionItemProps) {
  return (
    <MuiAccordion
      defaultExpanded={defaultExpanded}
      disabled={disabled}
      disableGutters
      elevation={0}
      className={cn(
        "!rounded-lg !border !border-outline-variant/40 !bg-card/90 !shadow-card before:!hidden",
        className,
      )}
    >
      <MuiAccordionSummary
        expandIcon={<ExpandMoreIcon className="h-5 w-5 text-on-surface-variant" aria-hidden />}
        className="!min-h-11 !px-3 sm:!px-4"
      >
        {typeof title === "string" ? (
          <Text variant="subtitle" component="span" className="!text-sm">
            {title}
          </Text>
        ) : (
          title
        )}
      </MuiAccordionSummary>
      <MuiAccordionDetails className="!border-t !border-outline-variant/30 !px-3 !pb-4 !pt-3 sm:!px-4">
        {children}
      </MuiAccordionDetails>
    </MuiAccordion>
  );
}