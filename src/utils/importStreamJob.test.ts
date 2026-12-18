import { describe, expect, it } from "vitest";

import { IMPORT_JOB_STATUS, IMPORT_RECORD_STATUS, IMPORT_STREAM } from "@constants/importStream";

import type { ImportStreamJob } from "./importStream.types";
import {
  buildImportFingerprint,
  evaluateJobCompletion,
  isStaleStreamingJob,
  preferFresherImportJob,
  shouldAutoResumeImportJob,
} from "./importStreamJob";

function makeJob(overrides: Partial<ImportStreamJob> = {}): ImportStreamJob {
  return {
    jobId: "job-1",
    userId: "user-a",
    fingerprint: "a|b",
    createdAt: "2026-12-18T10:00:00.000Z",
    updatedAt: "2026-12-18T10:00:00.000Z",
    batchSize: 25,
    totalBatches: 1,
    nextBatchIndex: 0,
    completedBatches: 0,
    status: IMPORT_JOB_STATUS.STREAMING,
    files: [],
    rows: [
      {
        key: "r1",
        title: "Coffee",
        amount: 100,
        type: "expense",
        category: "Food",
        paymentMode: "UPI",
        date: "2026-12-18",
        sourceFileId: "file-1",
      },
    ],
    records: {
      r1: {
        status: IMPORT_RECORD_STATUS.PENDING,
        sourceFileId: "file-1",
        label: "Coffee",
      },
    },
    importedTxIds: [],
    ...overrides,
  };
}

describe("import stream helpers", () => {
  it("builds a stable fingerprint from row keys", () => {
    expect(buildImportFingerprint(["b", "a", "c"])).toBe("a|b|c");
    expect(buildImportFingerprint(["c", "a", "b"])).toBe("a|b|c");
  });

  it("preferFresherImportJob ignores jobs bound to a different user", () => {
    const mine = makeJob({ userId: "user-a", completedBatches: 1 });
    const other = makeJob({
      userId: "user-b",
      jobId: "job-2",
      completedBatches: 9,
      updatedAt: "2026-12-18T12:00:00.000Z",
    });

    expect(preferFresherImportJob(mine, other, "user-a")?.jobId).toBe("job-1");
    expect(preferFresherImportJob(other, null, "user-a")).toBeNull();
  });

  it("marks stale STREAMING jobs and gates auto-resume", () => {
    const fresh = makeJob({ updatedAt: new Date().toISOString() });
    const stale = makeJob({
      updatedAt: new Date(Date.now() - IMPORT_STREAM.STALE_STREAMING_MS - 1_000).toISOString(),
    });

    expect(isStaleStreamingJob(fresh)).toBe(false);
    expect(isStaleStreamingJob(stale)).toBe(true);
    expect(shouldAutoResumeImportJob(fresh)).toBe(false);
    expect(shouldAutoResumeImportJob(stale)).toBe(true);
    expect(
      shouldAutoResumeImportJob(makeJob({ status: IMPORT_JOB_STATUS.INTERRUPTED })),
    ).toBe(true);
  });

  it("evaluateJobCompletion requires zero pending", () => {
    const pending = makeJob();
    expect(evaluateJobCompletion(pending)).toMatchObject({
      canComplete: false,
      fullySuccessful: false,
      pendingRecords: 1,
    });

    const done = makeJob({
      records: {
        r1: {
          status: IMPORT_RECORD_STATUS.IMPORTED,
          sourceFileId: "file-1",
          label: "Coffee",
        },
      },
    });
    expect(evaluateJobCompletion(done)).toMatchObject({
      canComplete: true,
      fullySuccessful: true,
      pendingRecords: 0,
      failedRecords: 0,
    });
  });
});
