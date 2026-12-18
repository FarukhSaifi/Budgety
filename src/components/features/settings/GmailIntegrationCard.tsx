"use client";

import { DESIGN_SYSTEM_UI, GMAIL_DEFAULTS, GMAIL_UI_TEXT } from "@constants";

import { Button } from "@common";

import { Chip, Stack, SurfaceCard, Text } from "@ui";

import { BudgetyIcon } from "@ui/icons";

import { Spinner } from "@components/common/Spinner";
import { CheckCircleIcon, CloudUploadIcon, WarningIcon } from "@components/icons";

import { useGmailIntegration } from "@hooks/useGmailIntegration";
import { useAppSelector } from "@store/hooks";
import { cn } from "@utils/cn";
import { gmailOAuthNotConfiguredHint } from "@utils/userFacingMessage";

export interface GmailIntegrationCardProps {
  className?: string;
}

function GmailStatusChip({ connected }: { connected: boolean }) {
  if (connected) {
    return (
      <Chip
        tone="success"
        size="sm"
        as="span"
        className="w-fit shrink-0"
        leftIcon={<CheckCircleIcon className="h-3 w-3" aria-hidden />}
      >
        {GMAIL_UI_TEXT.CONNECTED}
      </Chip>
    );
  }
  return (
    <Chip tone="neutral" size="sm" as="span" className="w-fit shrink-0">
      {DESIGN_SYSTEM_UI.DISCONNECTED_STATUS}
    </Chip>
  );
}

export function GmailIntegrationCard({ className }: GmailIntegrationCardProps) {
  const userId = useAppSelector((s) => s.auth.user?.uid) || GMAIL_DEFAULTS.DEFAULT_USER_ID;
  const { status, isConfigured, loading, disconnecting, connectGmail, disconnectGmail } = useGmailIntegration(userId);

  const connected = status.connected;

  return (
    <SurfaceCard dense interactive={false} className={cn("!border-outline-variant/40", className)}>
      <Stack spacing={2.5} fullWidth className="min-w-0">
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={2} className="gap-2">
          <Stack direction="row" spacing={1.5} alignItems="flex-start" className="min-w-0 flex-1">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-soft to-primary-soft/50 text-primary-main ring-1 ring-primary-main/10">
              <BudgetyIcon icon={CloudUploadIcon} size="md" tone="primary" />
            </span>
            <Text variant="body" className="min-w-0 !text-sm !font-semibold !leading-snug md:!text-base">
              {GMAIL_UI_TEXT.TITLE}
            </Text>
          </Stack>
          <GmailStatusChip connected={connected} />
        </Stack>

        <Stack spacing={1} className="min-w-0 rounded-xl bg-surface-low/60 px-3 py-2.5 ring-1 ring-outline-variant/25">
          <Text variant="body" color="muted" className="!text-sm !leading-relaxed">
            {connected && status.email
              ? GMAIL_UI_TEXT.CONNECTED_SUBTITLE.replace("{email}", status.email)
              : GMAIL_UI_TEXT.SECTION_AUTOMATION_HINT}
          </Text>
          {!connected ? (
            <Text variant="caption" color="muted" className="leading-relaxed">
              {GMAIL_UI_TEXT.DISCONNECTED_SUBTITLE}
            </Text>
          ) : null}
          {status.lastSyncAt ? (
            <Text variant="caption" color="muted" className="!text-xs">
              {GMAIL_UI_TEXT.LAST_SYNCED.replace("{time}", new Date(status.lastSyncAt).toLocaleString())}
            </Text>
          ) : null}
        </Stack>

        {!isConfigured ? (
          <Stack
            direction="row"
            spacing={1}
            alignItems="flex-start"
            className="rounded-xl border border-warning/25 bg-warning-soft/80 px-3 py-2.5"
          >
            <WarningIcon className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
            <Text variant="caption" className="!text-xs leading-relaxed text-warning">
              {gmailOAuthNotConfiguredHint()}
            </Text>
          </Stack>
        ) : null}

        <Stack spacing={0} className="border-t border-outline-variant/35 pt-3">
          {loading ? (
            <Stack direction="row" spacing={1} alignItems="center" justifyContent="center" className="min-h-11 w-full">
              <Spinner className="h-4 w-4" />
              <Text variant="caption" color="muted">
                {GMAIL_UI_TEXT.CHECKING}
              </Text>
            </Stack>
          ) : connected ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              fullWidth
              disabled={disconnecting}
              onClick={disconnectGmail}
              className="min-h-11 border-expense/25 text-expense hover:bg-expense-soft"
            >
              {disconnecting ? GMAIL_UI_TEXT.DISCONNECTING : GMAIL_UI_TEXT.DISCONNECT_SHORT}
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="md"
              fullWidth
              disabled={!isConfigured}
              onClick={connectGmail}
              className="min-h-11"
            >
              {GMAIL_UI_TEXT.CONNECT_BUTTON}
            </Button>
          )}
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}