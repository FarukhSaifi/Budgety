"use client";

import type { ReactNode } from "react";

import { UI_TEXT } from "@constants";

import {
  DesktopOnly,
  DsGrid,
  DsGridItem,
  MobileOnly,
  Stack,
  SurfaceCard,
  Text,
} from "@ui";

import {
  BoltIcon,
  HealthAndSafetyIcon,
  VisibilityIcon,
} from "@components/icons";

const TRUST_ITEMS: {
  icon: ReactNode;
  title: string;
  shortTitle: string;
  body: string;
  enterDelay: 0 | 1 | 2;
}[] = [
  {
    icon: <HealthAndSafetyIcon className="h-6 w-6" />,
    title: UI_TEXT.IMPORT_PRIVACY_TITLE,
    shortTitle: UI_TEXT.IMPORT_PRIVACY_TITLE_SHORT,
    body: UI_TEXT.IMPORT_PRIVACY_BODY,
    enterDelay: 0,
  },
  {
    icon: <BoltIcon className="h-6 w-6" />,
    title: UI_TEXT.IMPORT_AI_CAT_TITLE,
    shortTitle: UI_TEXT.IMPORT_AI_CAT_TITLE_SHORT,
    body: UI_TEXT.IMPORT_AI_CAT_BODY,
    enterDelay: 1,
  },
  {
    icon: <VisibilityIcon className="h-6 w-6" />,
    title: UI_TEXT.IMPORT_SAFE_SYNC_TITLE,
    shortTitle: UI_TEXT.IMPORT_SAFE_SYNC_TITLE_SHORT,
    body: UI_TEXT.IMPORT_SAFE_SYNC_BODY,
    enterDelay: 2,
  },
];

function InfoCard({
  icon,
  title,
  body,
  enterDelay = 0,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  enterDelay?: 0 | 1 | 2;
}) {
  return (
    <SurfaceCard interactive={false} enter enterDelay={enterDelay} className="h-full">
      <Stack spacing={1}>
        <div className="text-primary-main">{icon}</div>
        <Text variant="subtitle" component="h4" className="!text-sm">
          {title}
        </Text>
        <Text variant="caption" className="leading-relaxed sm:!text-sm">
          {body}
        </Text>
      </Stack>
    </SurfaceCard>
  );
}

function CompactTrustTile({
  icon,
  title,
  shortTitle,
  body,
}: {
  icon: ReactNode;
  title: string;
  shortTitle: string;
  body: string;
}) {
  const ariaLabel = `${title}. ${body}`;

  return (
    <li
      className="flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5"
      aria-label={ariaLabel}
    >
      <div className="text-primary-main" aria-hidden>
        {icon}
      </div>
      <span title={title} className="w-full text-center">
        <Text
          variant="caption"
          component="span"
          className="!text-[11px] !font-semibold leading-tight text-brand-deep line-clamp-2"
        >
          {shortTitle}
        </Text>
      </span>
      <span className="sr-only">{body}</span>
    </li>
  );
}

export interface ImportTrustCardsProps {
  className?: string;
}

export function ImportTrustCards({ className }: ImportTrustCardsProps) {
  return (
    <div className={className}>
      <MobileOnly>
        <SurfaceCard
          dense
          interactive={false}
          enter
          aria-label="Import features and privacy"
        >
          <ul className="grid grid-cols-3 gap-1">
            {TRUST_ITEMS.map(({ icon, title, shortTitle, body }) => (
              <CompactTrustTile
                key={title}
                icon={
                  <span className="inline-flex [&_svg]:h-5 [&_svg]:w-5">
                    {icon}
                  </span>
                }
                title={title}
                shortTitle={shortTitle}
                body={body}
              />
            ))}
          </ul>
        </SurfaceCard>
      </MobileOnly>

      <DesktopOnly>
        <DsGrid spacing={{ xs: 1.5, md: 2.5 }}>
          {TRUST_ITEMS.map(({ icon, title, body, enterDelay }) => (
            <DsGridItem key={title} size={{ xs: 12, md: 4 }}>
              <InfoCard
                enterDelay={enterDelay}
                icon={icon}
                title={title}
                body={body}
              />
            </DsGridItem>
          ))}
        </DsGrid>
      </DesktopOnly>
    </div>
  );
}