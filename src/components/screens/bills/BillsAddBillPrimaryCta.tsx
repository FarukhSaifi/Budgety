"use client";

import { DESIGN_SYSTEM_UI, UI_TEXT } from "@constants";

import { ShellPrimaryCtaButton } from "@components/shell/ShellPrimaryCtaButton";

export interface BillsAddBillPrimaryCtaProps {
  onClick: () => void;
  fullWidth?: boolean;
}

/** Add-bill primary CTA with responsive label (narrow desktop vs wide). */
export function BillsAddBillPrimaryCta({ onClick, fullWidth }: BillsAddBillPrimaryCtaProps) {
  return (
    <ShellPrimaryCtaButton
      label={UI_TEXT.ADD_BILL_REMINDER_TITLE}
      onClick={onClick}
      fullWidth={fullWidth}
    >
      <span className="xl:hidden">{DESIGN_SYSTEM_UI.GETTING_STARTED_ADD_BILL}</span>
      <span className="hidden xl:inline">{UI_TEXT.ADD_BILL_REMINDER_TITLE}</span>
    </ShellPrimaryCtaButton>
  );
}