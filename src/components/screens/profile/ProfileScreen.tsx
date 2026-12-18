"use client";

import { CURRENCY_SYMBOL, PAGE_LAYOUT, RESPONSIVE, UI_TEXT } from "@constants";

import { PageHeader, ThemeToggle } from "@common";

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
import { ProfileSettingRow } from "@components/mobile";

import { useAdminAccess } from "@hooks/useAdminAccess";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { signOutUser } from "@store/slices/authSlice";
import { cn } from "@utils/cn";
import { showSuccess } from "@utils/toast";

export function ProfileScreen() {
  const dispatch = useAppDispatch();
  const navigateToTab = useAppNavigation();
  const user = useAppSelector((s) => s.auth.user);
  const bills = useAppSelector((s) => s.bills.items);
  const { isAdmin } = useAdminAccess();

  const displayName = user?.displayName || user?.email || "User";
  const initial = displayName.charAt(0).toUpperCase();
  const pendingNotifs = bills.filter((b) => !b.isPaid && b.status !== "paid").length;

  const handleSignOut = async () => {
    await dispatch(signOutUser());
    showSuccess(UI_TEXT.AUTH_SUCCESS_SIGNED_OUT);
  };

  return (
    <div className={cn("mx-auto", PAGE_LAYOUT.MAX_WIDTH_CLASS, PAGE_LAYOUT.SECTION_GAP_CLASS)}>
      <PageHeader
        title={UI_TEXT.PROFILE}
        trailing={
          <button
            type="button"
            onClick={handleSignOut}
            className={cn(
              RESPONSIVE.TOUCH_TARGET_CLASS,
              "inline-flex items-center justify-center rounded-full border border-rose-100 bg-rose-50 text-expense",
            )}
            aria-label={UI_TEXT.SIGN_OUT}
          >
            <LogoutIcon className="h-5 w-5" />
          </button>
        }
      />

      <div className="flex flex-col items-center text-center">
        <span className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-primary-soft text-3xl font-bold text-primary-main shadow-card">
          {user?.photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.photoURL} alt={displayName} className="h-full w-full object-cover" />
          ) : (
            initial
          )}
        </span>
        <h2 className="mt-3 text-xl font-bold text-brand-deep">{displayName}</h2>
        {user?.email && <p className="text-sm text-on-surface-variant">{user.email}</p>}
      </div>

      <section>
        <h3 className="mb-1 text-sm font-bold text-brand-deep">{UI_TEXT.ACCOUNT_SETTING}</h3>
        <div className="rounded-card bg-card px-3 shadow-card">
          <ProfileSettingRow icon={PersonIcon} title={UI_TEXT.EDIT_PROFILE} subtitle={user?.email || UI_TEXT.NAME} />
          <ProfileSettingRow icon={TuneIcon} title={UI_TEXT.SECURITY_PRIVACY} subtitle="PIN, biometric & privacy" />
          <ProfileSettingRow
            icon={NotificationsIcon}
            title={UI_TEXT.NOTIFICATIONS}
            subtitle="Push & email alerts"
            badge={
              pendingNotifs > 0 ? (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-expense px-1 text-[10px] font-bold text-white">
                  {pendingNotifs > 9 ? "9+" : pendingNotifs}
                </span>
              ) : undefined
            }
            onClick={() => navigateToTab("bills")}
          />
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-bold text-brand-deep">Connected Services & Automations</h3>
        <GmailIntegrationCard />
      </section>

      <section>
        <h3 className="mb-1 text-sm font-bold text-brand-deep">{UI_TEXT.APP_SETTING}</h3>
        <div className="rounded-card bg-card px-3 shadow-card">
          <div className="border-b border-outline-variant/60 py-3.5 last:border-b-0">
            <ThemeToggle />
          </div>
          <ProfileSettingRow
            icon={AccountBalanceWalletIcon}
            title={UI_TEXT.CURRENCY_LANGUAGE}
            subtitle={`${CURRENCY_SYMBOL} INR · English`}
          />
          <ProfileSettingRow
            icon={FlagIcon}
            title={UI_TEXT.GOALS}
            subtitle={UI_TEXT.SAVINGS_GOALS}
            onClick={() => navigateToTab("goals")}
          />
          <ProfileSettingRow
            icon={CalendarClockIcon}
            title={UI_TEXT.BILLS}
            subtitle={UI_TEXT.RECURRING_TRANSACTIONS}
            onClick={() => navigateToTab("bills")}
          />
          <ProfileSettingRow
            icon={AccountBalanceWalletIcon}
            title={UI_TEXT.BUDGETS}
            subtitle={UI_TEXT.BUDGET_VS_ACTUAL}
            onClick={() => navigateToTab("budgets")}
          />
          <ProfileSettingRow
            icon={CreditCardIcon}
            title={UI_TEXT.DEBT_PAYOFF}
            subtitle={UI_TEXT.DEBT_TRACKER}
            onClick={() => navigateToTab("debt")}
          />
          <ProfileSettingRow
            icon={GroupIcon}
            title={UI_TEXT.SPLIT_EXPENSES}
            subtitle={UI_TEXT.SPLIT_TRACKER}
            onClick={() => navigateToTab("split")}
          />
          <ProfileSettingRow
            icon={TuneIcon}
            title={UI_TEXT.SMART_RULES}
            subtitle={UI_TEXT.RULES_TITLE}
            onClick={() => navigateToTab("rules")}
          />
          {isAdmin && (
            <ProfileSettingRow
              icon={ShieldIcon}
              title={UI_TEXT.ADMIN}
              subtitle={UI_TEXT.ADMIN_USERS_TITLE}
              onClick={() => navigateToTab("admin")}
            />
          )}
        </div>
      </section>

      <button
        type="button"
        onClick={handleSignOut}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 py-3.5 text-sm font-semibold text-expense"
      >
        <LogoutIcon className="h-4 w-4" />
        {UI_TEXT.SIGN_OUT}
      </button>
    </div>
  );
}
