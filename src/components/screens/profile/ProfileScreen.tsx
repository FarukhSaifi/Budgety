"use client";

import { useMemo, type ReactNode } from "react";

import Box from "@mui/material/Box";

import {
  CURRENCY_SYMBOL,
  DESIGN_SYSTEM_UI,
  GMAIL_UI_TEXT,
  RESPONSIVE,
  UI_TEXT,
} from "@constants";

import { ThemeToggle } from "@common";

import { Button, PageHeader } from "@ui";
import {
  Chip,
  DesktopOnly,
  DsGrid,
  DsGridItem,
  MobileOnly,
  PageShell,
  Section,
  Stack,
  SurfaceCard,
  Text,
} from "@ui";

import { IconButton } from "@ui/icons";

import { GmailIntegrationCard } from "@components/features/settings/GmailIntegrationCard";
import {
  AccountBalanceWalletIcon,
  CalendarClockIcon,
  CreditCardIcon,
  FlagIcon,
  GroupIcon,
  LogoutIcon,
  NotificationsIcon,
  PersonIcon,
  ShieldIcon,
  TuneIcon,
} from "@components/icons";
import type { IconComponent } from "@components/icons";
import { ProfileSettingRow } from "@components/mobile";
import { ProfileSettingCard } from "@components/screens/profile/ProfileSettingCard";

import { useAdminAccess } from "@hooks/useAdminAccess";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { signOutUser } from "@store/slices/authSlice";
import { cn } from "@utils/cn";
import { showSuccess } from "@utils/toast";

function SettingsRows({ children }: { children: ReactNode }) {
  return (
    <Box component="ul" className="m-0 list-none p-0">
      {children}
    </Box>
  );
}

function SettingsRowItem({ children }: { children: ReactNode }) {
  return <Box component="li" className="min-w-0">{children}</Box>;
}

export function ProfileScreen() {
  const dispatch = useAppDispatch();
  const navigateToTab = useAppNavigation();
  const user = useAppSelector((s) => s.auth.user);
  const bills = useAppSelector((s) => s.bills.items);
  const { isAdmin } = useAdminAccess();

  const displayName = user?.displayName || user?.email || UI_TEXT.GREETING_NAME_FALLBACK;
  const initial = displayName.charAt(0).toUpperCase();
  const pendingNotifs = bills.filter((b) => !b.isPaid && b.status !== "paid").length;
  const currencySummary = `${CURRENCY_SYMBOL} INR · ${DESIGN_SYSTEM_UI.PROFILE_LOCALE_ENGLISH}`;

  const handleSignOut = async () => {
    await dispatch(signOutUser());
    showSuccess(UI_TEXT.AUTH_SUCCESS_SIGNED_OUT);
  };

  type AppSettingLink = {
    key: string;
    icon: IconComponent;
    title: string;
    subtitle: string;
    onClick?: () => void;
    iconClassName: string;
  };

  const appSettingLinks = useMemo((): AppSettingLink[] => {
    const links: AppSettingLink[] = [
      {
        key: "currency",
        icon: AccountBalanceWalletIcon,
        title: UI_TEXT.CURRENCY_LANGUAGE,
        subtitle: currencySummary,
        iconClassName: "bg-primary-soft text-primary-main",
      },
      {
        key: "goals",
        icon: FlagIcon,
        title: UI_TEXT.GOALS,
        subtitle: UI_TEXT.SAVINGS_GOALS,
        onClick: () => navigateToTab("goals"),
        iconClassName: "bg-income-soft text-income",
      },
      {
        key: "bills",
        icon: CalendarClockIcon,
        title: UI_TEXT.BILLS,
        subtitle: UI_TEXT.RECURRING_TRANSACTIONS,
        onClick: () => navigateToTab("bills"),
        iconClassName: "bg-expense-soft text-expense",
      },
      {
        key: "budgets",
        icon: AccountBalanceWalletIcon,
        title: UI_TEXT.BUDGETS,
        subtitle: UI_TEXT.BUDGET_VS_ACTUAL,
        onClick: () => navigateToTab("budgets"),
        iconClassName: "bg-primary-soft/80 text-primary-main",
      },
      {
        key: "debt",
        icon: CreditCardIcon,
        title: UI_TEXT.DEBT_PAYOFF,
        subtitle: UI_TEXT.DEBT_TRACKER,
        onClick: () => navigateToTab("debt"),
        iconClassName: "bg-surface-high text-brand-deep",
      },
      {
        key: "split",
        icon: GroupIcon,
        title: UI_TEXT.SPLIT_EXPENSES,
        subtitle: UI_TEXT.SPLIT_TRACKER,
        onClick: () => navigateToTab("split"),
        iconClassName: "bg-primary-soft text-primary-main",
      },
      {
        key: "rules",
        icon: TuneIcon,
        title: UI_TEXT.SMART_RULES,
        subtitle: UI_TEXT.RULES_TITLE,
        onClick: () => navigateToTab("rules"),
        iconClassName: "bg-surface-low text-brand-deep",
      },
    ];
    if (isAdmin) {
      links.push({
        key: "admin",
        icon: ShieldIcon,
        title: UI_TEXT.ADMIN,
        subtitle: UI_TEXT.ADMIN_USERS_TITLE,
        onClick: () => navigateToTab("admin"),
        iconClassName: "bg-primary-soft text-primary-main",
      });
    }
    return links;
  }, [currencySummary, isAdmin, navigateToTab]);

  const signOutIcon = (
    <IconButton
      type="button"
      onClick={handleSignOut}
      icon={LogoutIcon}
      className={cn("rounded-full border border-expense/20 bg-expense-soft text-expense", RESPONSIVE.TOUCH_TARGET_CLASS)}
      aria-label={UI_TEXT.SIGN_OUT}
    />
  );

  const profileBillRemindersSuffix = DESIGN_SYSTEM_UI.PROFILE_BILL_REMINDERS_CHIP.replace("{count}", "").trim();

  const profileAvatar = (
    <Box className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft text-2xl font-bold text-primary-main shadow-card md:h-24 md:w-24 md:text-3xl">
      {user?.photoURL ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.photoURL}
          alt={displayName}
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        initial
      )}
    </Box>
  );

  const profileMetaChips =
    pendingNotifs > 0 || isAdmin ? (
      <Stack
        direction="row"
        spacing={1}
        flexWrap="wrap"
        justifyContent={{ xs: "center", md: "flex-start" }}
      >
        {pendingNotifs > 0 ? (
          <Chip tone="expense" size="sm" onClick={() => navigateToTab("bills")}>
            <Text variant="amount" component="span" className="!text-inherit">
              {pendingNotifs}
            </Text>
            {` ${profileBillRemindersSuffix}`}
          </Chip>
        ) : null}
        {isAdmin ? (
          <Chip tone="brand" size="sm" as="span">
            {DESIGN_SYSTEM_UI.PROFILE_ADMIN_CHIP}
          </Chip>
        ) : null}
      </Stack>
    ) : null;

  const desktopSignOutButton = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleSignOut}
      className="shrink-0 text-expense"
    >
      <LogoutIcon className="mr-1.5 h-4 w-4" aria-hidden />
      {UI_TEXT.SIGN_OUT}
    </Button>
  );

  return (
    <PageShell>
      <MobileOnly>
        <PageHeader title={UI_TEXT.PROFILE} trailing={signOutIcon} />
      </MobileOnly>

      <SurfaceCard
        enter
        className="text-center md:text-left"
        contentClassName="!px-4 !py-4 sm:!px-card-pad sm:!py-card-pad"
      >
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={{ xs: 2, md: 2 }}
          alignItems={{ xs: "center", md: "flex-start" }}
          justifyContent={{ xs: "center", md: "space-between" }}
          className="min-w-0"
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={{ xs: 2, md: 2 }}
            alignItems={{ xs: "center", md: "center" }}
            className="min-w-0 w-full flex-1 md:w-auto"
          >
            {profileAvatar}
            <Stack
              spacing={1}
              alignItems={{ xs: "center", md: "flex-start" }}
              className="min-w-0 w-full max-w-[18rem] md:max-w-none"
            >
              <Stack
                spacing={0.25}
                alignItems={{ xs: "center", md: "flex-start" }}
                className="min-w-0 w-full max-w-full"
              >
                <Text variant="title" truncate className="w-full max-w-full">
                  {displayName}
                </Text>
                {user?.email ? (
                  <Text variant="caption" truncate className="w-full max-w-full text-on-surface-variant">
                    {user.email}
                  </Text>
                ) : null}
              </Stack>
              {profileMetaChips}
            </Stack>
          </Stack>
          <DesktopOnly>
            <Box className="shrink-0 self-start">{desktopSignOutButton}</Box>
          </DesktopOnly>
        </Stack>
      </SurfaceCard>

      <Box className="motion-section-enter motion-section-enter-delay-1 w-full min-w-0">
        <DsGrid>
          <DsGridItem size={{ xs: 12, md: 6 }}>
            <Section title={UI_TEXT.ACCOUNT_SETTING} quietTitle>
              <SurfaceCard dense disableContentPadding interactive={false}>
                <SettingsRows>
                  <SettingsRowItem>
                    <ProfileSettingRow
                      icon={PersonIcon}
                      title={UI_TEXT.EDIT_PROFILE}
                      subtitle={user?.email || UI_TEXT.NAME}
                      className="rounded-none px-3 sm:px-card-pad"
                    />
                  </SettingsRowItem>
                  <SettingsRowItem>
                    <ProfileSettingRow
                      icon={TuneIcon}
                      title={UI_TEXT.SECURITY_PRIVACY}
                      subtitle={DESIGN_SYSTEM_UI.PROFILE_SECURITY_HINT}
                      className="rounded-none px-3 sm:px-card-pad"
                    />
                  </SettingsRowItem>
                  <SettingsRowItem>
                    <ProfileSettingRow
                      icon={NotificationsIcon}
                      title={UI_TEXT.NOTIFICATIONS}
                      subtitle={DESIGN_SYSTEM_UI.PROFILE_NOTIFICATIONS_HINT}
                      badge={
                        pendingNotifs > 0 ? (
                          <Chip tone="expense" size="sm" as="span">
                            {pendingNotifs > 9 ? "9+" : pendingNotifs}
                          </Chip>
                        ) : undefined
                      }
                      onClick={() => navigateToTab("bills")}
                      className="rounded-none border-b-0 px-3 sm:px-card-pad"
                    />
                  </SettingsRowItem>
                </SettingsRows>
              </SurfaceCard>
            </Section>
          </DsGridItem>

          <DsGridItem size={{ xs: 12, md: 6 }}>
            <Stack spacing={{ xs: 2, md: 2.5 }} fullWidth>
              <Section title={GMAIL_UI_TEXT.INTEGRATION_SETTINGS_TITLE} quietTitle>
                <GmailIntegrationCard />
              </Section>
              <Section title={UI_TEXT.APPEARANCE} quietTitle>
                <SurfaceCard dense interactive={false}>
                  <ThemeToggle />
                </SurfaceCard>
              </Section>
            </Stack>
          </DsGridItem>
        </DsGrid>
      </Box>

      <Section title={UI_TEXT.APP_SETTING} quietTitle enter enterDelay={2}>
        <DesktopOnly>
          <DsGrid className="items-stretch">
            {appSettingLinks.map((item) => (
              <DsGridItem key={item.key} size={{ xs: 12, sm: 6, lg: 4 }} className="min-w-0">
                <ProfileSettingCard
                  icon={item.icon}
                  title={item.title}
                  subtitle={item.subtitle}
                  onClick={item.onClick}
                  iconClassName={item.iconClassName}
                />
              </DsGridItem>
            ))}
          </DsGrid>
        </DesktopOnly>

        <MobileOnly>
          <SurfaceCard dense disableContentPadding interactive={false}>
            <SettingsRows>
              {appSettingLinks.map((item, index) => (
                <SettingsRowItem key={item.key}>
                  <ProfileSettingRow
                    icon={item.icon}
                    title={item.title}
                    subtitle={item.subtitle}
                    onClick={item.onClick}
                    className={cn(
                      "rounded-none px-3 sm:px-card-pad",
                      index < appSettingLinks.length - 1 && "border-b border-outline-variant/50",
                    )}
                  />
                </SettingsRowItem>
              ))}
            </SettingsRows>
          </SurfaceCard>
        </MobileOnly>
      </Section>

      <MobileOnly>
        <Button
          type="button"
          variant="outline"
          fullWidth
          onClick={handleSignOut}
          className={cn(
            "motion-section-enter mt-2 border-expense/20 bg-expense-soft text-expense hover:bg-expense-soft/80",
            RESPONSIVE.SAFE_AREA_BOTTOM_CLASS,
          )}
        >
          <LogoutIcon className="mr-2 h-4 w-4" aria-hidden />
          {UI_TEXT.SIGN_OUT}
        </Button>
      </MobileOnly>
    </PageShell>
  );
}