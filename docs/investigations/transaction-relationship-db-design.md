# Transaction relationship data model (Firestore)

**Date:** 2026-12-19  
**Author:** Architecture investigation (Budgety)  
**Status:** Proposed target schema — design only (no implementation in this doc)  
**Evidence base:** `src/types/index.ts`, `src/constants/firestore.ts`, `src/lib/firestore.ts`, `firestore.rules`, `firestore.indexes.json`, Gmail/import utilities, Redux slices

> **Note:** `docs/DATABASE_SCHEMA.md` describes a legacy Neon layout. Production intent is **Firestore on Spark** per `docs/DATA_ARCHITECTURE.md`. This document extends that path.

**Adapter workspace:** `plugin-adapter-mind-adapter` was not available in this session; no prior Adapter records were retrieved.

---

## 1. Current state summary

### 1.1 Storage pattern

| Pattern | Detail |
| --- | --- |
| Database | Cloud Firestore (top-level collections) |
| Tenancy | Every document has `userId` == Firebase Auth `uid` |
| Client access | Firebase Web SDK from the browser; queries always `where("userId", "==", uid)` |
| Server-only | `gmailIntegrations/{userId}` — OAuth tokens; rules deny client read/write |
| Admin | Firebase Admin SDK in Next.js `/api/gmail/*`, `/api/admin/*` |

### 1.2 Collections inventory

| Collection (`FIRESTORE_COLLECTIONS`) | Purpose | Links to transactions today |
| --- | --- | --- |
| `transactions` | Ledger (income/expense) | — |
| `budgets` | Category limits / rollover | **Derived in UI** — sum expenses in category for period (`useBudgetCalculations`) |
| `bills` | Due dates / reminders / CRED sync | **None** — `markBillPaid` only updates bill status, no `transactionId` |
| `goals` | Savings targets | **None** — `savedAmount` updated manually in Goals UI |
| `recurringTransactions` | Recurring templates | **None** — no generated instance rows |
| `categories` | User category catalog | Referenced by **string name** on transactions |
| `rules` | IF/THEN categorization | **Ephemeral** — `applyRulesToTransactions` patches category/paymentMode; no audit link |
| `debts` | Loan / CC liability snapshots | **None** — balance edited on debt doc, not tied to ledger |
| `netWorthItems` | Manual asset balances | **None** — no account ↔ transaction model |
| `splitExpenses` | Shared expense groups | **Optional** `transactionId` on split doc (split → tx, 0..1) |
| `splitParticipants` | Names in split UI | No tx link |
| `gmailIntegrations` | Gmail OAuth + sync metadata | Indirect — sync produces staging rows, not persisted links |

### 1.3 `transactions` document (as stored)

Mapped in `mapTransactionDoc` / `toTransactionWrite` (`src/lib/firestore.ts`):

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | string | Required; rules block uid transfer on update |
| `title` | string | Merchant / description |
| `amount` | number | Positive magnitude |
| `type` | `income` \| `expense` | No `transfer` type |
| `category` | string | Name reference, not FK |
| `paymentMode` | string | Includes Bank Transfer, UPI, Card, … |
| `date` | string | `YYYY-MM-DD` (import normalizes via `toStorageDate`) |
| `isRecurring` | boolean | Flag only; no template id |
| `createdAt` | ISO string | |
| `imported` | boolean | Used for bulk delete `(userId, imported)` index |
| `taxDeductible` | boolean | |
| `isShared` | boolean | Flag only; split module uses separate `splitExpenses` |
| `cardIssuer`, `cardLast4`, `cardKind` | nullable | From Gmail/statements when imported |
| `statementPdfPassword`, `statementPdfPasswordRule` | nullable | **Sensitive** — stored on tx today for imported rows |

**Not persisted on Firestore transactions (gap):** Gmail `sourceMessageId`, `sourceAttachmentId`, import `sourceFileId`, statement period, rule id that last categorized, bill/debt/goal/recurring foreign keys, transfer counterparty tx id, refund parent id.

### 1.4 Import & Gmail (client / API, not full Firestore model)

| Mechanism | Where | Idempotency / identity |
| --- | --- | --- |
| Staging | `StagingRow` in memory / review UI | `key` = UUID per row |
| Firestore write | `stagingToTransactions` | **Stable tx `id` = staging `key`** (`setDoc`) |
| Duplicate detection | `duplicateDetection.ts` | `moneyIdentityKey`, `sourceIdentityKey` — **in-memory vs loaded tx**; keys not stored |
| Stream job | `sessionStorage` (`IMPORT_STREAM.STORAGE_PREFIX`) | `fingerprint`, `importedTxIds`, per-record status |
| Gmail locked/review queues | `localStorage` prefixes in `@constants/gmail` | Not in Firestore |
| Gmail sync API | Returns `ParsedStatementTransaction[]` | Carries `sourceMessageId` / `sourceAttachmentId` until import |
| CRED bills | `applyCredBills` | Deterministic bill `id`: `cred_{issuer}_{last4}_{period}` |
| PDF unlock | `/api/gmail/unlock-attachment` | Auth-bound `userId`; returns parsed rows with provenance |

### 1.5 Query patterns (UI today)

| Feature | Data source | Filter / aggregate |
| --- | --- | --- |
| Transaction list / calendar | Redux `transactions.items` | Period, search, category pill, `typeFilter` (transfer/card are **heuristics** on paymentMode/title — `transactionFilters.ts`) |
| Dashboard / analytics | Client aggregation over loaded tx window | `useBudgetCalculations` — not extra Firestore queries |
| Recent sync | `orderBy(date desc) limit 250` + load older | Indexes: `(userId, date)` |
| Delete all imported | `where imported == true` | Index: `(userId, imported)` |
| Budget progress | Join tx ↔ budget **in memory** by category + month |
| Bills paid | Bill doc only | |
| Split balances | Split docs + participants | Optional single `transactionId` |

### 1.6 Relationship maturity (summary)

```mermaid
flowchart LR
  subgraph ledger [Ledger]
    TX[transactions]
  end
  subgraph modules [Modules]
    B[bills]
    G[goals]
    D[debts]
    R[recurringTransactions]
    S[splitExpenses]
    BU[budgets]
    RL[rules]
  end
  B -.->|no FK| TX
  G -.->|no FK| TX
  D -.->|no FK| TX
  R -.->|no FK| TX
  S -->|optional transactionId| TX
  BU -.->|category name match| TX
  RL -.->|patch only| TX
```

---

## 2. Relationship taxonomy by module

Definitions use **directed** links unless noted. Cardinality is per user (single tenant).

| Module | What “related transactions” should mean | Suggested link type(s) | Cardinality | Notes |
| --- | --- | --- | --- | --- |
| **Transactions (core)** | Same economic event, transfer legs, refund | `transfer_pair`, `refund_of`, `reversal_of`, `duplicate_of` | 1:1 or N:1 | Transfer filter today is UI-only; first-class pairs avoid double-counting in analytics |
| **Imports / Gmail** | Rows from same file, attachment, or sync run | `import_batch_member`, provenance fields | N:1 batch | Idempotency for re-sync / resume stream |
| **Bills / reminders** | Payment that satisfies a bill occurrence | `bill_payment` | N bills : M payments (usually 1:1 per period) | CRED bills already have stable bill ids |
| **Recurring** | Instance generated from template | `recurring_instance` | 1 template : N instances | Distinct from `isRecurring` flag |
| **Splits** | Parent spend + per-participant shares (optional settlement txs) | `split_parent`, `split_share`, `split_settlement` | 1 : N | Extend beyond lone `transactionId` on split expense |
| **Debts** | Principal/interest payment reducing balance | `debt_payment` | 1 debt : N payments | Optional link to bill (CC minimum) |
| **Budgets** | Expenses counting toward category budget | **Implicit** (category + date) or `budget_allocation` | N:1 category-period | Prefer implicit + optional explicit override for exclusions |
| **Goals** | Savings contribution from income/expense | `goal_contribution` | 1 goal : N contributions | Replace manual-only `savedAmount` bumps |
| **Rules** | Rule that set category/mode | `rule_applied` (metadata) | N rules : M tx | Audit + “undo rule batch”; not a graph between txs |
| **Net worth / accounts** | Balance change from tx | `account_posting` | 1 account : N tx | Future: unify `netWorthItems` with spend accounts |
| **Analytics** | Group transfer legs, hide internal moves | Query uses link types + `analyticsExclusion` | — | Client-side today; links make it deterministic |

### 2.1 Link type catalog (normative)

| `linkType` | Endpoints | Semantics |
| --- | --- | --- |
| `transfer_pair` | tx A ↔ tx B | Equal amount, opposite sign/type or paired expense/income; shared `transferGroupId` |
| `refund_of` | refund tx → original tx | Partial/full refund |
| `reversal_of` | voiding entry → original | Immutability: original stays, reversal added |
| `duplicate_of` | tx → tx | Soft duplicate (import/Gmail); weaker tx may be `status: merged` |
| `import_batch_member` | batch → tx | Batch groups file/Gmail import |
| `bill_payment` | bill id → tx | `occurrenceKey` (e.g. `dueDate` or period) |
| `recurring_instance` | recurring template id → tx | Scheduled occurrence |
| `split_parent` | parent tx → split expense id | Parent is card swipe |
| `split_share` | split expense id → share tx | Optional synthetic share rows |
| `split_settlement` | settlement tx → split expense id | When someone pays back |
| `debt_payment` | debt id → tx | Amount applied to principal |
| `goal_contribution` | goal id → tx | Amount toward goal |
| `rule_applied` | (metadata on tx) | `ruleId`, `appliedAt` — not inter-tx |
| `account_posting` | netWorthItem id → tx | Future cash-account ledger |

---

## 3. Proposed target schema

### 3.1 Design principles

1. **Ledger immutability** — Do not hard-delete imported/synced txs that participated in money movement; use `status: voided` + `reversal_of` link or soft-delete with `deletedAt` only when never settled.
2. **Explicit graph for cross-entity semantics** — Use a dedicated link collection for anything that is not a simple scalar on the transaction.
3. **Denormalize for hot paths** — Store `idempotencyKey` and import provenance on `transactions` for dedupe without joining.
4. **Spark-safe queries** — All list queries remain `userId`-scoped; avoid unbounded collection-group scans.
5. **Auth-bound writes** — Client `userId` must match `request.auth.uid`; link validation in rules (see §5).

### 3.2 Collection: `transactions` (evolved)

Add fields (all optional for backward compatibility):

| Field | Type | Purpose |
| --- | --- | --- |
| `status` | `active` \| `voided` \| `merged` | Soft lifecycle |
| `deletedAt` | ISO \| null | Tombstone when user deletes (retain for audit if imported) |
| `idempotencyKey` | string | Stable dedupe — see §3.5 |
| `provenance` | map | Gmail/import source (see below) |
| `transferGroupId` | string \| null | Denormalized from `transfer_pair` for calendar grouping |
| `linkSummary` | map | Optional denorm: `{ billId?, goalId?, debtId?, splitExpenseId?, recurringId? }` for list chips without extra reads |
| `analyticsTags` | string[] | e.g. `internal_transfer`, `exclude_from_spending` |
| `lastRuleId` | string \| null | Last auto-rule application |
| `schemaVersion` | number | Migration marker (start at `1`) |

`provenance` shape:

```ts
{
  kind: "manual" | "file_import" | "gmail_alert" | "gmail_statement" | "gmail_cred";
  importBatchId?: string;
  sourceMessageId?: string;
  sourceAttachmentId?: string;
  sourceFileId?: string;       // e.g. gmail:msg:att
  sourceFileName?: string;
  statementPeriod?: string;
  rowFingerprint?: string;   // moneyIdentityKey at import time
}
```

**Sensitive fields:** Prefer moving `statementPdfPassword` to server-only `gmailIntegrations` submap or `importBatches` server metadata — **open decision** (today it lives on tx).

### 3.3 Collection: `transactionLinks` (new)

One document per directed edge (for symmetric types, store one doc with `bidirectional: true` or two docs — recommend **single doc with ordered `from` / `to` and `linkType`**).

| Field | Type | Required |
| --- | --- | --- |
| `userId` | string | yes |
| `id` | string | yes — deterministic optional: `hash(userId+type+from+to)` |
| `linkType` | enum | yes |
| `fromKind` | `transaction` \| `bill` \| `goal` \| `debt` \| `recurring` \| `splitExpense` \| `importBatch` \| `netWorthItem` | yes |
| `fromId` | string | yes |
| `toKind` | same enum | yes |
| `toId` | string | yes |
| `amount` | number \| null | partial allocations |
| `occurrenceKey` | string \| null | bill period / recurrence slot |
| `metadata` | map | rule id, notes, AI duplicate peer |
| `createdAt` | string | yes |
| `createdBy` | `user` \| `system_import` \| `gmail_sync` \| `rule_engine` | yes |
| `status` | `active` \| `removed` | soft unlink |

**Cardinality enforcement:** Application layer (and optional Cloud Function later). Firestore rules cannot easily verify referenced tx exists.

### 3.4 Collection: `importBatches` (new, recommended)

Persist what today lives only in `sessionStorage` for multi-device recovery and audit.

| Field | Type |
| --- | --- |
| `userId` | string |
| `id` | string (jobId) |
| `fingerprint` | string |
| `status` | `in_progress` \| `completed` \| `partial` \| `failed` |
| `files` | `ImportStreamFileEntry[]` |
| `importedTxIds` | string[] |
| `createdAt`, `updatedAt` | ISO |
| `source` | `manual_upload` \| `gmail_sync` |

Links: `import_batch_member` from batch → each tx; tx `provenance.importBatchId` denormalized.

### 3.5 Idempotency keys

Align with existing helpers (`src/utils/duplicateDetection.ts`):

| Priority | Key formula | Use |
| --- | --- | --- |
| 1 | `sourceIdentityKey(tx)` when Gmail ids present | Re-sync same email/attachment |
| 2 | `moneyIdentityKey(tx)` | Statement row / manual import row |
| 3 | Stable staging `key` | Already used as document id on import |

**Constraint:** Unique per user — `(userId, idempotencyKey)` index; writes use `setDoc` with deterministic id **or** query-before-insert in import pipeline.

### 3.6 Module documents (minor additions)

| Collection | Add fields |
| --- | --- |
| `bills` | `lastPaymentTxId?`, `occurrenceKeysPaid?: string[]` (or rely on links only) |
| `goals` | `linkedContributionTotal?` (denorm cache) |
| `debts` | `lastPaymentTxId?` |
| `splitExpenses` | `parentTransactionId?`, `shareTransactionIds?: string[]` |
| `recurringTransactions` | `nextOccurrenceDate?`, `lastGeneratedTxId?` |

Budgets: **no change required** if spending remains category-derived; optional `excludedTransactionIds` on budget doc for power users.

### 3.7 ER / document diagram

```mermaid
erDiagram
  transactions ||--o{ transactionLinks : participates
  importBatches ||--o{ transactionLinks : contains
  bills ||--o{ transactionLinks : paid_by
  goals ||--o{ transactionLinks : funded_by
  debts ||--o{ transactionLinks : reduced_by
  recurringTransactions ||--o{ transactionLinks : generates
  splitExpenses ||--o{ transactionLinks : splits
  transactions {
    string userId
    string idempotencyKey
    map provenance
    string status
  }
  transactionLinks {
    string linkType
    string fromKind
    string fromId
    string toKind
    string toId
  }
  importBatches {
    string fingerprint
    string status
  }
```

---

## 4. Example queries

All examples assume `uid` from Firebase Auth.

### 4.1 Calendar / list (unchanged)

```text
transactions
  where userId == uid
  orderBy date desc
  limit 250
```

### 4.2 Transactions in an import batch

**Option A (denorm):** `where userId == uid && provenance.importBatchId == batchId`  
**Index:** `(userId, provenance.importBatchId, date desc)` — requires dotted field index or flatten `importBatchId` top-level.

**Option B (links):**

```text
transactionLinks
  where userId == uid && linkType == "import_batch_member" && fromId == batchId
```

Then batch-get transaction docs by `toId`.

### 4.3 Bill payment history

```text
transactionLinks
  where userId == uid && linkType == "bill_payment" && fromKind == "bill" && fromId == billId
```

### 4.4 Transfer pair for a transaction

```text
transactionLinks
  where userId == uid && linkType == "transfer_pair"
  && (fromId == txId || toId == txId)   // Firestore: two queries or store transferGroupId on tx
```

**Recommended:** maintain `transferGroupId` on both txs when creating `transfer_pair` — single query `where transferGroupId == gid`.

### 4.5 Goal contributions

```text
transactionLinks
  where userId == uid && linkType == "goal_contribution" && fromKind == "goal" && fromId == goalId
```

### 4.6 Dedupe on import (write path)

```text
transactions
  where userId == uid && idempotencyKey == key
  limit 1
```

If doc exists → skip or merge per product rules (same as `hasDuplicate` today).

### 4.7 Analytics: spending excluding internal transfers

Client: load transactions for period (already in Redux) + load link set once:

```text
transactionLinks
  where userId == uid && linkType == "transfer_pair" && status == "active"
```

Mark tx ids with `analyticsTags` containing `internal_transfer` or exclude via link graph.

---

## 5. Index plan

### 5.1 Existing (keep)

| Collection | Fields |
| --- | --- |
| `transactions` | `(userId, date desc/asc)` |
| `transactions` | `(userId, category, date desc)` |
| `transactions` | `(userId, imported)` |

### 5.2 Proposed additions

| Collection | Fields | Query |
| --- | --- | --- |
| `transactions` | `(userId, idempotencyKey)` | Dedupe on import/sync |
| `transactions` | `(userId, importBatchId, date desc)` | Flatten `provenance.importBatchId` → `importBatchId` |
| `transactions` | `(userId, transferGroupId)` | Transfer detail |
| `transactionLinks` | `(userId, linkType, fromKind, fromId)` | Bill/debt/goal/split outbound |
| `transactionLinks` | `(userId, linkType, toKind, toId)` | Reverse lookup (tx → parents) |
| `transactionLinks` | `(userId, linkType, status, createdAt desc)` | Audit feeds |
| `importBatches` | `(userId, updatedAt desc)` | Recent imports |

**Cost control:** Subscribe to links incrementally per screen (e.g. only `transfer_pair` on analytics) rather than full collection listener.

---

## 6. Security (Firestore rules)

### 6.1 Existing model (retain)

- `ownsDoc()` / `createsOwnDoc()` on all user collections
- `userIdUnchanged()` on update
- `gmailIntegrations` denied to clients

### 6.2 Rules for `transactionLinks`

```javascript
match /transactionLinks/{docId} {
  allow read, delete: if ownsDoc();
  allow create: if createsOwnDoc()
    && request.resource.data.linkType is string
    && request.resource.data.fromId is string
    && request.resource.data.toId is string;
  allow update: if ownsAndKeepsUserId();
}
```

**Stronger guarantees (server-side validation recommended for v1):**

- Next.js API routes for link creation that verify both transaction ids exist and `userId` matches token uid
- Never accept `userId` from client body without matching `requireUserFromRequest`

### 6.3 Gmail / import routes (unchanged requirements)

- Firebase ID token on `/api/gmail/sync`, `/api/gmail/unlock-attachment`
- `userId` in body must equal authenticated uid
- Do not expose refresh tokens to client

### 6.4 IDOR prevention

- Link docs must not reference another user's transaction ids — validate in write API before `setDoc`
- Rules alone cannot join collections; **treat rules as necessary, validation as sufficient**

---

## 7. Phased rollout

### Phase 0 — Schema markers (no UX change)

- Add `schemaVersion`, optional `provenance`, `idempotencyKey` to writes from import/Gmail paths only
- Backfill `idempotencyKey` on new imports; old rows remain without keys
- Deploy composite index `(userId, idempotencyKey)`

**Coexistence:** `mapTransactionDoc` ignores unknown fields; old clients unaffected.

### Phase 1 — `importBatches` + batch links

- Mirror completed `ImportStreamJob` to Firestore on job complete
- Create `import_batch_member` links; set `provenance.importBatchId` on txs
- Import Review / stream resume: continue sessionStorage **and** optionally hydrate from Firestore

**Coexistence:** Gmail PDF unlock + staging unchanged; dedupe still works in UI; Firestore batch is additive audit.

### Phase 2 — `transactionLinks` for splits & bills

- Split flow: create `split_parent` when linking expense to tx
- Bill “Mark paid” optional: create expense tx + `bill_payment` link (replace status-only)

### Phase 3 — Transfers, refunds, goals, debts

- Transfer UI creates paired txs + `transfer_pair` + `transferGroupId`
- Goals/debts: contribution/payment flows write links; denorm totals on goal/debt docs

### Phase 4 — Rules audit & analytics

- `lastRuleId` + optional `rule_applied` log collection
- Analytics consumes `analyticsTags` / transfer links

### Migration / coexistence checklist

| Flow | Risk | Mitigation |
| --- | --- | --- |
| Gmail sync | Duplicate txs | Persist `idempotencyKey` = `sourceIdentityKey` on commit |
| PDF unlock | Staging provenance loss | Copy provenance into tx on import (already partially in staging) |
| Import Review stable ids | Broken resume | Keep `id` = staging `key`; batch id separate |
| Delete imported | Orphan links | Garbage-collect links where `toId` missing or cascade delete in API |
| CRED bills | Bill tx confusion | Links use `fromKind: bill` with deterministic cred ids |

---

## 8. Open decisions

| # | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| 1 | Transfer modeling | Paired txs vs single tx with `transfer` type | **Paired txs + links** — fits current income/expense model and Spark aggregates |
| 2 | Password on tx | Keep on tx vs server-only vault | **Move to server-only** over time; redact from client listeners |
| 3 | Link storage | Subcollection under tx vs top-level | **Top-level `transactionLinks`** — bidirectional queries |
| 4 | Budget allocation links | Implicit vs explicit | **Implicit by default**; explicit only for exclusions |
| 5 | Split shares | Virtual math vs separate tx rows | **Virtual in split module** until settlement (`split_settlement` tx) |
| 6 | Import job persistence | sessionStorage only vs Firestore | **Both** — session for active job, Firestore on complete |
| 7 | Hard vs soft delete | `deleteDoc` vs tombstone | **Tombstone + void link** for imported/settled; hard delete for manual mistakes only |
| 8 | Collection-group queries | Cross-user analytics | **Forbidden** — per-user only on Spark |
| 9 | Neon `DATABASE_SCHEMA.md` | Update vs archive | **Archive note** pointing to Firestore + this doc |

---

## 9. Recommended model (executive summary)

- Keep **`transactions`** as the canonical ledger; add **`provenance`**, **`idempotencyKey`**, and light **`status`** fields for Gmail/import dedupe and audit without breaking current listeners.
- Introduce **`transactionLinks`** as a user-scoped edge table keyed by **`linkType`**, connecting transactions to bills, goals, debts, recurring templates, splits, import batches, and each other (transfers/refunds).
- Optionally persist **`importBatches`** in Firestore for import/Gmail audit trails while keeping **sessionStorage** resume behavior for Import Review.
- Enforce relationships in **API write paths** first; extend **Firestore rules** for ownership; add **composite indexes** for dedupe and link lookups.
- Roll out in **four phases** so Gmail sync, PDF unlock, and streaming import remain compatible while the UI gradually adopts links.

---

## 10. References (code)

| Area | Path |
| --- | --- |
| Types | `src/types/index.ts`, `src/types/gmail.ts`, `src/lib/statement/types.ts` |
| Firestore API | `src/lib/firestore.ts` |
| Collections | `src/constants/firestore.ts` |
| Rules / indexes | `firestore.rules`, `firestore.indexes.json` |
| Dedupe | `src/utils/duplicateDetection.ts` |
| Import | `src/utils/importHelpers.ts`, `src/utils/importStreamJob.ts` |
| Gmail storage | `src/lib/gmail/storage.ts` |
| Architecture | `docs/DATA_ARCHITECTURE.md` |