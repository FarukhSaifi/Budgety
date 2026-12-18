import type { GmailSyncResponse } from "@/types/gmail";

import type { ParsedStatementTransaction } from "@/lib/statement/types";

export interface GmailSyncPanelProps {
  onTransactionsFetched: (
    transactions: ParsedStatementTransaction[],
    meta: GmailSyncResponse["meta"],
  ) => void;
  /** Mobile import funnel — section/tab already names Gmail; omit duplicate panel title. */
  hidePanelTitle?: boolean;
  /** When `GmailIntegrationCard` renders connect/status above — omit duplicate header and OAuth hint. */
  hideConnectionHeader?: boolean;
}
