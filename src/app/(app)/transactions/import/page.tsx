"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

import { DESIGN_SYSTEM_UI } from "@constants";

import { APP_ROUTES } from "@constants/routes";

import { Spinner } from "@common";

const BankStatementImport = dynamic(
  () => import("@components/features/transactions/BankStatementImport"),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-on-surface-variant"
        role="status"
        aria-live="polite"
      >
        <Spinner className="h-5 w-5" />
        <span>{DESIGN_SYSTEM_UI.IMPORT_PANEL_LOADING}</span>
      </div>
    ),
  },
);

export default function TransactionsImportPage() {
  const router = useRouter();

  return <BankStatementImport onClose={() => router.push(APP_ROUTES.transactions)} />;
}
