import { NextResponse } from "next/server";

import { GMAIL_ERROR_MESSAGES } from "@constants";

import { GmailStorageError, updateAutoSyncSettings } from "@/lib/gmail/storage";
import { requireOwnedUserId, UserAuthError } from "@/lib/userAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      userId?: string;
      autoSyncEnabled?: boolean;
      autoSyncIntervalHours?: number;
    };
    const { userId } = await requireOwnedUserId(request, body.userId);

    const patch: { autoSyncEnabled?: boolean; autoSyncIntervalHours?: number } = {};
    if (typeof body.autoSyncEnabled === "boolean") {
      patch.autoSyncEnabled = body.autoSyncEnabled;
    }
    if (
      typeof body.autoSyncIntervalHours === "number" &&
      Number.isFinite(body.autoSyncIntervalHours) &&
      body.autoSyncIntervalHours > 0
    ) {
      patch.autoSyncIntervalHours = body.autoSyncIntervalHours;
    }

    await updateAutoSyncSettings(userId, patch);

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof UserAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof GmailStorageError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : GMAIL_ERROR_MESSAGES.SETTINGS_UPDATE_FAILED },
      { status: 500 },
    );
  }
}
