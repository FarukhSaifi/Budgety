// Action Types
export const ACTION_TYPES = {
  ADD_TRANSACTION: "ADD_TRANSACTION",
  ADD_TRANSACTIONS_BULK: "ADD_TRANSACTIONS_BULK",
  DELETE_TRANSACTION: "DELETE_TRANSACTION",
  DELETE_ALL_IMPORTED_TRANSACTIONS: "DELETE_ALL_IMPORTED_TRANSACTIONS",
  UPDATE_TRANSACTION: "UPDATE_TRANSACTION",
  ADD_SAVINGS_GOAL: "ADD_SAVINGS_GOAL",
  UPDATE_SAVINGS_GOAL: "UPDATE_SAVINGS_GOAL",
  DELETE_SAVINGS_GOAL: "DELETE_SAVINGS_GOAL",
  ADD_BUDGET: "ADD_BUDGET",
  UPDATE_BUDGET: "UPDATE_BUDGET",
  DELETE_BUDGET: "DELETE_BUDGET",
  ADD_RECURRING_TRANSACTION: "ADD_RECURRING_TRANSACTION",
  UPDATE_RECURRING_TRANSACTION: "UPDATE_RECURRING_TRANSACTION",
  DELETE_RECURRING_TRANSACTION: "DELETE_RECURRING_TRANSACTION",
  ADD_BILL_REMINDER: "ADD_BILL_REMINDER",
  UPDATE_BILL_REMINDER: "UPDATE_BILL_REMINDER",
  DELETE_BILL_REMINDER: "DELETE_BILL_REMINDER",
  MARK_BILL_PAID: "MARK_BILL_PAID",
  SET_VIEW_PERIOD: "SET_VIEW_PERIOD",
  SET_VIEW_TYPE: "SET_VIEW_TYPE",
  SET_SELECTED_CATEGORY: "SET_SELECTED_CATEGORY",
  SET_SEARCH_QUERY: "SET_SEARCH_QUERY",
  ADD_CATEGORY: "ADD_CATEGORY",
  RESTORE_STATE: "RESTORE_STATE",
} as const;

// Transaction Types
export const TRANSACTION_TYPES = {
  INCOME: "income",
  EXPENSE: "expense",
} as const;

// Transaction Type Labels
export const TRANSACTION_TYPE_LABELS = {
  [TRANSACTION_TYPES.INCOME]: "Income",
  [TRANSACTION_TYPES.EXPENSE]: "Expense",
};

// Transaction Modes (Payment Methods) — primary modes match PaymentMode type
export const TRANSACTION_MODES = {
  CASH: "Cash",
  CARD: "Card",
  UPI: "UPI",
  NET_BANKING: "Net Banking",
  CHEQUE: "Cheque",
  BANK_TRANSFER: "Bank Transfer",
  WALLET: "Wallet",
  NEFT: "NEFT",
  IMPS: "IMPS",
  RTGS: "RTGS",
  OTHER: "Other",
};

/** Primary payment modes for forms (aligned with Firestore PaymentMode). */
export const PRIMARY_PAYMENT_MODES = [
  TRANSACTION_MODES.CASH,
  TRANSACTION_MODES.CARD,
  TRANSACTION_MODES.UPI,
  TRANSACTION_MODES.NET_BANKING,
];

// Transaction Mode Labels
export const TRANSACTION_MODE_LABELS = {
  [TRANSACTION_MODES.CASH]: "Cash",
  [TRANSACTION_MODES.CARD]: "Card",
  [TRANSACTION_MODES.UPI]: "UPI",
  [TRANSACTION_MODES.NET_BANKING]: "Net Banking",
  [TRANSACTION_MODES.CHEQUE]: "Cheque",
  [TRANSACTION_MODES.BANK_TRANSFER]: "Bank Transfer",
  [TRANSACTION_MODES.WALLET]: "Wallet",
  [TRANSACTION_MODES.NEFT]: "NEFT",
  [TRANSACTION_MODES.IMPS]: "IMPS",
  [TRANSACTION_MODES.RTGS]: "RTGS",
  [TRANSACTION_MODES.OTHER]: "Other",
};

// Bank Statement Transaction Codes/Legends
export const TRANSACTION_CODES = {
  INFT: "Internal Fund Transfer (Within Bank)",
  BPAY: "Bill Payment",
  BBPS: "Bharat Bill Payment Service",
  NEFT: "National Electronics Funds Transfer System",
  RCHG: "Recharge",
  ONL: "Online Shopping Transaction",
  SMO: "Smart Money Order",
  DTAX: "Direct Tax",
  IDTX: "Indirect Tax",
  PAVC: "Pay any Visa Credit Card",
  PAC: "Personal Accident Cover",
  LNPY: "Linked Loan Payment",
  CCWD: "Cardless Cash Withdrawal",
  PAYC: "Pay to Contact",
  IMPS: "Immediate Payment Service",
  VAT: "Cash Withdrawal at Other Bank ATM",
  MAT: "Cash Withdrawal at Other Bank ATM",
  NFS: "Cash Withdrawal at Other Bank ATM",
  INF: "Internet Fund Transfer",
  EBA: "Transaction on Bank Direct",
  BIL: "Internet Bill Payment or Funds Transfer",
  VPS: "Debit Card Transaction",
  IPS: "Debit Card Transaction",
  TOP: "Mobile Recharge",
  BCTT: "Banking Cash Transaction Tax",
  UCCBRN: "Upcountry Cheque Collection",
  LCCBRN: "Local Cheque Collection",
  NCHG: "NEFT Charges",
  MMT: "Mobile Money Transfer (Insta FT - IMPS)",
  TCHG: "Travel Charges",
  UPI: "Unified Payments Interface",
};

// Transaction Code Detection Patterns
export const TRANSACTION_CODE_PATTERNS = {
  UPI: /UPI/i,
  NEFT: /NEFT/i,
  IMPS: /IMPS|MMT/i,
  RTGS: /RTGS/i,
  INFT: /INFT|Internal Fund Transfer/i,
  BPAY: /BPAY|Bill Payment/i,
  BBPS: /BBPS|Bharat Bill Payment/i,
  RCHG: /RCHG|Recharge|TOP/i,
  ONL: /ONL|Online Shopping/i,
  SMO: /SMO|Smart Money/i,
  DTAX: /DTAX|Direct Tax/i,
  IDTX: /IDTX|Indirect Tax/i,
  PAVC: /PAVC|Visa Credit/i,
  PAC: /PAC|Personal Accident/i,
  LNPY: /LNPY|Loan Payment/i,
  CCWD: /CCWD|Cardless Cash/i,
  PAYC: /PAYC|Pay to Contact/i,
  VAT: /VAT|MAT|NFS|ATM/i,
  INF: /INF|Internet Fund/i,
  EBA: /EBA|Bank Direct/i,
  BIL: /BIL|Internet Bill/i,
  VPS: /VPS|IPS|Debit Card/i,
  TOP: /TOP|Mobile Recharge/i,
  BCTT: /BCTT|Banking Cash Transaction/i,
  UCCBRN: /UCCBRN|Upcountry Cheque/i,
  LCCBRN: /LCCBRN|Local Cheque/i,
  NCHG: /N chg|NEFT Charges/i,
  MMT: /MMT|Mobile Money/i,
  TCHG: /T Chg|Travel Charges/i,
};

// Income Categories
export const INCOME_CATEGORIES = {
  SALARY: "Salary",
  FREELANCE: "Freelance",
  INVESTMENT: "Investment",
  BUSINESS: "Business",
  RENTAL: "Rental Income",
  BONUS: "Bonus",
  OTHER: "Other",
};

// Expense Categories (sorted alphabetically by display value)
export const EXPENSE_CATEGORIES = {
  BONDS: "Bonds",
  DINING: "Dining Out",
  EDUCATION: "Education",
  ELSS: "ELSS",
  ENTERTAINMENT: "Entertainment",
  ETF: "ETF",
  GIFTS: "Gifts & Donations",
  GROCERIES: "Groceries",
  HEALTHCARE: "Healthcare",
  HOME_EXPENSE: "Home Expense",
  HOUSING: "Housing",
  INSURANCE: "Insurance",
  INVESTMENTS: "Investments",
  LOAN_PAYMENTS: "Loan Payments",
  MISC_EXPENSES: "Miscellaneous Expenses",
  MUTUAL_FUNDS: "Mutual Funds",
  NPS: "NPS",
  OTHER: "Other",
  PERSONAL_CARE: "Personal Care",
  PPF: "PPF",
  REIT: "REIT",
  SHOPPING: "Shopping",
  SIP: "SIP",
  SUBSCRIPTIONS: "Subscriptions",
  TRANSPORTATION: "Transportation",
  TRAVEL: "Travel",
  UTILITIES: "Utilities",
  CREDIT_CARD: "Credit Card",
};

export const INVESTMENT_CATEGORIES = {
  STOCKS: "Stocks",
  BONDS: "Bonds",
  MUTUAL_FUNDS: "Mutual Funds",
  ETF: "ETF",
  REITS: "REITS",
  P2P: "P2P",
  CRYPTO: "Crypto",
  PPF: "PPF",
  OTHER: "Other",
};

// Sorted expense categories array for dropdowns (alphabetically sorted)
export const SORTED_EXPENSE_CATEGORIES = Object.values(EXPENSE_CATEGORIES).sort();

// Category Colors for Charts
export const CATEGORY_COLORS = {
  [INCOME_CATEGORIES.SALARY]: "#28b9b5",
  [INCOME_CATEGORIES.FREELANCE]: "#2ecc71",
  [INCOME_CATEGORIES.INVESTMENT]: "#3498db",
  [INCOME_CATEGORIES.BUSINESS]: "#9b59b6",
  [INCOME_CATEGORIES.RENTAL]: "#1abc9c",
  [INCOME_CATEGORIES.BONUS]: "#16a085",
  [INCOME_CATEGORIES.OTHER]: "#95a5a6",
  [EXPENSE_CATEGORIES.BONDS]: "#8e44ad",
  [EXPENSE_CATEGORIES.DINING]: "#e91e63",
  [EXPENSE_CATEGORIES.EDUCATION]: "#34495e",
  [EXPENSE_CATEGORIES.ELSS]: "#16a085",
  [EXPENSE_CATEGORIES.ENTERTAINMENT]: "#9b59b6",
  [EXPENSE_CATEGORIES.ETF]: "#27ae60",
  [EXPENSE_CATEGORIES.GIFTS]: "#9c27b0",
  [EXPENSE_CATEGORIES.GROCERIES]: "#f39c12",
  [EXPENSE_CATEGORIES.HEALTHCARE]: "#e67e22",
  [EXPENSE_CATEGORIES.HOME_EXPENSE]: "#c17f59",
  [EXPENSE_CATEGORIES.HOUSING]: "#e74c3c",
  [EXPENSE_CATEGORIES.INSURANCE]: "#607d8b",
  [EXPENSE_CATEGORIES.INVESTMENTS]: "#3498db",
  [EXPENSE_CATEGORIES.LOAN_PAYMENTS]: "#c0392b",
  [EXPENSE_CATEGORIES.MISC_EXPENSES]: "#95a5a6",
  [EXPENSE_CATEGORIES.MUTUAL_FUNDS]: "#2980b9",
  [EXPENSE_CATEGORIES.NPS]: "#1abc9c",
  [EXPENSE_CATEGORIES.OTHER]: "#6B7280",
  [EXPENSE_CATEGORIES.PERSONAL_CARE]: "#ff9800",
  [EXPENSE_CATEGORIES.PPF]: "#16a085",
  [EXPENSE_CATEGORIES.REIT]: "#27ae60",
  [EXPENSE_CATEGORIES.SHOPPING]: "#ff5722",
  [EXPENSE_CATEGORIES.SIP]: "#2980b9",
  [EXPENSE_CATEGORIES.SUBSCRIPTIONS]: "#795548",
  [EXPENSE_CATEGORIES.TRANSPORTATION]: "#3498db",
  [EXPENSE_CATEGORIES.TRAVEL]: "#00bcd4",
  [EXPENSE_CATEGORIES.UTILITIES]: "#1abc9c",
  [EXPENSE_CATEGORIES.CREDIT_CARD]: "#ff5767",
  [INVESTMENT_CATEGORIES.STOCKS]: "#1565c0",
  [INVESTMENT_CATEGORIES.REITS]: "#00897b",
  [INVESTMENT_CATEGORIES.P2P]: "#6d4c41",
  [INVESTMENT_CATEGORIES.CRYPTO]: "#f9a825",
};

// Fallback for category tags when category is not in CATEGORY_COLORS (e.g. user-added)
export const DEFAULT_CATEGORY_TAG_COLOR = "#6B7280";

// View Periods
export const VIEW_PERIODS = {
  MONTHLY: "monthly",
  YEARLY: "yearly",
  ALL: "all",
  RANGE: "range",
} as const;

/** localStorage key for dashboard period (viewPeriod / month / year / range). */
export const UI_PERIOD_STORAGE_KEY = "budgety.ui.period";
/** localStorage key for Ask Budgety AI consent. */
export const ASSISTANT_CONSENT_STORAGE_KEY = "budgety.assistant.consent.v1";

export const LAST_PAYMENT_MODE_STORAGE_KEY = "budgety.lastPaymentMode.v1";

export const ONBOARDING_DISMISS_STORAGE_PREFIX = "budgety.onboarding.v1.";

/** Per-user localStorage prefix for the recent transactions window. */
export const TRANSACTIONS_CACHE_STORAGE_PREFIX = "budgety.transactions.cache.v1.";
/** Last signed-in uid so a refresh can paint the cached ledger before auth restores. */
export const TRANSACTIONS_CACHE_UID_KEY = "budgety.transactions.cache.uid";

/** Sentinel value in category selects for opening the “add category” flow. */
export const ADD_CATEGORY_OPTION_VALUE = "__ADD_NEW_CATEGORY__";

// View Period Labels
export const VIEW_PERIOD_LABELS = {
  [VIEW_PERIODS.MONTHLY]: "Monthly",
  [VIEW_PERIODS.YEARLY]: "Yearly",
  [VIEW_PERIODS.ALL]: "All Time",
  [VIEW_PERIODS.RANGE]: "Custom Range",
};

// View Types
export const VIEW_TYPES = {
  LIST: "list",
  CALENDAR: "calendar",
} as const;

// View Type Labels
export const VIEW_TYPE_LABELS = {
  [VIEW_TYPES.LIST]: "List View",
  [VIEW_TYPES.CALENDAR]: "Calendar View",
};

/** Compact labels for List | Calendar segmented control. */
export const VIEW_TYPE_SHORT_LABELS = {
  [VIEW_TYPES.LIST]: "List",
  [VIEW_TYPES.CALENDAR]: "Calendar",
};

// View control variants (which section is using the controls)
export const VIEW_CONTROL_VARIANTS = {
  TRANSACTIONS: "transactions",
  BUDGETS: "budgets",
  BILLS: "bills",
  REPORTS: "reports",
};

// View control config per variant: which search/filters to show
export const VIEW_CONTROL_CONFIG = {
  [VIEW_CONTROL_VARIANTS.TRANSACTIONS]: {
    showSearch: true,
    showViewType: true,
    showCategoryFilter: true,
    showPeriodFilter: true,
  },
  [VIEW_CONTROL_VARIANTS.BUDGETS]: {
    showSearch: false,
    showViewType: false,
    showCategoryFilter: false,
    showPeriodFilter: true,
  },
  [VIEW_CONTROL_VARIANTS.BILLS]: {
    showSearch: true,
    showViewType: false,
    showCategoryFilter: false,
    showPeriodFilter: true,
  },
  [VIEW_CONTROL_VARIANTS.REPORTS]: {
    showSearch: true,
    showViewType: false,
    showCategoryFilter: false,
    showPeriodFilter: true,
  },
};

// UI Text
export const UI_TEXT = {
  AVAILABLE_BUDGET: "Available Budget",
  NET_SAVINGS: "Net Savings",
  TOTAL_INCOME: "Total Income",
  TOTAL_EXPENSES: "Total Expenses",
  INCOME: "Income",
  EXPENSE: "Expense",
  CHOOSE: "Choose",
  DESCRIPTION_PLACEHOLDER: "Description",
  AMOUNT_PLACEHOLDER: "Amount",
  DATE_PLACEHOLDER: "Date",
  CATEGORY_PLACEHOLDER: "Category",
  SEARCH_OR_SELECT_CATEGORY: "Search or select category...",
  ADD_AS_NEW_CATEGORY: 'Add "%s" as new category',
  ADD_NEW_CATEGORY_TITLE: "Add new category",
  ADD_NEW_CATEGORY_LABEL: "Category name",
  ADD_NEW_CATEGORY_PLACEHOLDER: "Enter category name",
  ADD_CATEGORY_OPTION: "+ Add category",
  ADD_CATEGORY_TYPE_HINT: "This category will be available for {type} transactions.",
  SUGGEST_WITH_AI: "Suggest with AI",
  SUGGEST_CATEGORY_LOADING: "Suggesting…",
  SUGGEST_CATEGORY_APPLIED: "Suggested: {category}",
  SUGGEST_CATEGORY_FAILED: "Could not suggest a category. Enter one manually.",
  SUGGEST_CATEGORY_UNAVAILABLE: "AI suggestions unavailable. Enter a category manually.",
  CATEGORY_CREATED: "Category “{name}” added",
  BILL_NAME_PLACEHOLDER: "e.g., Electricity Bill",
  ADD_NEW_CATEGORY_REQUIRED: "Please enter a category name",
  MODE_PLACEHOLDER: "Mode",
  TYPE_LABEL: "Type",
  MODE_LABEL: "Mode",
  INCOME_SYMBOL: "+",
  EXPENSE_SYMBOL: "-",
  ADD_TRANSACTION: "Add Transaction",
  ADD_GOAL: "Add Savings Goal",
  SAVINGS_GOALS: "Savings Goals",
  GOALS_PAGE_SUBTITLE: "Save toward targets with clear progress.",
  GOAL_NAME: "Goal Name",
  GOAL_ADD_SAVED: "+ Add Saved",
  GOAL_QUICK_DEPOSIT_CUSTOM: "Custom",
  GOAL_QUICK_DEPOSIT_ARIA: "Add {amount} to saved amount",
  GOAL_SAVE_PACE_HINT: "Save {amount}/mo to stay on track",
  TARGET_AMOUNT: "Target Amount",
  CURRENT_AMOUNT: "Current Amount",
  PROGRESS: "Progress",
  TRANSACTIONS: "Transactions",
  NO_TRANSACTIONS: "No transactions yet. Add your first transaction!",
  NO_MATCHING_TRANSACTIONS_TITLE: "No matching transactions in {period}",
  NO_MATCHING_TRANSACTIONS_HINT: "Try clearing filters or searching all time.",
  NO_GOALS: "No savings goals yet. Create your first goal!",
  MONTHLY_BREAKDOWN: "Monthly Breakdown",
  YEARLY_BREAKDOWN: "Yearly Breakdown",
  SPENDING_BY_CATEGORY: "Spending by Category",
  INCOME_BY_CATEGORY: "Income by Category",
  SELECT_MONTH: "Select Month",
  SELECT_YEAR: "Select Year",
  DELETE: "Delete",
  EDIT: "Edit",
  EDIT_TRANSACTION: "Edit Transaction",
  SAVE: "Save",
  CANCEL: "Cancel",
  CONFIRM: "Confirm",
  SIGN_IN: "Sign in",
  SIGN_UP: "Sign up",
  SIGN_OUT: "Sign out",
  EMAIL: "Email",
  PASSWORD: "Password",
  NAME: "Name",
  AUTH_SIGN_IN_TITLE: "Sign in to Budgety",
  AUTH_SIGN_UP_TITLE: "Create your account",
  AUTH_NO_ACCOUNT: "Don't have an account?",
  AUTH_HAVE_ACCOUNT: "Already have an account?",
  AUTH_ERROR_INVALID_CREDENTIALS: "Invalid email or password",
  AUTH_ERROR_EMAIL_IN_USE: "This email is already registered",
  AUTH_ERROR_WEAK_PASSWORD: "Password should be at least 6 characters",
  AUTH_ERROR_INVALID_EMAIL: "Please enter a valid email address",
  AUTH_ERROR_TOO_MANY_REQUESTS: "Too many attempts. Please try again later.",
  AUTH_ERROR_POPUP_CLOSED: "Sign in was cancelled",
  AUTH_ERROR_POPUP_BLOCKED:
    "Sign-in popup was blocked. Allow popups for this site, or try again — we will use a full-page Google sign-in.",
  AUTH_ERROR_UNAUTHORIZED_DOMAIN:
    "This site is not authorized for Firebase Auth. Add your Vercel domain under Firebase → Authentication → Settings → Authorized domains.",
  AUTH_ERROR_REDIRECT_FAILED:
    "Google sign-in could not finish after redirect. Allow popups for this site and try again, or confirm the Vercel domain is authorized in Firebase Auth.",
  AUTH_ERROR_NETWORK: "Network error. Check your connection and try again.",
  AUTH_ERROR_NOT_CONFIGURED: "Authentication is not configured. Set the NEXT_PUBLIC_FIREBASE_* environment variables.",
  AUTH_ERROR_NOT_CONFIGURED_USER:
    "Sign-in is temporarily unavailable on this app. Please try again later or contact support.",
  AUTH_SUCCESS_SIGNED_IN: "Signed in successfully",
  AUTH_SUCCESS_SIGNED_UP: "Account created successfully",
  AUTH_SUCCESS_SIGNED_OUT: "Signed out",
  AUTH_NAME_PLACEHOLDER: "Your name",
  AUTH_EMAIL_PLACEHOLDER: "you@example.com",
  AUTH_PASSWORD_HINT: "At least 6 characters",
  AUTH_GENERIC_ERROR: "Something went wrong",
  AUTH_CONTINUE_WITH_GOOGLE: "Continue with Google",
  AUTH_OR: "or",
  AUTH_OR_CONTINUE_WITH_EMAIL: "or continue with email",
  AUTH_SHOW_PASSWORD: "Show password",
  AUTH_HIDE_PASSWORD: "Hide password",
  AUTH_VALIDATION_EMAIL_REQUIRED: "Enter your email address",
  AUTH_VALIDATION_EMAIL_INVALID: "Enter a valid email address",
  AUTH_VALIDATION_PASSWORD_REQUIRED: "Enter your password",
  AUTH_VALIDATION_PASSWORD_MIN: "Password must be at least 6 characters",
  AUTH_VALIDATION_NAME_REQUIRED: "Enter your name",
  SELECT_PERIOD: "Select Period",
  VIEW_PERIOD_LABEL_SHORT: "View Period",
  MONTH_LABEL: "Month",
  MONTHLY_LABEL: "Monthly",
  OUTCOME_ANALYTICS: "Outcome Analytics",
  YEAR_LABEL: "Year",
  DONE: "Done",
  RECURRING_TRANSACTIONS: "Recurring Transactions",
  ADD_RECURRING: "Add Recurring Transaction",
  BILL_REMINDERS: "Bill Reminders",
  ADD_BILL: "Add Bill Reminder",
  MARK_AS_PAID: "Mark as Paid",
  BUDGETS: "Budgets",
  MONTHLY_BUDGETS: "Monthly Budgets",
  YEARLY_BUDGETS: "Yearly Budgets",
  BUDGETS_SUBTITLE: "Track your spending across categories.",
  TOTAL_SPENT: "Total Spent",
  LIMIT_LABEL: "Limit",
  USED_LABEL: "Used",
  BUDGET_STATUS_GOOD: "Good",
  BUDGET_STATUS_NEAR_LIMIT: "Near Limit",
  BUDGET_STATUS_OVER: "Over",
  ADD_CATEGORY_BUDGET: "Add Category",
  ADD_BUDGET: "Add Budget",
  BUDGET_LIMIT: "Budget Limit",
  SPENT: "Spent",
  REMAINING: "Remaining",
  REPORTS: "Reports & Analysis",
  BUDGET_VS_ACTUAL: "Budget vs Actual",
  SPENDING_TRENDS: "Spending Trends",
  CATEGORY_ANALYSIS: "Category Analysis",
  EXPENSE_FORECAST: "Expense Forecast",
  ADD_BILL_REMINDER_TITLE: "Add Bill Reminder",
  ADD_NEW_BUDGET_TITLE: "Add New Budget",
  ADD_NEW_SAVINGS_GOAL_TITLE: "Add New Savings Goal",
  ADD_RECURRING_TRANSACTION_TITLE: "Add Recurring Transaction",
  COMPREHENSIVE_FINANCIAL_ANALYSIS: "Comprehensive financial analysis and insights",
  REPORTS_SUBTITLE: "Deep dive into your financial health and future projections.",
  THIS_MONTH: "This Month",
  JUMP_TO_THIS_MONTH: "Jump to This Month",
  PROFILE_AND_SETTINGS: "Profile & settings",
  EXPORT_CSV: "Export CSV",
  BUDGET_ADHERENCE: "Budget Adherence",
  ADHERENCE_SCORE: "{score}% Score",
  INCOME_VS_EXPENSES: "Income vs. Expenses",
  SMART_INSIGHTS: "Smart Insights",
  SMART_INSIGHTS_BETA: "BETA",
  SMART_INSIGHTS_EMPTY: "Add more transactions this month to unlock personalized insights.",
  REFRESH_INSIGHTS: "Refresh Insights",
  REVIEW_BUDGETS: "Review Budgets",
  VIEW_TRANSACTIONS: "View Transactions",
  CATEGORY_LIMITS: "Category Limits",
  CATEGORY_SPEND: "Category Spend",
  WITHIN_BUDGET: "Within Budget",
  NEXT_3_MONTHS_PROJECTED: "Next 3 Months (Projected)",
  FORECAST_ESTIMATE: "Est. {amount}",
  APPLY_SUGGESTION: "Apply Suggestion",
  INSIGHT_OVERSPEND_TITLE: "Budget Overspend",
  INSIGHT_SAVINGS_TITLE: "Savings Opportunity",
  INSIGHT_CATEGORY_SHIFT_TITLE: "Category Shift",
  INSIGHT_STEADY_TITLE: "Steady Pace",
  NO_SPENDING_DATA: "No spending data available",
  NO_DATA_AVAILABLE: "No data available",
  CATEGORY_BREAKDOWN: "Category Breakdown",
  MONTHLY_TREND: "Monthly Trend",
  CONFIRM_DELETE_TRANSACTION: "Are you sure you want to delete this transaction?",
  CONFIRM_DELETE_GOAL: "Are you sure you want to delete this savings goal?",
  CONFIRM_DELETE_RECURRING: "Are you sure you want to delete this recurring transaction?",
  CONFIRM_DELETE_BUDGET: "Are you sure you want to delete this budget?",
  CONFIRM_DELETE_BILL: "Are you sure you want to delete this bill reminder?",
  CONFIRM_ACTION: "Confirm Action",
  CONFIRM_DEFAULT_MESSAGE: "Are you sure you want to proceed?",
  DELETE_TRANSACTION_TITLE: "Delete Transaction",
  DELETE_BUDGET_TITLE: "Delete Budget",
  DELETE_GOAL_TITLE: "Delete Savings Goal",
  DELETE_BILL_TITLE: "Delete Bill Reminder",
  DELETE_RECURRING_TITLE: "Delete Recurring Transaction",
  CLEANUP_IMPORTED_DATA: "Cleanup Imported Data",
  CLEANUP_SHORT: "Cleanup",
  CLEANUP_IMPORTED_DESCRIPTION:
    "This will permanently delete all transactions that were imported from files. This action cannot be undone.",
  CONFIRM_CLEANUP_IMPORTED: "Are you sure you want to delete all imported transactions? This action cannot be undone.",
  CONFIRM_CLEANUP_IMPORTED_COUNT: "{count} transaction(s) will be deleted.",
  CLEANUP_IMPORTED_TITLE: "Delete All Imported Transactions",
  NO_IMPORTED_TRANSACTIONS: "No imported transactions found.",
  CLEANUP_SUCCESS: "Successfully deleted {count} imported transaction(s).",
  IMPORT_UNDO_LAST: "Undo last import",
  IMPORT_UNDO_SUCCESS: "Undid last import ({count} transaction(s) removed).",
  IMPORT_PARSE_ERROR_TITLE: "Couldn’t read this statement",
  IMPORT_PARSE_RETRY: "Retry",
  IMPORT_PARSE_CHOOSE_ANOTHER: "Choose another file",
  IMPORT_PDF_LOCKED_TITLE: "Password-locked PDF",
  IMPORT_PDF_LOCKED_BODY:
    "This statement is encrypted. Leave the password blank to try known combinations, or enter the bank password to unlock and review transactions.",
  IMPORT_PDF_LOCKED_WAITING: "{count} locked statement(s) waiting",
  /** Suffix after numeric count in compact unlock headers (`ImportLockedWaitingCount`). */
  IMPORT_LOCKED_STATEMENTS_WAITING_SUFFIX: "locked statement(s) waiting",
  IMPORT_PDF_LOCKED_PROGRESS: "{unlocked} of {total} unlocked",
  IMPORT_PDF_LOCKED_PROGRESS_ARIA: "PDF unlock progress",
  IMPORT_PDF_PASSWORD_LABEL: "PDF password",
  IMPORT_PDF_PASSWORD_PLACEHOLDER: "e.g. DOB / PAN / account password",
  IMPORT_PDF_UNLOCK: "Unlock & review",
  IMPORT_PDF_UNLOCKING: "Unlocking statement…",
  IMPORT_EDIT_TITLE: "Description",
  IMPORT_EDIT_AMOUNT: "Amount",
  IMPORT_EDIT_DATE: "Date",
  IMPORT_EDIT_TYPE: "Type",
  IMPORT_EDIT_PAYMENT_MODE: "Payment mode",
  IMPORT_EDIT_ROW: "Edit",
  IMPORT_EDIT_DONE: "Done",
  IMPORT_EDIT_ROW_ARIA: "Edit all fields for this transaction",
  IMPORT_READY_TO_REVIEW: "{count} transactions ready to review",
  GOAL_ACHIEVED: "Goal Achieved! 🎉",
  UPDATE_AMOUNT: "Update amount",
  NO_END_DATE: "No end date",
  PAUSE: "Pause",
  ACTIVATE: "Activate",
  OVER_BUDGET: "Over Budget",
  UNDER_BUDGET: "Under Budget",
  DUE_SOON: "⚠️ Due Soon!",
  OVERDUE_BILLS: "⚠️ Overdue Bills",
  UPCOMING_BILLS: "Upcoming Bills",
  NO_RECURRING_TRANSACTIONS: "No recurring transactions. Add your first recurring transaction!",
  NO_BILL_REMINDERS: "No bill reminders. Add your first bill reminder!",
  NO_BUDGETS: "No budgets set for this month. Create your first budget!",
  FILTER_BY_CATEGORY: "Filter by Category:",
  ALL_CATEGORIES: "All Categories",
  CLEAR_FILTER: "Clear Filter",
  CLEAR_ALL_FILTERS: "Clear",
  SEARCHING_ALL_TRANSACTIONS: "Searching all transactions",
  CATEGORY_FILTER_LABEL: "Category",
  ACTIVE_FILTERS_LABEL: "Active filters",
  RANGE_START_LABEL: "From",
  RANGE_END_LABEL: "To",
  CUSTOM_RANGE: "Custom Range",
  CALENDAR_DAY_TRANSACTIONS: "Day transactions",
  PREVIOUS_CALENDAR_MONTH: "Previous month",
  NEXT_CALENDAR_MONTH: "Next month",
  GOAL_COMPLETE_BADGE: "Complete",
  SEARCH_PLACEHOLDER: "Search transactions, categories, amounts...",
  SEARCH_LABEL: "Search",
  CLEAR_SEARCH: "Clear",
  BANK_STATEMENT: "Bank Statement",
  TRANSACTION_S: "Transaction(s)",
  /** Compact calendar cell count (mobile); full word stays for a11y via aria-label. */
  CALENDAR_TX_COUNT_SHORT: "{count}",
  /** Mobile calendar cell — activity marker only; amounts live in the day panel. */
  CALENDAR_MOBILE_TXN_COUNT: "+{count}",
  CALENDAR_WEEKDAYS: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  CALENDAR_WEEKDAYS_NARROW: ["S", "M", "T", "W", "T", "F", "S"],
  DEPOSITS: "Deposits",
  WITHDRAWALS: "Withdrawals",
  BALANCE: "Balance",
  ACTION: "ACTION",
  S_NO: "S.NO",
  DATE: "DATE",
  MODE: "MODE",
  PARTICULARS: "PARTICULARS",
  IMPORT_BANK_STATEMENT: "Import Bank Statement",
  IMPORT_TRANSACTIONS: "Import Transactions",
  IMPORT_TRANSACTIONS_SUBTITLE:
    "Automate from Gmail or upload a PDF/CSV/Excel statement — review, categorize, then import.",
  IMPORT_TRANSACTIONS_SUBTITLE_MOBILE: "Sync Gmail or upload a statement, then review.",
  IMPORT_SOURCE_TABS_ARIA: "Choose how to bring in transactions",
  IMPORT_SOURCE_TAB_GMAIL: "Gmail sync",
  IMPORT_SOURCE_TAB_UPLOAD: "Upload statement",
  IMPORT_SAMPLE_CSV_ARIA: "Download sample CSV file",
  HIDE_IMPORT: "Hide Import",
  UPLOAD_CSV_EXCEL: "Upload a PDF or CSV bank statement — AI extracts and categorizes transactions",
  UPLOAD_DROP_HINT: "Drag and drop statement here",
  UPLOAD_BROWSE_HINT: "Or click to browse your computer (Max {maxMb}MB)",
  UPLOAD_ACCEPTED_FORMATS: "PDF or CSV (XLSX also supported)",
  IMPORT_PARSING: "Reading statement with AI…",
  IMPORT_PROGRESS_ARIA: "Import parse progress",
  IMPORT_PREVIEW_TITLE: "Import Preview",
  IMPORT_PREVIEW_SUBTITLE:
    "Deselect any rows you want to skip. Exact duplicates and the same payment saved under a different merchant title are blocked from import. AI near-duplicates are flagged and unchecked — confirm them in Review before importing.",
  IMPORT_APPROVE: "Import selected",
  IMPORT_ITEMS: "Import {count} Items",
  IMPORT_SELECT_ALL: "Select all",
  IMPORT_DESELECT_ALL: "Deselect all",
  IMPORT_DISCARD_ALL: "Discard All",
  IMPORT_DUPLICATE_BADGE: "Duplicate",
  IMPORT_DUPLICATE_IN_ACCOUNT: "Already in account",
  IMPORT_DUPLICATE_IN_FILE: "Duplicate in this file",
  IMPORT_DUPLICATE_BANNER:
    "{count} duplicate(s) blocked from import — already in your account or this batch ({selected} were re-selected and will be skipped).",
  IMPORT_DUPLICATE_BANNER_NONE_SELECTED:
    "{count} duplicate(s) blocked from import — already in your account or this batch.",
  IMPORT_AI_DUPLICATE_BADGE: "Possible duplicate (AI)",
  IMPORT_AI_DUPLICATE_BANNER:
    "{count} AI-flagged near-duplicate(s) — unchecked for review. Confirm before importing ({selected} selected).",
  IMPORT_AI_DUPLICATE_BANNER_NONE_SELECTED:
    "{count} AI-flagged near-duplicate(s) — unchecked for review. Confirm before importing.",
  IMPORT_FILE_FORMAT_GUIDE_TITLE: "How it works",
  IMPORT_SUCCESS_COUNT: "Successfully imported {count} transaction(s)!",
  IMPORT_SUCCESS_WITH_DUPLICATES:
    "Successfully imported {count} transaction(s). {duplicates} exact duplicate(s) were skipped.",
  IMPORT_SUCCESS_WITH_SKIPPED: "Successfully imported {count} transaction(s). {skipped} duplicate(s) were skipped.",
  IMPORT_NONE_SELECTED: "Select at least one transaction to import.",
  IMPORT_SUPPORT: "Support",
  IMPORT_SUPPORT_TIP:
    "Upload a PDF/CSV bank statement. AI extracts rows, suggests categories, and flags duplicates before you import.",
  IMPORT_SAMPLE_CSV: "Sample CSV",
  IMPORT_STEP_UPLOAD: "Upload Statement",
  IMPORT_STEP_REVIEW: "Review & Map",
  IMPORT_STEP_FINISH: "Finish Import",
  IMPORT_STEP_UPLOAD_SHORT: "Upload",
  IMPORT_STEP_REVIEW_SHORT: "Review",
  IMPORT_STEP_FINISH_SHORT: "Finish",
  IMPORT_AUTO_MAPPING: "Auto-mapping:",
  IMPORT_AUTO_MAPPING_ACTIVE: "Active",
  IMPORT_TRANSACTIONS_FOUND: "{count} Transactions Found",
  IMPORT_STATUS_VALID: "Valid",
  IMPORT_STATUS_REVIEW: "Review",
  IMPORT_STATUS_DUPLICATE: "Duplicate",
  IMPORT_SOURCE_CHIPS_ARIA: "Transaction source",
  IMPORT_SELECT_CATEGORY: "Select Category",
  IMPORT_MISSING_REFERENCE: "Missing reference data",
  IMPORT_AI_SUGGESTED: "AI has suggested categories for {pct}% of entries.",
  IMPORT_NEW_CATEGORIES_ADDED:
    "Added {count} new categories from this statement — they now appear when you add income or expense.",
  IMPORT_PRIVACY_TITLE: "Privacy Guaranteed",
  IMPORT_PRIVACY_TITLE_SHORT: "Privacy",
  IMPORT_PRIVACY_BODY: "Statements are processed securely and never shared with other accounts.",
  IMPORT_AI_CAT_TITLE: "AI Categorization",
  IMPORT_AI_CAT_TITLE_SHORT: "AI categories",
  IMPORT_AI_CAT_BODY: "Merchants are auto-mapped to categories you can edit before import.",
  IMPORT_SAFE_SYNC_TITLE: "Safe Syncing",
  IMPORT_SAFE_SYNC_TITLE_SHORT: "Safe sync",
  IMPORT_SAFE_SYNC_BODY: "Likely duplicates are flagged and unchecked by default. Re-select any you still want to add.",
  IMPORT_EXT_CSV: ".CSV",
  IMPORT_EXT_XLSX: ".XLSX",
  IMPORT_EXT_PDF: ".PDF",
  DESCRIPTION: "Description",
  AMOUNT: "Amount",
  STATUS: "Status",
  SAMPLE_CSV_PATH: "/samples/sample-hdfc.csv",
  SAMPLE_CSV_FILENAME: "sample-hdfc.csv",
  CATEGORY_EDITED: "Category edited",
  TOTAL_GOALS: "Total Goals",
  TOTAL_TARGET: "Total Target",
  TOTAL_SAVED: "Total Saved",
  AVERAGE_MONTHLY_EXPENSE: "Average Monthly Expense",
  PROJECTED_ANNUAL_EXPENSE: "Projected Annual Expense",
  TREND: "Trend",
  TOTAL_INCOME_LABEL: "Total Income",
  TOTAL_EXPENSES_LABEL: "Total Expenses",
  NET_BALANCE: "Net Balance",
  SAVINGS_RATE: "Savings Rate",
  RECENT_TRANSACTIONS: "Recent Transactions",
  DASHBOARD: "Dashboard",
  GREETING_MORNING: "Good morning",
  GREETING_AFTERNOON: "Good afternoon",
  GREETING_EVENING: "Good evening",
  GREETING_NAME_FALLBACK: "there",
  HOME: "Home",
  TRANSACTION: "Transaction",
  ANALYTICS: "Analytics",
  ANALYTICS_AND_REPORTS: "Analytics & Reports",
  ANALYTICS_PAGE_SUBTITLE: "Income, spending, and budget trends.",
  SEARCH_ANALYTICS: "Search analytics…",
  OVERVIEW: "Overview",
  REPORTS_TAB: "Reports",
  CURRENT_BALANCE: "Current Balance",
  CURRENT_BALANCE_HINT: "All-time income minus expenses",
  AVERAGE_DAILY_SPEND: "Avg Daily Spend",
  SPEND_VS_INCOME: "Spend vs Income",
  OF_INCOME: "of income",
  LARGEST_TRANSACTIONS: "Largest Transactions",
  PERIOD_BALANCE: "Period Balance",
  MONTHLY_SPEND: "Monthly Spend",
  BUDGET_HEALTH: "Budget Health",
  FORECAST_EOY: "Forecast (EOY)",

  ON_TRACK: "On Track",
  AT_RISK: "At Risk",
  WATCH: "Watch",
  VS_LAST_MONTH: "vs. last month",
  FORECAST_PACE_HINT: "Projection based on current monthly pace",
  BUDGET_VS_ACTUAL_SUBTITLE: "Monthly comparison across top categories",
  EXPENSE_FORECAST_SUBTITLE: "Anticipated spending based on historical data",
  CATEGORY_DISTRIBUTION: "Category Distribution",
  CRITICAL_ALERTS: "Critical Alerts",
  BUDGET_EXCEEDED: "Budget Exceeded",
  GOAL_REACHED: "Goal Reached",
  NEARING_LIMIT: "Nearing Limit",
  NO_CRITICAL_ALERTS: "No critical alerts right now",
  VIEW_ALL_NOTIFICATIONS: "View All Notifications",
  EXPORT_PDF: "Export",
  ACTUAL_SPENT: "Actual Spent",
  INSIGHT: "Insight",
  CURRENT_LABEL: "Current",
  TOTAL_LABEL: "Total",
  PROFILE: "Profile",
  TRANSFER: "Transfer",
  CREDIT_CARD: "Credit Card",
  /** Mobile transaction type filter — fits compact SegmentedTabs row. */
  CREDIT_CARD_SHORT: "Card",
  ALL: "All",
  OUTCOME: "Outcome",
  BUDGET: "Budget",
  TOTAL_BALANCE: "Total Balance",
  AVAILABLE_BALANCE: "Available Balance",
  THIS_PERIOD: "This Period",
  /** Dashboard stat tiles — xs three-up row */
  THIS_PERIOD_SHORT: "Period",
  TOTAL_INCOME_SHORT: "Income",
  TOTAL_EXPENSES_SHORT: "Expenses",
  NET_BALANCE_SHORT: "Balance",
  TOTAL_SPEND: "Total Spend",
  MONTHLY_INCOME: "Monthly Income",
  MONTHLY_EXPENSE: "Monthly Expense",
  MONTHLY_BUDGET: "Monthly Budget",
  VIEW_ALL: "View All",
  STATUS_COMPLETED: "COMPLETED",
  STATUS_PENDING: "PENDING",
  JUST_NOW: "Just now",
  MINUTES_AGO: "minutes ago",
  MINUTE_AGO: "minute ago",
  HOURS_AGO: "hours ago",
  HOUR_AGO: "hour ago",
  DAYS_AGO: "days ago",
  DAY_AGO: "day ago",
  REFRESH: "Refresh",
  EXPORT_DATA: "Export",
  MORE_OPTIONS: "More options",
  MAIN_ACCOUNT: "Main Account",
  YOUVE_SPENT: "You've Spent",
  BUDGET_ITEM: "Budget Item",
  BUDGET_ALERT: "Budget Alert",
  INCOME_ANALYTICS: "Income Analytics",
  ACCOUNT_SETTING: "Account settings",
  APP_SETTING: "App settings",
  EDIT_PROFILE: "Edit Profile",
  SECURITY_PRIVACY: "Security & Privacy",
  NOTIFICATIONS: "Notifications",
  APPEARANCE: "Appearance",
  THEME_LIGHT: "Light",
  THEME_DARK: "Dark",
  THEME_SYSTEM: "System",
  TOGGLE_THEME: "Toggle theme",
  CURRENCY_LANGUAGE: "Currency & Language",
  SORT: "Sort",
  SORT_BY_COLUMN: "Sort by {column}",
  OF: "of",
  DAYS_LEFT: "days left",
  /** Label used in bill rows (includes trailing colon). */
  DUE: "Due:",
  OTHERS: "Others",
  BILLS: "Bills",
  BILLS_AND_RECURRING: "Bills & Recurring",
  BILLS_PAGE_SUBTITLE: "Track due dates and recurring charges.",
  GOALS: "Goals",
  ALL_TIME: "All Time",
  PREVIOUS_MONTH: "Previous month",
  NEXT_MONTH: "Next month",
  PREVIOUS_YEAR: "Previous year",
  NEXT_YEAR: "Next year",
  PAYMENTS_CALENDAR: "Payments Calendar",
  CALENDAR_VIEW: "Calendar View",
  TOTAL_PAYMENTS: "Total Payments",
  OVERDUE: "Overdue",
  UPCOMING: "Upcoming",
  TOTAL_MONTHLY: "Total Monthly",
  TOTAL_DUE_7_DAYS: "Total Due (7 Days)",
  TOTAL_DUE_THIS_MONTH: "Total Due this Month",
  BILLS_TIMELINE: "Bills Timeline",
  PAY_NOW: "Pay Now",
  PAY_SELECTED: "Pay Selected",
  PAY_ALL: "Pay All",
  STATUS_OVERDUE: "Overdue",
  STATUS_UPCOMING: "Upcoming",
  STATUS_AUTO_PAY: "Auto-Pay",
  STATUS_PAID: "Paid",
  DUE_TODAY: "Due today",
  DUE_IN_DAYS: "Due in {n} days",
  DUE_DAYS_AGO: "Due {n} days ago",
  DUE_IN_ONE_DAY: "Due in 1 day",
  DUE_ONE_DAY_AGO: "Due 1 day ago",
  SEARCH_BILLS: "Search bills…",
  NO_BILLS_MATCH: "No bills match this filter",
  SUCCESS_BILLS_MARKED_PAID: "{n} bills marked as paid",
  NO_UNPAID_BILLS: "No unpaid bills to pay",
  SHOW_CALENDAR: "Show calendar",
  HIDE_CALENDAR: "Hide calendar",
  RECURRING: "Recurring",
  PAYMENTS_FOR: "Payments for",
  NO_PAYMENTS_FOR: "No payments for",
  ADD_BILLS_TO_CALENDAR: "Add bill reminders or recurring transactions to see them on the calendar",
  RECURRING_PAYMENT: "Recurring Payment",
  PAID: "Paid",
  DAYS_OVERDUE: "days overdue",
  TODAY: "Today",
  CLOSE: "Close",
  OPENING_BALANCE: "Opening Balance",
  BALANCE_BROUGHT_FORWARD: "Balance brought forward",
  VIEW_AND_MANAGE_TRANSACTIONS: "View and manage your income and expenses",
  VIEW_CONTROLS_TITLE: "View Controls",
  VIEW_CONTROLS_SUBTITLE_TRANSACTIONS: "Filter transactions by period",
  VIEW_CONTROLS_SUBTITLE_BUDGETS: "Filter budgets by period",
  VIEW_CONTROLS_SUBTITLE_BILLS: "Filter bills by period",
  VIEW_CONTROLS_SUBTITLE_REPORTS: "Filter reports by period",
  VIEW_TYPE_LABEL: "View Type",
  VIEW_PERIOD_LABEL: "View Period",
  NOT_AVAILABLE: "N/A",
  NO_DESCRIPTION: "No description",
  BILL_NAME: "Bill Name",
  DUE_DATE: "Due Date",
  START_DATE: "Start Date",
  END_DATE_OPTIONAL: "End Date (Optional)",
  RECURRING_BILL: "Recurring Bill",
  REMIND_ME_DAYS_BEFORE: "Remind Me (days before)",
  PLEASE_FILL_ALL_FIELDS: "Please fill in all required fields.",
  AMOUNT_MUST_BE_GREATER_THAN_ZERO: "Amount must be greater than 0.",
  DUPLICATE_TRANSACTION:
    "This transaction already exists. A duplicate transaction with the same date, description, amount, and type was found.",
  BILL_AMOUNT_MUST_BE_GREATER_THAN_ZERO: "Bill amount must be greater than 0.",
  FILTERED: "Filtered",
  LOADING: "Loading...",
  TRY_AGAIN: "Try again",
  SUCCESS_TRANSACTION_ADDED: "Transaction added successfully!",
  SUCCESS_TRANSACTION_UPDATED: "Transaction updated successfully!",
  SUCCESS_TRANSACTION_DELETED: "Transaction deleted successfully",
  SUCCESS_BUDGET_ADDED: "Budget added successfully!",
  SUCCESS_BUDGET_UPDATED: "Budget updated successfully!",
  SUCCESS_BUDGET_DELETED: "Budget deleted successfully",
  SUCCESS_BILL_ADDED: "Bill reminder added successfully!",
  SUCCESS_BILL_UPDATED: "Bill reminder updated successfully!",
  SUCCESS_BILL_DELETED: "Bill reminder deleted successfully",
  SUCCESS_BILL_MARKED_PAID: "Bill marked as paid",
  SUCCESS_BILL_MARKED_PAID_TOAST: "Bill marked as paid!",
  SUCCESS_RECURRING_ADDED: "Recurring transaction added successfully!",
  SUCCESS_RECURRING_UPDATED: "Recurring transaction updated successfully!",
  SUCCESS_RECURRING_DELETED: "Recurring transaction deleted successfully",
  SUCCESS_RECURRING_ACTIVATED: "Recurring transaction activated successfully!",
  SUCCESS_RECURRING_PAUSED: "Recurring transaction paused successfully!",
  SUCCESS_GOAL_ADDED: "Savings goal added successfully!",
  SUCCESS_GOAL_UPDATED: "Savings goal updated successfully!",
  SUCCESS_GOAL_SAVED: "Amount added to your goal!",
  SUCCESS_GOAL_DELETED: "Savings goal deleted successfully",
  SUCCESS_EXPORT: "Data exported successfully as {filename}",

  // Phase 2 feature labels
  DEBT_PAYOFF: "Debt Payoff",
  SAFE_TO_SPEND: "Safe to Spend",
  NET_WORTH: "Net Worth",
  SMART_RULES: "Smart Rules",
  ADMIN: "Admin",
  ADMIN_YOU: "You",
  ADMIN_USERS_TITLE: "User management",
  ADMIN_USERS_SUBTITLE: "View app users, roles, and account status.",
  ADMIN_USERS_SEARCH_PLACEHOLDER: "Search by email, name, or UID…",
  ADMIN_USERS_EMPTY_TITLE: "No users found",
  ADMIN_USERS_EMPTY_DESCRIPTION: "Try a different search, or check Firebase Auth.",
  ADMIN_USERS_LOAD_MORE: "Load more",
  ADMIN_USERS_TRUNCATED: "Search stopped after scanning the maximum number of accounts. Narrow your query.",
  ADMIN_ROLE_ADMIN: "Admin",
  ADMIN_ROLE_USER: "User",
  ADMIN_STATUS_ACTIVE: "Active",
  ADMIN_STATUS_DISABLED: "Disabled",
  ADMIN_CREATED_AT: "Joined",
  ADMIN_LAST_SIGN_IN: "Last sign-in",
  ADMIN_NEVER_SIGNED_IN: "Never",
  ADMIN_PROMOTE: "Make admin",
  ADMIN_DEMOTE: "Remove admin",
  ADMIN_DISABLE: "Disable account",
  ADMIN_ENABLE: "Enable account",
  ADMIN_DELETE: "Delete user",
  ADMIN_PROMOTE_CONFIRM_TITLE: "Promote to admin?",
  ADMIN_PROMOTE_CONFIRM_MESSAGE: "This user will be able to open Admin and manage other accounts.",
  ADMIN_DEMOTE_CONFIRM_TITLE: "Remove admin access?",
  ADMIN_DEMOTE_CONFIRM_MESSAGE: "This user will lose access to the Admin area.",
  ADMIN_DISABLE_CONFIRM_TITLE: "Disable this account?",
  ADMIN_DISABLE_CONFIRM_MESSAGE:
    "They will not be able to sign in until you enable the account again. Their expense data is kept.",
  ADMIN_ENABLE_CONFIRM_TITLE: "Enable this account?",
  ADMIN_ENABLE_CONFIRM_MESSAGE: "They will be able to sign in again.",
  ADMIN_DELETE_CONFIRM_TITLE: "Delete this user permanently?",
  ADMIN_DELETE_CONFIRM_MESSAGE:
    "This removes their Firebase Auth account so they can no longer sign in. Firestore expense data for this user is not deleted and may remain orphaned.",
  ADMIN_ACTION_SUCCESS_PROMOTED: "User promoted to admin.",
  ADMIN_ACTION_SUCCESS_DEMOTED: "Admin access removed.",
  ADMIN_ACTION_SUCCESS_DISABLED: "Account disabled.",
  ADMIN_ACTION_SUCCESS_ENABLED: "Account enabled.",
  ADMIN_ACTION_SUCCESS_DELETED: "User deleted.",
  TOAST_FALLBACK_SUCCESS: "Done",
  TOAST_FALLBACK_ERROR: "Something went wrong",
  TOAST_FALLBACK_WARNING: "Warning",
  TOAST_FALLBACK_INFO: "Info",
  ADMIN_ACCESS_DENIED_TITLE: "Admin access required",
  ADMIN_ACCESS_DENIED_DESCRIPTION: "This area is only available to platform admins.",
  ADMIN_DELETE_DATA_NOTE:
    "Deleting a user removes their Auth account only. Their Firestore data may remain until cleaned up separately.",
  SPLIT_EXPENSES: "Split Expenses",
  TAX_DEDUCTIBLE: "Tax Deductible",
  SHARED_EXPENSE: "Shared Expense",
  ROLLOVER_BUDGET: "Rollover Budget",
  SUBSCRIPTION_ALERTS: "Subscription Alerts",
  ASK_BUDGETY: "Ask Budgety",
  TAX_EXPORT: "Tax Export",

  // Debt screen
  DEBT_TRACKER: "Debt Tracker",
  DEBT_TRACKER_SUBTITLE: "Track and eliminate your debts strategically.",
  ADD_DEBT: "Add Debt",
  EDIT_DEBT: "Edit Debt",
  DELETE_DEBT_TITLE: "Delete Debt",
  CONFIRM_DELETE_DEBT: "Are you sure you want to delete this debt?",
  DEBT_TITLE: "Debt Name",
  DEBT_KIND: "Type",
  DEBT_BALANCE: "Current Balance",
  DEBT_PRINCIPAL: "Original Principal",
  DEBT_INTEREST_RATE: "Interest Rate (%)",
  DEBT_MINIMUM_PAYMENT: "Minimum Monthly Payment",
  DEBT_DUE_DAY: "Due Day (optional)",
  NO_DEBTS: "No debts tracked. Add your first debt to get started!",
  PAYOFF_STRATEGY: "Payoff Strategy",
  STRATEGY_SNOWBALL: "Snowball",
  STRATEGY_AVALANCHE: "Avalanche",
  STRATEGY_SNOWBALL_HINT: "Pay off smallest balances first for quick wins.",
  STRATEGY_AVALANCHE_HINT: "Pay off highest interest rates first to save more.",
  STRATEGY_COMPARE_TITLE: "Snowball vs Avalanche",
  STRATEGY_COMPARE_SUBTITLE: "Same extra payment, two payoff paths.",
  PAYOFF_ORDER: "Payoff order",
  PAYOFF_CALCULATOR: "Payoff Calculator",
  EXTRA_MONTHLY_PAYMENT: "Extra Monthly Payment",
  ESTIMATED_DEBT_FREE: "Estimated Debt-Free Date",
  MONTHS_TO_PAYOFF: "Months to Debt-Free",
  TOTAL_DEBT: "Total Debt",
  DEBT_INFINITY_HINT:
    "Minimum payments don’t cover interest yet. Raise the extra payment or rates may keep balances growing.",
  SUCCESS_DEBT_ADDED: "Debt added successfully!",
  SUCCESS_DEBT_UPDATED: "Debt updated successfully!",
  SUCCESS_DEBT_DELETED: "Debt deleted successfully",

  // Net worth
  NET_WORTH_ASSETS: "Assets",
  NET_WORTH_DEBT: "Debt",
  NET_WORTH_MANAGE: "Manage assets",
  NET_WORTH_ADD: "Add asset",
  NET_WORTH_EDIT: "Edit asset",
  NET_WORTH_DELETE_TITLE: "Delete asset",
  NET_WORTH_CONFIRM_DELETE: "Remove this asset from your net worth?",
  NET_WORTH_NAME: "Asset name",
  NET_WORTH_KIND: "Type",
  NET_WORTH_BALANCE: "Balance",
  NET_WORTH_EMPTY: "Add bank, cash, or investment balances to see true net worth.",
  NET_WORTH_SHOW_BREAKDOWN: "Show breakdown",
  NET_WORTH_HIDE_BREAKDOWN: "Hide breakdown",
  SUCCESS_NET_WORTH_ADDED: "Asset added!",
  SUCCESS_NET_WORTH_UPDATED: "Asset updated!",
  SUCCESS_NET_WORTH_DELETED: "Asset removed",
  NET_WORTH_KIND_BANK: "Bank",
  NET_WORTH_KIND_CASH: "Cash",
  NET_WORTH_KIND_INVESTMENT: "Investment",
  NET_WORTH_KIND_PROPERTY: "Property",
  NET_WORTH_KIND_VEHICLE: "Vehicle",
  NET_WORTH_KIND_OTHER: "Other",

  // Forecast
  AVG_INCOME_SHORT: "Avg income",
  AVG_SPEND_SHORT: "Avg spend",
  AVG_NET_SHORT: "Avg net",
  CASH_FLOW_FORECAST: "Cash flow outlook",
  CASH_FLOW_FORECAST_SUBTITLE: "Calm projection from recent monthly pace — not a promise.",
  CASH_FLOW_FORECAST_HINT: "Next {months} months assume recent average income and spend.",
  CASH_FLOW_NEAR_TERM: "Near-term cash (bills)",
  CASH_FLOW_NEAR_TERM_HINT: "Current balance minus unpaid bills and recurring due by {date}.",
  CASH_FLOW_BILLS_DUE: "Bills due",
  CASH_FLOW_PROJECTED_LEFT: "Projected left",
  LOAD_OLDER_TRANSACTIONS: "Load older transactions",
  LOADING_OLDER_TRANSACTIONS: "Loading older…",
  DUPLICATE_COPIES_TITLE: "Duplicate transactions",
  DUPLICATE_COPIES_BODY:
    "{count} extra copies match an earlier payment with the same day, amount, and merchant. Removing them keeps the clearest saved row.",
  DUPLICATE_COPIES_REMOVE: "Remove duplicate copies",
  DUPLICATE_COPIES_CONFIRM_TITLE: "Remove duplicate copies?",
  DUPLICATE_COPIES_CONFIRM:
    "This deletes {count} extra transaction(s) and keeps one row for each payment. This cannot be undone.",
  DUPLICATE_COPIES_REMOVED: "Removed {count} duplicate transaction(s).",
  DUPLICATE_COPIES_FAILED: "Could not remove duplicate transactions. Try again.",
  DUPLICATE_COPIES_SCAN_FAILED: "Could not check the full ledger for duplicate transactions.",

  // Assistant
  ASSISTANT_CONSENT_TITLE: "Ask Budgety with your numbers",
  ASSISTANT_CONSENT_BODY:
    "Answers use a summary of your balances, budgets, and recent spend. Nothing is sold or used to train public models beyond this request.",
  ASSISTANT_CONSENT_ACCEPT: "Continue",
  ASSISTANT_SUGGESTED_PROMPTS: "Try asking",
  ASSISTANT_PLACEHOLDER: "Ask about spending, safe-to-spend, or goals…",
  ASSISTANT_EMPTY_HINT: "Ask about spending, safe-to-spend, or goals.",
  ASSISTANT_SEND: "Send",
  ASSISTANT_ERROR: "Couldn’t get an answer. Try again in a moment.",
  ASSISTANT_DISCLAIMER: "AI can be wrong — double-check important numbers in Transactions.",

  // Split screen
  SPLIT_TRACKER: "Split Expenses",
  SPLIT_TRACKER_SUBTITLE: "Track shared expenses and settle balances.",
  ADD_PARTICIPANT: "Add Participant",
  PARTICIPANT_NAME: "Participant Name",
  NO_PARTICIPANTS: "No participants yet. Add people to split expenses with.",
  ADD_SPLIT_EXPENSE: "Add Shared Expense",
  EDIT_SPLIT_EXPENSE: "Edit Shared Expense",
  DELETE_SPLIT_EXPENSE_TITLE: "Delete Shared Expense",
  CONFIRM_DELETE_SPLIT_EXPENSE: "Are you sure you want to delete this shared expense?",
  SPLIT_EXPENSE_TITLE: "Expense Title",
  PAID_BY: "Paid By",
  SPLIT_PARTICIPANTS: "Split Between",
  MARK_SETTLED: "Mark Settled",
  MARK_UNSETTLED: "Mark Unsettled",
  NO_SPLIT_EXPENSES: "No shared expenses yet. Log your first split expense!",
  BALANCE_SUMMARY: "Balance Summary",
  YOU_OWE: "You owe",
  YOU_ARE_OWED: "You are owed",
  SETTLED: "Settled",
  UNSETTLED: "Active",
  YOU_PARTICIPANT: "You",
  SUCCESS_PARTICIPANT_ADDED: "Participant added!",
  SUCCESS_PARTICIPANT_DELETED: "Participant removed",
  SUCCESS_SPLIT_EXPENSE_ADDED: "Shared expense added!",
  SUCCESS_SPLIT_EXPENSE_UPDATED: "Shared expense updated!",
  SUCCESS_SPLIT_EXPENSE_DELETED: "Shared expense deleted",
  SUCCESS_SPLIT_SETTLED: "Expense marked as settled",
  SUCCESS_SPLIT_UNSETTLED: "Expense marked as active",

  // Rules screen
  RULES_TITLE: "Auto-Categorization Rules",
  RULES_SUBTITLE: "Create IF/THEN rules to automatically categorize new transactions.",
  ADD_RULE: "Add Rule",
  EDIT_RULE: "Edit Rule",
  DELETE_RULE_TITLE: "Delete Rule",
  CONFIRM_DELETE_RULE: "Are you sure you want to delete this rule?",
  RULE_NAME: "Rule Name",
  RULE_MATCH_CONTAINS: "If title contains",
  RULE_MATCH_CONTAINS_ANY: "If title contains any of (OR)",
  RULE_MATCH_HINT: "Comma-separated, e.g. Uber, Lyft, ola",
  RULE_PAYMENT_MODE: "Then set payment mode",
  RULE_PAYMENT_MODE_NONE: "Leave unchanged",
  RULE_PREVIEW: "Preview",
  OR: "OR",
  RULE_CATEGORY: "Then assign category",
  RULE_TRANSACTION_TYPE: "Transaction Type",
  RULE_IS_ACTIVE: "Active",
  RULE_INACTIVE: "Inactive",
  NO_RULES: "No rules yet. Create your first auto-categorization rule!",
  NO_RULES_HINT: "Rules automatically assign categories to new transactions whose title contains the specified text.",
  RULE_TYPE_ANY: "Any",
  RULE_TYPE_INCOME: "Income",
  RULE_TYPE_EXPENSE: "Expense",
  SUCCESS_RULE_ADDED: "Rule added successfully!",
  SUCCESS_RULE_UPDATED: "Rule updated successfully!",
  SUCCESS_RULE_DELETED: "Rule deleted successfully",
  APPLY_RULE: "Run",
  APPLY_RULE_ARIA: "Run this rule on existing transactions",
  APPLY_RULE_RUNNING: "Running…",
  APPLY_RULE_SUCCESS: "Updated {count} transactions with this rule.",
  APPLY_RULE_NONE: "No transactions matched this rule.",
  APPLY_RULE_INACTIVE: "Activate this rule before running it.",
  APPLY_RULES_TO_EXISTING: "Apply all to existing transactions",
  APPLY_RULES_RUNNING: "Applying rules…",
  APPLY_RULES_SUCCESS: "Updated {count} transactions with your rules.",
  APPLY_RULES_NONE: "No transactions matched your active rules.",
  APPLY_RULES_NO_ACTIVE: "Turn on at least one active rule first.",
  RULES_APPLY_HINT:
    "Rules auto-run on import and new transactions. Use Run on a rule to update past rows after you add or change it.",
  RULE_PREVIEW_CONTAINS: "IF title contains",
  RULE_PREVIEW_CONTAINS_ANY: "IF title contains any of",
  RULE_PREVIEW_THEN: "→",
  RULE_PREVIEW_AND_MODE: "and set mode",
};

// User-facing error messages (for API, loading, import/export)
export const ERROR_MESSAGES = {
  REQUEST_FAILED: "Request failed",
  /** Non-JSON / empty HTTP error bodies — status-specific fallbacks for safeApiJson. */
  API_NOT_FOUND: "API endpoint not found (404). Ensure the latest deployment succeeded.",
  API_SERVICE_UNAVAILABLE: "Service unavailable (503). Check server/OAuth configuration.",
  API_GATEWAY_ERROR: "Gateway error ({status}). Server timed out or is restarting.",
  API_INTERNAL_ERROR: "Server error (500). Check Vercel environment variables & logs.",
  API_STATUS_FAILED: "{fallback} ({status})",
  ASSISTANT_BAD_REQUEST: "Invalid assistant request.",
  ASSISTANT_CONSENT_REQUIRED: "Please accept AI data use to chat with Budgety Assistant.",
  ASSISTANT_EMPTY_MESSAGE: "Type a question first.",
  ASSISTANT_MESSAGE_TOO_LONG: "Message is too long. Please shorten it.",
  ASSISTANT_EMPTY_REPLY: "The assistant returned an empty reply. Try again.",
  ASSISTANT_TIMEOUT: "The assistant took too long. Please try again.",
  ASSISTANT_FAILED: "Could not reach the assistant. Please try again.",
  AI_NOT_CONFIGURED: "AI is not configured. Set GOOGLE_GENERATIVE_AI_API_KEY (or GEMINI_API_KEY) on the server.",
  LOAD_DATA_FAILED: "Could not refresh data from the server. Showing your last loaded data.",
  SAVE_FAILED: "Failed to save",
  IMPORT_REQUIRES_SIGN_IN: "You must be signed in to import transactions. Please refresh and log in again.",
  IMPORT_FIRESTORE_BLOCKED: "Firestore blocked the save. Deploy firestore.rules and ensure you are signed in.",
  IMPORT_USER_MISMATCH: "Cannot import transactions for a different signed-in user.",
  SERVER_ERROR: "An error occurred. Please try again.",
  DB_NOT_CONFIGURED: "Database not configured",
  BOUNDARY_FALLBACK: "Something went wrong. Please refresh the page.",
  BOUNDARY_SECTION_FALLBACK: "This section couldn’t load. Try again or continue browsing.",
  API_INTERNAL_ERROR_USER: "Something went wrong on our side. Please try again in a moment.",
  API_NOT_FOUND_USER: "We couldn’t reach that feature. Refresh the page and try again.",
  IMPORT_FIRESTORE_BLOCKED_USER:
    "We couldn’t save your data. Check that you’re signed in, then try again.",
  CSV_READ_FAILED: "Failed to read CSV file. Please try again.",
  PDF_NO_VALID_TRANSACTIONS: "No valid transactions found in the PDF file",
  EXCEL_READ_FAILED: "Failed to read Excel file. Please try again.",
  EXCEL_LEGACY_XLS_UNSUPPORTED:
    "Legacy .xls files are not supported. Please save the file as .xlsx or export as CSV and try again.",
  EXCEL_FIRST_SHEET: "Could not read the first sheet from Excel file.",
  NO_DATA_TO_EXPORT: "No data to export",
  NO_TRANSACTIONS_TO_EXPORT: "No transactions to export",
  CSV_EMPTY:
    "CSV file appears to be empty or invalid. Please ensure the file contains at least a header row and one data row.",
  CSV_NO_HEADERS: "CSV file has no valid headers. Please ensure the first row contains column names.",
  CSV_MISSING_COLUMNS:
    "CSV file format doesn't match expected format. Missing required columns: {missing}. Found columns: {found}. Please ensure your CSV file has columns for Date, Description/Particulars, and Amount/Deposits/Withdrawals.",
  CSV_NO_TRANSACTIONS:
    "No valid transactions found in the CSV file. Please ensure the file contains transaction data with Date, Description, and Amount columns.",
  CSV_PARSE_ERROR:
    "Error parsing CSV file: {message}. Please ensure it's a valid CSV file with proper column headers (Date, Mode, Particulars, Deposits, Withdrawals, Balance).",
  PDF_PARSE_ERROR: "Error parsing PDF file: {message}. Please ensure it's a valid PDF file with readable text.",
  PDF_PASSWORD_REQUIRED: "This PDF is password-locked. Enter the statement password to unlock it.",
  PDF_PASSWORD_INCORRECT: "Incorrect PDF password. Check DOB/PAN (or the password your bank uses) and try again.",
  EXCEL_PARSE_ERROR:
    "Failed to parse Excel file: {message}. Please ensure the file is a valid Excel file (.xlsx format).",
  EXCEL_NO_SHEETS: "Excel file has no sheets. Please ensure the file contains data.",
  EXCEL_CONVERT_ERROR: "Failed to convert Excel data: {message}. Please check the file format.",
  EXCEL_EMPTY:
    "Excel file appears to be empty or has no data rows. Please ensure the file contains at least a header row and one data row.",
  EXCEL_NO_HEADERS: "Excel file has no valid headers. Please ensure the first row contains column names.",
  EXCEL_MISSING_COLUMNS:
    "Excel file format doesn't match expected format. Missing required columns: {missing}. Found columns: {found}. Please ensure your Excel file has columns for Date, Description, and Amount.",
  EXCEL_NO_TRANSACTIONS:
    "No valid transactions found in the Excel file. Please ensure the file contains transaction data with Date, Description, and Amount columns.",
  EXCEL_PARSE_ERROR_FALLBACK:
    "Error parsing Excel file: {message}. Please ensure it's a valid Excel file (.xlsx format) with proper column headers.",
  IMPORT_NONE_SKIPPED:
    "No transactions were imported. {skipped} transaction(s) were skipped. Reasons: {reasons}. Please check the file format and ensure dates, amounts, and required fields are present.",
  STATEMENT_UNSUPPORTED_TYPE: "Unsupported file type. Please upload a PDF, CSV, or XLSX bank statement.",
  STATEMENT_FILE_TOO_LARGE: "File is too large. Maximum size is {maxMb} MB.",
  STATEMENT_EMPTY_TEXT: "Could not read any text from the uploaded file.",
  STATEMENT_NO_TRANSACTIONS: "No transactions were found in this statement. Try a clearer PDF/CSV export.",
  STATEMENT_CHUNK_FAILED: "Could not parse pages {start}–{end} of this statement.",
  STATEMENT_ALL_CHUNKS_FAILED: "Could not parse any pages of this statement. Please try again.",
  AI_API_KEY_MISSING:
    "AI parsing is not configured. Set GOOGLE_GENERATIVE_AI_API_KEY (or GEMINI_API_KEY), or OPENAI_API_KEY as fallback, in the server environment.",
  AI_GATEWAY_KEY_MISSING:
    "AI category suggestion is not configured. Set AI_GATEWAY_API_KEY on the server.",
  SUGGEST_CATEGORY_CREATE_FAILED: "Could not save the suggested category. Please try again.",
  AI_PARSE_FAILED: "AI could not parse this statement: {message}",
  AI_PARSE_INVALID_JSON: "AI returned an unexpected response. Please try again.",
  AI_PARSE_EMPTY_RESPONSE: "AI returned an empty response. Please try again.",
  /** Password may already be correct — AI provider throttled the parse. */
  AI_RATE_LIMITED: "Statement unlocked, but AI parsing is rate-limited right now. Wait a moment and tap Unlock again.",
  /** Password may already be correct — AI provider temporarily down. */
  AI_UNAVAILABLE: "Statement unlocked, but AI parsing is temporarily unavailable. Wait a moment and tap Unlock again.",
  AI_SUGGEST_CATEGORY_FAILED: "AI could not suggest a category: {message}",
  AI_SUGGEST_CATEGORY_INVALID: "AI returned an invalid category suggestion.",
  PARSE_STATEMENT_FAILED: "Failed to parse bank statement. Please try again.",
  SUGGEST_CATEGORY_TITLE_REQUIRED: "A transaction title is required to suggest a category.",
  SUGGEST_CATEGORY_TITLE_TOO_LONG: "Transaction title is too long for category suggestion.",
  SUGGEST_CATEGORY_BATCH_EMPTY: "At least one transaction is required to suggest categories.",
  SUGGEST_CATEGORY_BATCH_TOO_LARGE: "Too many transactions in one category suggestion request.",
  API_RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
  AUTH_REQUIRED: "Sign in to continue.",
  ADMIN_SDK_NOT_CONFIGURED:
    "Admin is not configured. Set FIREBASE_ADMIN_* credentials (and ADMIN_UIDS for the first admin) on the server.",
  ADMIN_UNAUTHORIZED: "Sign in again to manage users.",
  ADMIN_FORBIDDEN: "You do not have permission to manage users.",
  ADMIN_REQUEST_FAILED: "Could not complete the admin request. Please try again.",
  ADMIN_INVALID_BODY: "Invalid admin request.",
  ADMIN_SELF_MODIFY_BLOCKED: "You cannot disable, demote, or delete your own account.",
  ADMIN_ALLOWLIST_DEMOTE_BLOCKED:
    "This user is listed in ADMIN_UIDS. Remove their UID from the server env to demote them.",
  ADMIN_ALLOWLIST_DELETE_BLOCKED:
    "This user is listed in ADMIN_UIDS. Remove their UID from the server env before deleting them.",
  ADMIN_USER_NOT_FOUND: "That user was not found in Firebase Auth.",
};

/**
 * Bank statement AI import limits & models.
 * Server prefers Gemini (GOOGLE_GENERATIVE_AI_API_KEY / GEMINI_API_KEY),
 * then falls back to OpenAI (OPENAI_API_KEY). Keys are server-only.
 */
/**
 * Category suggest-category models.
 * `/api/suggest-category` uses Vercel AI Gateway free-tier language models.
 * PRIMARY_MODEL / MODEL_FALLBACKS remain the Gemini chain for near-duplicate checks.
 */
export const CATEGORY_AI = {
  /** Vercel AI Gateway OpenAI-compatible base URL. */
  GATEWAY_BASE_URL: "https://ai-gateway.vercel.sh/v1",
  GATEWAY_CHAT_COMPLETIONS_PATH: "/chat/completions",
  /** Live $0 free-tier language model with structured JSON output. */
  GATEWAY_MODEL: "nvidia/nemotron-3.5-lightning-free",
  GATEWAY_MODEL_FALLBACKS: [
    "subquadratic/subq-savant-1.4",
    "reflection/beam-contributor",
  ] as const,
  GATEWAY_JSON_OBJECT: "json_object",
  PRIMARY_MODEL: "gemini-3.8-flash",
  MODEL_FALLBACKS: [
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-flash-lite-latest",
  ] as const,
  MAX_UNIQUE_SUGGESTS: 40,
  /** Max items accepted in one `/api/suggest-category` batch. */
  MAX_BATCH_ITEMS: 40,
  /** Max unresolved titles sent to the model in a single generate call. */
  BATCH_CHUNK_SIZE: 20,
  /** Gemini/OpenAI timeout for a category batch (ms). */
  BATCH_TIMEOUT_MS: 40_000,
  /** Max title length accepted by `/api/suggest-category`. */
  MAX_TITLE_CHARS: 200,
  /** Short-lived identical-request cache TTL on the suggest-category route. */
  RESULT_CACHE_TTL_MS: 60_000,
  /** Max custom category names accepted per type in the request body. */
  MAX_EXISTING_CATEGORY_NAMES: 40,
} as const;

/** Optional SSE mode for long import / unlock / classify requests. JSON remains the default. */
export const API_STREAM = {
  ACCEPT: "text/event-stream",
  HEADER: "x-budgety-stream",
  HEARTBEAT_MS: 10_000,
  EVENT_PROGRESS: "progress",
  EVENT_RESULT: "result",
  EVENT_ERROR: "error",
} as const;

/**
 * Per-user in-memory rate limits for expensive / AI-facing API routes.
 * Limits are per server instance (not global across replicas).
 */
export const API_RATE_LIMIT = {
  /** Batch requests — import enrich is one (or few) calls, not per-row. */
  SUGGEST_CATEGORY: { limit: 40, windowMs: 60_000 },
  GMAIL_SYNC: { limit: 8, windowMs: 60_000 },
} as const;

export const ASSISTANT_AI = {
  /** Stronger reasoning/prose model for interactive finance Q&A. */
  PRIMARY_MODEL: "gemini-3.8-flash",
  MODEL_FALLBACKS: [
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
  ] as const,
} as const;

export const STATEMENT_IMPORT = {
  GEMINI_MODEL: "gemini-3.8-flash",
  /**
   * Tried in order after the primary model on 404/429/503.
   */
  GEMINI_MODEL_FALLBACKS: [
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-flash-lite-latest",
  ] as const,
  OPENAI_MODEL: "gpt-4o-mini",
  MAX_FILE_BYTES: 10 * 1024 * 1024,
  /** Max chars sent to the AI model per chunk (not the whole PDF). */
  MAX_TEXT_CHARS: 100_000,
  /** Page-range size for chunked PDF AI parsing. Last chunk may be shorter. */
  PAGES_PER_CHUNK: 5,
  /**
   * Max concurrent chunk AI parse calls.
   * Keep low to avoid burning free-tier Gemini quota during unlock.
   */
  CHUNK_PARSE_CONCURRENCY: 1,
  /** Retries for transient Gemini 429/503 before switching models. */
  AI_RETRY_MAX_ATTEMPTS: 3,
  AI_RETRY_BASE_DELAY_MS: 700,
  AI_RETRYABLE_HTTP_STATUSES: [429, 503] as const,
  ACCEPTED_EXTENSIONS: [".pdf", ".csv", ".xlsx"],
  ACCEPTED_MIME: [
    "application/pdf",
    "text/csv",
    "application/vnd.ms-excel",
    "text/plain",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
  FIELD_NAME: "file",
  PASSWORD_FIELD_NAME: "pdfPassword",
  PDF_PASSWORD_CODES: {
    REQUIRED: "PDF_PASSWORD_REQUIRED",
    INCORRECT: "PDF_PASSWORD_INCORRECT",
  },
  AI_ERROR_CODES: {
    RATE_LIMITED: "AI_RATE_LIMITED",
    UNAVAILABLE: "AI_UNAVAILABLE",
    FAILED: "AI_PARSE_FAILED",
  },
  /** Firebase / session auth failures — never confuse with PDF password errors. */
  AUTH_UNAUTHORIZED_CODE: "UNAUTHORIZED",
  /** Locked PDF needs a password (WebDAV-style locked). */
  PDF_PASSWORD_REQUIRED_HTTP_STATUS: 423,
  /** Wrong PDF password — not auth; keep distinct from 401 Unauthorized. */
  PDF_PASSWORD_INCORRECT_HTTP_STATUS: 422,
  /** AI temporarily unavailable / rate-limited after a successful PDF unlock. */
  AI_UNAVAILABLE_HTTP_STATUS: 503,
} as const;

/**
 * Deterministic near-duplicate matching for re-imported bank rows.
 * Same calendar day, type, and amount, with merchant wording that drifted
 * across alert, statement, and AI parses.
 */
export const DUPLICATE_MATCH = {
  AMOUNT_TOLERANCE: 0.01,
  MIN_TOKEN_LENGTH: 4,
  MIN_DISTINCTIVE_TOKEN_LENGTH: 6,
  MIN_PREFIX_LENGTH: 10,
  MIN_COMPACT_LENGTH: 8,
  MIN_SHARED_TOKENS: 2,
  SHARED_TOKEN_RATIO: 0.5,
  DATE_ONLY_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  DATE_PREFIX_PATTERN: /^(\d{4}-\d{2}-\d{2})/,
  CLOCK_TIME_PATTERN: /T\d{2}:\d{2}/,
  UPI_REF_PATTERN: /(?:^|[^a-z0-9])upi[\s:_-]*(\d{6,})/i,
  CASH_WITHDRAWAL_PATTERN: /\bcash\b.*\bwithdrawal\b|\bwithdrawal\b.*\bcash\b|\batm\b.*\bwithdrawal\b|\bwithdrawal\b.*\batm\b/,
  STOP_TOKENS: [
    "private",
    "limited",
    "privat",
    "pvt",
    "ltd",
    "india",
    "delhi",
    "mumbai",
    "bangalore",
    "bengaluru",
    "lucknow",
    "bank",
    "card",
    "credit",
    "payment",
    "from",
    "with",
    "services",
    "technologies",
    "technology",
    "upi",
    "neft",
    "imps",
  ],
  TITLE_EXPANSIONS: {
    trf: "transfer",
    frm: "from",
  },
} as const;

/**
 * AI second-pass near-duplicate detection (after hard date+amount dedupe).
 * Flags candidates for Review — never silently drops rows.
 */
export const AI_NEAR_DUPLICATE = {
  /** Max candidate txs sent to the model per request. */
  BATCH_SIZE: 40,
  /** Max existing ledger txs sampled for cross-check (token budget). */
  EXISTING_SAMPLE_CAP: 30,
  /** Ignore model pairs below this confidence (0–1). */
  MIN_CONFIDENCE: 0.72,
  TIMEOUT_MS: 25_000,
  TEMPERATURE: 0.1,
  SYSTEM_INSTRUCTION: [
    "You detect near-duplicate personal-finance transactions that exact matching misses.",
    "Same purchase may appear with different wording (bank vs credit-card), slight date shifts (±2 days),",
    "or small amount differences (fees/rounding). Return ONLY valid JSON.",
    "Never invent transactions. Prefer high-precision pairs; skip weak matches.",
  ].join(" "),
  PROMPT_SCHEMA: [
    "Return ONLY JSON matching:",
    '{"pairs":[{"a":"string","b":"string","reason":"string","confidence":number}]}',
    "",
    "Rules:",
    "- a and b must be ids from candidates (c0,c1,…) or existing (e0,e1,…).",
    "- Flag likely duplicates only (same real-world payment/refund).",
    "- confidence: 0 to 1. Omit pairs below 0.7.",
    "- reason: short human-readable explanation (max 120 chars).",
    "- Empty pairs array when none found.",
    "- Do not flag exact same-id pairs. Each unordered pair at most once.",
  ].join("\n"),
  SKIP_REASONS: {
    MISSING_API_KEY: "missing_api_key",
    EMPTY: "empty",
    ERROR: "error",
    DISABLED: "disabled",
  },
  /** Client-safe meta.error when the AI pass throws (never forward provider bodies). */
  USER_SAFE_ERROR: "Near-duplicate check skipped due to a temporary AI error.",
} as const;

/** Review-table column sort keys (Import Preview). */
export const IMPORT_PREVIEW_SORT_KEYS = {
  DATE: "date",
  DESCRIPTION: "description",
  CATEGORY: "category",
  AMOUNT: "amount",
  STATUS: "status",
} as const;

export const SORT_DIRECTIONS = {
  ASC: "asc",
  DESC: "desc",
} as const;

export const IMPORT_PREVIEW_SORT = {
  DEFAULT_KEY: IMPORT_PREVIEW_SORT_KEYS.DATE,
  DEFAULT_DIRECTION: SORT_DIRECTIONS.DESC,
} as const;

// Recurrence Types
export const RECURRENCE_TYPES = {
  DAILY: "daily",
  WEEKLY: "weekly",
  MONTHLY: "monthly",
  YEARLY: "yearly",
} as const;

// Recurrence Labels
export const RECURRENCE_LABELS = {
  [RECURRENCE_TYPES.DAILY]: "Daily",
  [RECURRENCE_TYPES.WEEKLY]: "Weekly",
  [RECURRENCE_TYPES.MONTHLY]: "Monthly",
  [RECURRENCE_TYPES.YEARLY]: "Yearly",
};

// Default State
export const DEFAULT_STATE = {
  transactions: [],
  savingsGoals: [],
  budgets: [],
  recurringTransactions: [],
  billReminders: [],
  categories: { income: [], expense: [] },
  viewPeriod: VIEW_PERIODS.MONTHLY,
  viewType: VIEW_TYPES.LIST,
  selectedMonth: undefined,
  selectedYear: undefined,
  selectedCategory: "",
  searchQuery: "",
};

/** Shared Modal shell timing / stacking (CSS animations in globals.css). */
export const MODAL = {
  BASE_Z: 1100,
  Z_STEP: 10,
  ENTER_MS: 240,
  EXIT_MS: 200,
  /** Mobile sheet max-height — prefer `dvh` for iOS keyboard / dynamic viewport. */
  SHEET_MAX_HEIGHT_CLASS: "max-h-[min(92dvh,100dvh)]",
} as const;

// App branding (Stitch project 9083140746767418409)
export const APP_NAME = "Budgety";
export const APP_LOGO_SRC = "/budget.png";
export const APP_LOGO_ALT = "Budgety";
export const APP_ICON_192_SRC = "/icon-192.png";
export const APP_ICON_512_SRC = "/icon-512.png";
export const APP_APPLE_TOUCH_ICON_SRC = "/apple-touch-icon.png";
export const APP_FAVICON_SRC = "/favicon-32.png";
export const APP_OG_IMAGE_SRC = "/og-image.png";

/** Stitch light design tokens from screen HTML exports */
export const STITCH_COLORS = {
  PRIMARY: "#4343D5",
  PRIMARY_CONTAINER: "#5D5FEF",
  PRIMARY_DARK: "#2E2BC2",
  PRIMARY_MUTED: "#C1C1FF",
  PRIMARY_SOFT: "#E2E7FF",
  BACKGROUND: "#FAF8FF",
  SURFACE_LOW: "#F2F3FF",
  SURFACE_CONTAINER: "#EAEDFF",
  ON_SURFACE: "#131B2E",
  OUTLINE: "#767586",
  INCOME: "#008259",
  EXPENSE: "#FF4D4D",
  TERTIARY: "#006645",
  BALANCE_FROM: "#1A2B88",
  BALANCE_TO: "#5B4BDB",
  FAB: "#5D5FEF",
};

/** Stitch Obsidian Flux surfaces + Budgety purple brand (dark mode). */
export const STITCH_DARK_COLORS = {
  PRIMARY: "#C1C1FF",
  PRIMARY_CONTAINER: "#5D5FEF",
  PRIMARY_DARK: "#A8A7FF",
  PRIMARY_MUTED: "#5B5A9A",
  PRIMARY_SOFT: "#2A2A4A",
  BACKGROUND: "#131314",
  SURFACE: "#131314",
  SURFACE_LOW: "#1C1B1C",
  SURFACE_CONTAINER: "#201F20",
  SURFACE_HIGH: "#2A2A2B",
  SURFACE_HIGHEST: "#353436",
  ON_SURFACE: "#E5E2E3",
  ON_SURFACE_VARIANT: "#C4D0D1",
  OUTLINE: "#849495",
  OUTLINE_VARIANT: "#3B494B",
  CARD: "#1F1E1F",
  INCOME: "#27FF97",
  EXPENSE: "#FFB4AB",
  TERTIARY: "#00E383",
  BALANCE_FROM: "#1A2B88",
  BALANCE_TO: "#5B4BDB",
  FAB: "#5D5FEF",
};

/**
 * Category colors for spend bars / donuts.
 * Tuned for ≥3:1 contrast on light and dark chart surfaces (WCAG 1.4.11).
 */
export const STITCH_CHART_COLORS = [
  "#3B5BDB",
  "#0F9F6E",
  "#D97706",
  "#EA580C",
  "#0891B2",
  "#6B7280",
  "#DB2777",
  "#7C3AED",
];

/** Debounce / motion timing used by Transactions search and microinteractions. */
export const UI_MOTION = {
  SEARCH_DEBOUNCE_MS: 180,
  FILTER_TRANSITION_MS: 160,
  SUCCESS_FLASH_MS: 650,
  GOAL_PULSE_MS: 900,
  HAPTIC_MS: 12,
} as const;

// Currency Symbol
export const CURRENCY_SYMBOL = "₹";

// Date formats: accept/store ISO string (e.g. 2018-04-04T16:00:00.000Z); display short/long
/** Canonical display (dayjs): dd-MMM-YYYY → e.g. 19-Dec-2026 */
export const DATE_FORMAT = "DD-MMM-YYYY";
/** @deprecated Use DATE_FORMAT — kept for imports that referenced month-day shorthand */
export const DATE_FORMAT_MONTH_DAY = DATE_FORMAT;
/** Long display: DD-MMM-YYYY HH:MM AM/PM */
export const DATE_FORMAT_LONG = "DD-MMM-YYYY hh:mm A";
/** Month + year only (period pickers, month charts) */
export const DATE_FORMAT_MONTH_YEAR = "MMM YYYY";
export const DATE_FORMAT_MONTH_YEAR_LONG = "MMMM YYYY";
export const DATE_FORMAT_YEAR = "YYYY";
/** Header “today” label, e.g. Sat, 25 July 2026 */
export const DATE_FORMAT_HEADER_TODAY = "ddd, D MMMM YYYY";
/** ISO 8601 date-only for DB DATE columns (YYYY-MM-DD) */
export const DATE_FORMAT_STORAGE = "YYYY-MM-DD";

// Months
export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Chart Configuration
export const CHART_CONFIG = {
  COLORS: [
    "#3B5BDB",
    "#0F9F6E",
    "#D97706",
    "#EA580C",
    "#0891B2",
    "#6B7280",
    "#DB2777",
    "#7C3AED",
    "#DC2626",
    "#2563EB",
    "#059669",
    "#CA8A04",
    "#7C3AED",
    "#0D9488",
  ],
  HEIGHT: 300,
  MARGIN: { top: 20, right: 30, left: 20, bottom: 20 },
  /** Dashboard Monthly Trend — room for compact Y ticks without overlap. */
  TREND_MARGIN: { top: 8, right: 12, left: 4, bottom: 4 },
  Y_AXIS_WIDTH: 52,
  Y_AXIS_TICK_COUNT: 5,
  TICK_FONT_SIZE: 11,
  PIE_OUTER_RADIUS: 100,
  PIE_INNER_RADIUS: 70,
  DEFAULT_CHART_HEIGHT: 300,
  /** Shared plot area for dashboard chart pair — keeps cards aligned. */
  DASHBOARD_PLOT_HEIGHT: 268,
  DASHBOARD_PIE_AREA_HEIGHT: 212,
  DASHBOARD_LEGEND_FONT_SIZE: 11,
};

// Dialog/UI Colors
export const DIALOG_COLORS = {
  ERROR: "#ef4444",
  INFO: "#3b82f6",
  WARNING: "#eab308",
  SUCCESS: "#10b981",
};

// Dialog Configuration
export const DIALOG_CONFIG = {
  ICON_SIZE: "2.5rem",
  ICON_MARGIN_BOTTOM: "0.5rem",
  MIN_BUTTON_WIDTH: "100px",
  /** Class for FormFieldGroup inside dialogs (consistent top/bottom spacing) */
  FORM_GROUP_CLASS: "my-4",
};

/** Shared Cancel / OK (primary) treatment for Modal footers and confirm dialogs. */
export const DIALOG_ACTIONS = {
  FOOTER_CLASS:
    "flex w-full shrink-0 flex-col border-t border-outline-variant/50 bg-surface-low/50 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] sm:px-5 sm:py-4 sm:pb-4",
  END_CLASS:
    "flex w-full flex-col-reverse gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-3",
  /** Delete (optional) on top on mobile; primary actions inline from `sm`. */
  SPLIT_CLASS: "flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3",
  BUTTON_TOUCH_CLASS: "min-h-11 w-full justify-center sm:w-auto",
  CANCEL_WIDTH_CLASS: "min-w-0 sm:min-w-24",
  PRIMARY_WIDTH_CLASS: "min-w-0 sm:min-w-28",
  /** Cancel + Save — 50/50 on mobile, inline on desktop. */
  ACTION_GROUP_CLASS:
    "grid w-full grid-cols-2 gap-2 sm:ml-auto sm:flex sm:w-auto sm:flex-row sm:gap-3",
  DELETE_IN_SPLIT_CLASS:
    "min-h-11 w-full justify-center border border-expense/25 bg-expense-soft/40 text-expense hover:bg-expense-soft sm:mr-auto sm:w-auto sm:border-transparent sm:bg-transparent",
} as const;

// Display Limits
export const DISPLAY_LIMITS = {
  TOP_CATEGORIES: 8,
  /** Donut / category charts: show top N slices and roll the rest into Other. */
  CHART_TOP_CATEGORY_SLICES: 5,
  PREVIEW_ITEMS: 5,
  PREVIEW_ROWS: 50,
  TOP_CATEGORIES_ANALYSIS: 10,
  LARGEST_TRANSACTIONS: 5,
  UPCOMING_BILLS: 10,
  TREND_MONTHS: 6,
  FORECAST_MONTHS: 3,
  SAMPLE_ROWS: 3,
  DESCRIPTION_LENGTH: 45,
  ASSISTANT_MAX_MESSAGE_CHARS: 2000,
  CASH_FLOW_NEAR_TERM_DAYS: 14,
};

/** Design system — table virtualization & density thresholds */
export const DATA_TABLE = {
  VIRTUALIZE_AFTER_ROWS: 80,
  DENSITY_COMPACT: "compact",
  DENSITY_COMFORTABLE: "comfortable",
  ROW_HEIGHT_COMPACT: 44,
  ROW_HEIGHT_COMFORTABLE: 56,
  ESTIMATE_SIZE_IMPORT: 52,
} as const;

export const DATA_TABLE_DENSITY = {
  COMPACT: "compact",
  COMFORTABLE: "comfortable",
} as const;

/**
 * Responsive breakpoints — match Tailwind default `screens`
 * (sm / md / lg / xl). Prefer these over magic pixel strings.
 */
export const BREAKPOINTS = {
  SM: 640,
  MD: 768,
  LG: 1024,
  XL: 1280,
} as const;

/**
 * Primary iPhone Pro Max CSS viewports for mobile QA and large-phone density rules.
 * Physical @3x; layout uses CSS px. Safe areas: Dynamic Island + home indicator.
 */
export const DEVICE_VIEWPORTS = {
  IPHONE_15_PRO_MAX: {
    WIDTH_CSS_PX: 430,
    HEIGHT_CSS_PX: 932,
    DEVICE_PIXEL_RATIO: 3,
    LABEL: "iPhone 15 Pro Max",
  },
  IPHONE_18_PRO_MAX: {
    WIDTH_CSS_PX: 440,
    HEIGHT_CSS_PX: 956,
    DEVICE_PIXEL_RATIO: 3,
    LABEL: "iPhone 18 Pro Max",
  },
} as const;

/**
 * Mobile / responsive conventions for dashboard shell + transactions surfaces.
 * Table strategy: card-stack below breakpoint; TanStack table from breakpoint up.
 */
export const RESPONSIVE = {
  MIN_VIEWPORT_PX: 320,
  /** Large phones (6.7–6.9″ Pro Max). Enables 2-up summary grids below `md`. */
  LARGE_PHONE_MIN_WIDTH_PX: DEVICE_VIEWPORTS.IPHONE_15_PRO_MAX.WIDTH_CSS_PX,
  PHONE_LG_MIN_CLASS: "phone-lg",
  /** Browser / Playwright verification widths (exact Pro Max CSS widths). */
  PRIMARY_PHONE_VERIFY_WIDTHS_PX: [
    DEVICE_VIEWPORTS.IPHONE_15_PRO_MAX.WIDTH_CSS_PX,
    DEVICE_VIEWPORTS.IPHONE_18_PRO_MAX.WIDTH_CSS_PX,
  ] as const,
  TOUCH_TARGET_MIN_PX: 44,
  /** Prevents iOS Safari auto-zoom on focus. */
  INPUT_FONT_SIZE_MOBILE_PX: 16,
  TOUCH_TARGET_CLASS: "min-h-11 min-w-11",
  INPUT_TEXT_MOBILE_CLASS: "text-base md:text-sm",
  /** MUI `DatePicker` uses MobileDatePicker below this query. */
  DATE_PICKER_DESKTOP_MEDIA_QUERY: `(min-width: ${BREAKPOINTS.MD}px)`,
  /** Primary ledger: grouped cards below md; TanStack table from md up. */
  TRANSACTIONS_TABLE_MIN_CLASS: "md",
  /** Import preview: card stack below lg; TanStack table from lg up. */
  IMPORT_PREVIEW_TABLE_MIN_CLASS: "lg",
  /** Shell safe-area padding (requires `viewport-fit=cover` in root viewport). */
  SAFE_AREA_TOP_CLASS: "safe-area-inset-top",
  SAFE_AREA_BOTTOM_CLASS: "safe-area-inset-bottom",
  SAFE_AREA_X_CLASS: "safe-area-inset-x",
  MOBILE_MAIN_PADDING_BOTTOM_CLASS: "pb-mobile-main",
  FIXED_ABOVE_MOBILE_NAV_CLASS: "fixed-above-mobile-nav",
  FIXED_ABOVE_MOBILE_NAV_PANEL_CLASS: "fixed-above-mobile-nav-panel",
} as const;

export const PAGE_LAYOUT = {
  MAX_WIDTH_CLASS: "max-w-page",
  SECTION_GAP_CLASS: "space-y-section",
  /** Standard authenticated screen root — full width within shell gutters */
  SCREEN_ROOT_CLASS: "mx-auto w-full max-w-page space-y-section",
  /** Dashboard / content grids from `lg` */
  GRID_GAP_CLASS: "gap-4 lg:gap-gutter xl:gap-8",
} as const;

/**
 * Design-system vertical rhythm (MUI theme units: 1 = 8px).
 * PageShell owns page-level gaps; Section / Stack / DsGrid use SECTION for in-section rhythm.
 * Prefer these over ad-hoc `mt-*` / `mb-*` between page siblings.
 */
export const DS_SPACING = {
  /** PageShell children — section-to-section */
  PAGE: { xs: 2, sm: 2.5, md: 3, xl: 3.5 } as const,
  /** Section body / default Stack / DsGrid */
  SECTION: { xs: 1.5, sm: 2, md: 2.5 } as const,
  /** Compact lists, chip rows, icon+label */
  INLINE: 1 as const,
  /** Title/eyebrow stacks */
  TIGHT: 0.5 as const,
  /** Empty-state vertical padding (Tailwind) */
  EMPTY_PY_CLASS: "py-8" as const,
  /**
   * AppShell main top padding — section rhythm, never below safe-area inset.
   * Do not combine with `.safe-area-inset-top` (that utility replaces padding-top).
   */
  MAIN_PT_CLASS:
    "pt-[max(var(--space-section),env(safe-area-inset-top,0px))] md:pt-[max(1.5rem,env(safe-area-inset-top,0px))] xl:pt-[max(2rem,env(safe-area-inset-top,0px))]" as const,
} as const;

/** Compact theme switch — TopBar icon control stays circular by design */
export const THEME_TOGGLE = {
  ICON_BTN_CLASS:
    "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-outline-variant/60 bg-card text-brand-deep transition-colors hover:bg-surface-low active:scale-[0.98]",
  QUICK_PILL_CLASS:
    "rounded-full border border-outline-variant/60 bg-card px-3 py-1.5 text-xs font-semibold text-brand-deep",
} as const;

/** Authenticated shell chrome — align TopBar, main, and max-width gutters at xl+ */
export const SHELL_LAYOUT = {
  SIDEBAR_WIDTH_CLASS: "w-shell-sidebar",
  MAIN_OFFSET_CLASS: "md:ml-shell-sidebar",
  /**
   * Horizontal page gutters — max(token, safe-area) so notch insets never zero out gutters.
   * Do not also apply `.safe-area-inset-x` on the same node.
   */
  PAGE_PADDING_X_CLASS:
    "pl-[max(1.25rem,env(safe-area-inset-left,0px))] pr-[max(1.25rem,env(safe-area-inset-right,0px))] md:pl-[max(var(--space-page-x),env(safe-area-inset-left,0px))] md:pr-[max(var(--space-page-x),env(safe-area-inset-right,0px))] lg:pl-[max(var(--space-page-x-lg),env(safe-area-inset-left,0px))] lg:pr-[max(var(--space-page-x-lg),env(safe-area-inset-right,0px))] xl:pl-[max(var(--space-page-x-xl),env(safe-area-inset-left,0px))] xl:pr-[max(var(--space-page-x-xl),env(safe-area-inset-right,0px))]",
  CHROME_INNER_CLASS:
    "mx-auto w-full max-w-page pl-[max(1.25rem,env(safe-area-inset-left,0px))] pr-[max(1.25rem,env(safe-area-inset-right,0px))] md:pl-[max(var(--space-page-x),env(safe-area-inset-left,0px))] md:pr-[max(var(--space-page-x),env(safe-area-inset-right,0px))] lg:pl-[max(var(--space-page-x-lg),env(safe-area-inset-left,0px))] lg:pr-[max(var(--space-page-x-lg),env(safe-area-inset-right,0px))] xl:pl-[max(var(--space-page-x-xl),env(safe-area-inset-left,0px))] xl:pr-[max(var(--space-page-x-xl),env(safe-area-inset-right,0px))]",
  TOPBAR_BLOCK_CLASS: "py-shell-y md:py-shell-y-desktop xl:py-shell-y-xl",
  /** Shell chrome below `md` — BottomNav, hamburger, mobile-only headers */
  MOBILE_CHROME_ONLY_CLASS: "max-md:block md:hidden",
  MOBILE_FLEX_CHROME_ONLY_CLASS: "max-md:flex md:hidden",
  MOBILE_INLINE_FLEX_CHROME_ONLY_CLASS: "hidden max-md:inline-flex",
  /** Shell chrome from `md` up — sidebar rail + TopBar */
  DESKTOP_CHROME_ONLY_CLASS: "hidden md:block",
  DESKTOP_FLEX_CHROME_ONLY_CLASS: "hidden md:flex",
  MOBILE_SCREEN_HEADER_CLASS:
    "hidden max-md:flex items-center justify-between gap-3",
  MOBILE_MENU_BTN_SURFACE_CLASS:
    "shrink-0 rounded-full sm:rounded-full bg-surface-low text-brand-deep ring-1 ring-outline-variant/60 hover:bg-surface-high focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-main/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
  /** Elevated primary shell CTA — TopBar, Transactions toolbar, Rules, etc. */
  PRIMARY_CTA_BTN_CLASS:
    "h-9 shrink-0 px-3.5 font-semibold tracking-tight shadow-elevated hover:brightness-105 active:brightness-95 ring-1 ring-inset ring-white/25 dark:ring-white/15 focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
  PRIMARY_CTA_BTN_ICON_CLASS: "h-4 w-4 shrink-0",
  /** Desktop page toolbars — one line with Button `sm` (h-9) controls (~40px row). */
  /** `PageSectionHeader` / `Section` page subtitle when TopBar owns the title. */
  PAGE_SECTION_SUBTITLE_CLASS: "max-w-2xl text-sm leading-snug",
  DESKTOP_TOOLBAR_ROW_CLASS:
    "flex min-h-9 flex-nowrap items-center justify-between gap-x-3 gap-y-2",
  DESKTOP_TOOLBAR_PERIOD_CLASS: "min-w-0 shrink",
  DESKTOP_TOOLBAR_ACTIONS_CLASS: "flex shrink-0 flex-nowrap items-center gap-2",
  DESKTOP_TOOLBAR_ICON_TRACK_CLASS:
    "inline-flex items-center gap-0.5 rounded-full bg-surface-low/90 p-0.5 ring-1 ring-outline-variant/35",
  DESKTOP_TOOLBAR_ICON_BTN_CLASS:
    "h-9 w-9 shrink-0 rounded-full bg-transparent text-brand-deep hover:bg-primary-soft hover:text-primary-main",
  DESKTOP_TOOLBAR_ICON_BTN_ACTIVE_CLASS: "bg-primary-soft/70 text-primary-main",
  /** Mobile page toolbars (Transactions, etc.) — ~40px row, h-9 icon hit areas. */
  MOBILE_TOOLBAR_ROW_CLASS:
    "flex min-h-10 w-full items-center gap-1.5 sm:gap-2",
  MOBILE_TOOLBAR_PERIOD_SLOT_CLASS:
    "flex min-w-0 flex-1 items-center justify-center px-0.5",
  MOBILE_TOOLBAR_ICON_BTN_CLASS:
    "h-9 w-9 shrink-0 rounded-full bg-surface-low text-brand-deep ring-1 ring-outline-variant/60 hover:bg-primary-soft hover:text-primary-main",
  MOBILE_PERIOD_SHIFT_PILL_CLASS: "max-w-[min(100%,11.5rem)] min-w-0",
} as const;

/**
 * Stitch SVG icons (`@components/icons`) — shared sizes & tones for Clarity.
 * Icons use `fill="currentColor"`; control color via tone classes on the icon or parent.
 */
export const ICON_SYSTEM = {
  SIZE_XS_PX: 16,
  SIZE_SM_PX: 20,
  SIZE_MD_PX: 24,
  SIZE_LG_PX: 28,
  SIZE_CLASS: {
    xs: "h-4 w-4",
    sm: "h-5 w-5",
    md: "h-6 w-6",
    lg: "h-7 w-7",
  },
  TONE_CLASS: {
    default: "icon-tone-default",
    brand: "icon-tone-brand",
    primary: "icon-tone-primary",
    inherit: "",
  },
  TRANSITION_CLASS: "transition-colors duration-fast ease-standard",
  INTERACTIVE_BTN_CLASS: "interactive-icon-btn touch-manipulation",
  NAV_ITEM_CLASS: "interactive-nav-item touch-manipulation",
  NAV_ITEM_ACTIVE_CLASS: "interactive-nav-item--active",
  CARD_HOVER_CLASS: "interactive-card",
  PRESS_CLASS: "interactive-press touch-manipulation",
  ROW_CLASS: "interactive-row touch-manipulation",
} as const;

export type IconSystemSize = keyof typeof ICON_SYSTEM.SIZE_CLASS;
export type IconSystemTone = keyof typeof ICON_SYSTEM.TONE_CLASS;

export const IMPORT_MOBILE_SOURCE = {
  GMAIL: "gmail",
  UPLOAD: "upload",
} as const;

/** Compact wrapping chip row for locked-statement bank/status badges. */
export const IMPORT_CHIP_WRAP_CLASS = "flex max-w-full list-none flex-wrap items-center gap-1.5 p-0";

/** File-name chip shell — keeps the extension visible beside a truncating stem. */
export const IMPORT_FILE_CHIP_CLASS =
  "inline-flex h-7 max-w-full items-center rounded-full px-2.5 text-xs font-medium";

/** Dot between bank name and file name on unlock file chips. */
export const IMPORT_FILE_CHIP_SEPARATOR = ".";

/** Visible border for the PDF currently selected or being unlocked. */
export const IMPORT_FILE_CHIP_ACTIVE_CLASS = "ring-2 ring-warning";

/**
 * Bank/card identity chip colors, keyed by issuer short labels from card identity
 * and Gmail bank detection (HDFC, IndusInd, SBI Card, …).
 */
export const CARD_IDENTITY_BANK_CHIP_CLASS = {
  HDFC: "!bg-[#004C8F] !text-white",
  ICICI: "!bg-[#F15A22] !text-white",
  SBI: "!bg-[#1A4B9C] !text-white",
  "SBI Card": "!bg-[#1A4B9C] !text-white",
  Axis: "!bg-[#97144D] !text-white",
  Kotak: "!bg-[#ED1C24] !text-white",
  Amex: "!bg-[#006FCF] !text-white",
  IndusInd: "!bg-[#98272A] !text-white",
  IDFC: "!bg-[#9D1D27] !text-white",
  "IDFC FIRST": "!bg-[#9D1D27] !text-white",
  OneCard: "!bg-[#111827] !text-white",
  "Yes Bank": "!bg-[#005EB8] !text-white",
  RBL: "!bg-[#21317D] !text-white",
  BoB: "!bg-[#F15A22] !text-white",
  PNB: "!bg-[#A20E37] !text-white",
  Canara: "!bg-[#00A3E0] !text-white",
  Federal: "!bg-[#F7A800] !text-[#1F2937]",
  "AU Bank": "!bg-[#6D2077] !text-white",
  Bandhan: "!bg-[#0F4C81] !text-white",
  HSBC: "!bg-[#DB0011] !text-white",
  StanChart: "!bg-[#0473EA] !text-white",
  Slice: "!bg-[#7C3AED] !text-white",
  Uni: "!bg-[#0F766E] !text-white",
  fallback: "!bg-primary-main !text-white",
} as const;

/** Vivid bank chip fills — distinct per issuer, used only for import unlock/review chrome. */
export const IMPORT_BANK_CHIP_CLASS = {
  hdfc: "!bg-[#004C8F] !text-white ring-1 ring-[#003A6B]",
  icici: "!bg-[#F15A22] !text-white ring-1 ring-[#C2410C]",
  sbi: "!bg-[#1A4B9C] !text-white ring-1 ring-[#12356F]",
  axis: "!bg-[#97144D] !text-white ring-1 ring-[#6F0E38]",
  kotak: "!bg-[#ED1C24] !text-white ring-1 ring-[#B91C1C]",
  amex: "!bg-[#006FCF] !text-white ring-1 ring-[#0054A0]",
  indusind: "!bg-[#98272A] !text-white ring-1 ring-[#6F1C1E]",
  indus: "!bg-[#98272A] !text-white ring-1 ring-[#6F1C1E]",
  idfc: "!bg-[#9D1D27] !text-white ring-1 ring-[#7F1D1D]",
  onecard: "!bg-[#111827] !text-white ring-1 ring-[#030712]",
  yes: "!bg-[#005EB8] !text-white ring-1 ring-[#004A91]",
  rbl: "!bg-[#21317D] !text-white ring-1 ring-[#17245C]",
  bob: "!bg-[#F15A22] !text-white ring-1 ring-[#C2410C]",
  pnb: "!bg-[#A20E37] !text-white ring-1 ring-[#7F1D1D]",
  canara: "!bg-[#00A3E0] !text-white ring-1 ring-[#0284C7]",
  federal: "!bg-[#F7A800] !text-[#1F2937] ring-1 ring-[#D97706]",
  au: "!bg-[#6D2077] !text-white ring-1 ring-[#581C87]",
  hsbc: "!bg-[#DB0011] !text-white ring-1 ring-[#B91C1C]",
  sc: "!bg-[#0473EA] !text-white ring-1 ring-[#1D4ED8]",
  stanchart: "!bg-[#0473EA] !text-white ring-1 ring-[#1D4ED8]",
  slice: "!bg-[#7C3AED] !text-white ring-1 ring-[#6D28D9]",
  uni: "!bg-[#0F766E] !text-white ring-1 ring-[#115E59]",
  fallback: "!bg-primary-main !text-white ring-1 ring-primary-main",
} as const;

export const IMPORT_STATUS_CHIP_CLASS = {
  gmail: "!bg-[#2563EB] !text-white ring-1 ring-[#1D4ED8]",
  current: "!bg-[#D97706] !text-white ring-1 ring-[#B45309]",
  waiting: "!bg-[#F59E0B] !text-[#1F2937] ring-1 ring-[#D97706]",
  locked: "!bg-[#EA580C] !text-white ring-1 ring-[#C2410C]",
  duplicate: "!bg-[#D97706] !text-white ring-1 ring-[#B45309]",
  aiDuplicate: "!bg-[#2563EB] !text-white ring-1 ring-[#1D4ED8]",
  review: "!bg-[#EA580C] !text-white ring-1 ring-[#C2410C]",
  valid: "!bg-[#059669] !text-white ring-1 ring-[#047857]",
  card: "!bg-[#0F766E] !text-white ring-1 ring-[#115E59]",
  period: "!bg-[#4F46E5] !text-white ring-1 ring-[#4338CA]",
  file: "!bg-[#334155] !text-white ring-1 ring-[#1E293B]",
} as const;

export type ImportMobileSource = (typeof IMPORT_MOBILE_SOURCE)[keyof typeof IMPORT_MOBILE_SOURCE];

export const IMPORT_TRIAGE_FILTERS = {
  ALL: "all",
  SELECTED: "selected",
  REVIEW: "review",
  DUPLICATES: "duplicates",
} as const;

/** Active / idle classes for `@ui/SegmentedTabs` thumbs (design tokens only). */
export const SEGMENTED_TAB_TONES = {
  brand: "bg-card text-primary-main shadow-card ring-1 ring-primary-main/20",
  income: "bg-income-soft text-income shadow-sm ring-1 ring-income/25",
  expense: "bg-expense-soft text-expense shadow-sm ring-1 ring-expense/25",
  inactive:
    "bg-transparent text-on-surface-variant hover:bg-surface-high/45 hover:text-brand-deep",
} as const;

export const DESIGN_SYSTEM_UI = {
  EMPTY_TABLE: "No rows to display",
  LOADING_ROWS: "Loading…",
  SELECT_ALL_ROWS: "Select all rows",
  SELECT_ROW: "Select row",
  SORT_ASC: "Sort ascending",
  SORT_DESC: "Sort descending",
  SORT_CLEAR: "Clear sort",
  PERIOD_MONTH: "Month",
  PERIOD_YEAR: "Year",
  PERIOD_RANGE_START: "Start date",
  PERIOD_RANGE_END: "End date",
  HOW_AM_I_DOING: "How am I doing this period?",
  ANALYTICS_BOARD_KEY_METRICS: "Key metrics",
  ANALYTICS_BOARD_PACE: "Pace & ratios",
  ANALYTICS_BOARD_TRENDS: "Trends & comparison",
  ANALYTICS_BOARD_COMPOSITION: "Composition & alerts",
  ANALYTICS_FILTER_ACTIVE: "Showing results for “{query}”",
  SUMMARY_STRIP: "Period summary",
  RECENT_ACTIVITY: "Recent activity",
  DESKTOP_LEDGER: "Ledger",
  IMPORT_STATEMENT_SHORT: "Import",
  UNTITLED_TRANSACTION: "Untitled",
  UNCATEGORIZED: "Uncategorized",
  CONNECTED_STATUS: "Connected",
  DISCONNECTED_STATUS: "Not connected",
  CHART_LOADING: "Loading chart…",
  IMPORT_PANEL_LOADING: "Loading import tools…",
  GMAIL_PANEL_LOADING: "Loading Gmail sync…",
  DATE_PICKER_LOADING: "Loading date picker…",
  TRANSACTION_ROW_ARIA: "{title}, {type}, {amount}",
  FILTERS_TOGGLE: "Filters",
  FILTERS_SHOW: "Show category filters",
  FILTERS_HIDE: "Hide category filters",
  OPEN_NAV_MENU: "Open navigation menu",
  CLOSE_NAV_MENU: "Close navigation menu",
  MORE_NAV: "More",
  SKIP_TO_MAIN_CONTENT: "Skip to main content",
  PRIMARY_NAVIGATION: "Primary navigation",
  MOBILE_NAVIGATION: "Mobile navigation",
  PLANNING_AND_OBLIGATIONS: "Planning & obligations",
  SURPLUS_BADGE: "Period surplus",
  DEFICIT_BADGE: "Period deficit",
  SAVINGS_RATE_PILL: "{rate}% saved",
  NO_BUDGET_CONFIGURED_HINT: "Set a monthly budget to track your spending pace against a target.",
  SET_UP_BUDGET: "Set budget",
  DENSITY_LABEL: "Row density",
  DENSITY_COMPACT_LABEL: "Compact",
  DENSITY_COMFORTABLE_LABEL: "Comfortable",
  FILTERED_SUMMARY: "{count} shown · Net {net}",
  LEDGER_PAYMENT_HEADER: "Payment",
  LEDGER_TAGS_HEADER: "Details",
  SHOW_PASSWORD: "Show password",
  HIDE_PASSWORD: "Hide password",
  IMPORT_FILTER_ALL: "All",
  IMPORT_FILTER_SELECTED: "Selected",
  IMPORT_FILTER_REVIEW: "Needs review",
  IMPORT_FILTER_DUPLICATES: "Duplicates",
  IMPORT_FILTER_ARIA: "Filter staged transactions",
  IMPORT_FILTER_EMPTY: "No staged transactions match this filter.",
  IMPORT_SELECTED_SUMMARY: "Selected ({count})",
  DISMISS_SUMMARY: "Dismiss sync summary",
  IMPORTED_BADGE: "Imported",
  NET_BALANCE_EQUATION: "Income minus expenses · {period}",
  /** Mobile hero caption — period lives in PeriodShiftPill, not duplicated here. */
  NET_BALANCE_EQUATION_SHORT: "Income minus expenses",
  /** In-page tab sections (Analytics, nested blocks) — quieter than page `title`. */
  SECTION_QUIET_TITLE_CLASS:
    "!text-sm !font-medium !normal-case !tracking-normal text-brand-deep",
  SAFE_TO_SPEND_FORMULA: "Income − spent − bills due − goal pace",
  SAFE_TO_SPEND_OVERCOMMITTED: "Overcommitted by {amount}",
  SAFE_TO_SPEND_DAILY_PACE: "≈ {daily} / day · {daysLeft}",
  SAFE_TO_SPEND_OVERCOMMITTED_HINT: "Review bills and budgets · {daysLeft}",
  SAFE_TO_SPEND_END_OF_MONTH: "End of month — review upcoming bills and goals",
  SAFE_TO_SPEND_DAYS_LEFT: "{count} days left this month",
  MONTH_PACING: "Day {elapsed} of {total} ({pct}% of month)",
  CHARTS_PREVIEW_AFTER_FIRST_TX: "Spending trends and category breakdowns appear after your first transaction or import.",
  DASHBOARD_MONTHLY_TREND: "Monthly trend",
  DASHBOARD_CATEGORY_BREAKDOWN: "Category breakdown",
  CHART_TOTAL_SPENT: "Total spent",
  GETTING_STARTED_TITLE: "Getting started",
  GETTING_STARTED_DISMISS: "Dismiss checklist",
  GETTING_STARTED_STEP_ACCOUNT: "Account ready",
  GETTING_STARTED_STEP_TRANSACTIONS: "Import or add your first transaction",
  GETTING_STARTED_STEP_BUDGET: "Set a monthly spending target",
  GETTING_STARTED_STEP_BILL: "Add an upcoming bill reminder",
  GETTING_STARTED_CONNECT_GMAIL: "Connect Gmail",
  GETTING_STARTED_UPLOAD: "Upload statement",
  GETTING_STARTED_ADD_MANUAL: "Add manually",
  GETTING_STARTED_SET_BUDGET: "Set budget",
  GETTING_STARTED_ADD_BILL: "Add bill",
  ADD_BILL_REMINDER: "Add bill reminder",
  CREATE_FIRST_BUDGET: "Create first budget",
  ADD_RECURRING_CTA: "Add recurring",
  CALENDAR_VIEW_SHORT: "Calendar",
  CLOSE_SHEET: "Close",
  PROFILE_SECURITY_HINT: "PIN, biometric & privacy",
  PROFILE_NOTIFICATIONS_HINT: "Push & email alerts",
  PROFILE_LOCALE_ENGLISH: "English",
  PROFILE_BILL_REMINDERS_CHIP: "{count} bill reminders",
  PROFILE_ADMIN_CHIP: "Admin",
  PROFILE_CONNECTED_EMAIL: "Signed in as {email}",
} as const;

// Timeout Values (in milliseconds)
export const TIMEOUTS = {
  TOAST_SUCCESS: 3000,
  TOAST_ERROR: 5000,
  TOAST_WARNING: 4000,
  TOAST_INFO: 3000,
  TOAST_DETAILS: 8000,
  IMPORT_SUCCESS: 5000,
  SEARCH_DEBOUNCE: 180,
  SUCCESS_FLASH: 650,
};

// Percentage Thresholds
/** Quick-deposit chip amounts on Goals cards (INR). */
export const GOAL_QUICK_DEPOSIT_AMOUNTS = [500, 1_000, 5_000] as const;

export const PERCENTAGE_THRESHOLDS = {
  MAX: 100,
  WARNING: 80,
  MIN: 0,
};

/**
 * Client-side estimated progress for long ops without streaming server %.
 * Eases toward CAP while busy, then snaps to MAX on completion.
 */
export const ESTIMATED_PROGRESS = {
  TICK_MS: 450,
  START_PERCENT: 4,
  CAP_PERCENT: 90,
  COMPLETE_HOLD_MS: 600,
  /** Fraction of remaining distance advanced each tick (eases toward cap). */
  EASE_FACTOR: 0.12,
  MIN_STEP: 1,
} as const;

/** Staged labels for statement parse progress (estimated client %). */
export const IMPORT_PROGRESS_STAGES = [
  { until: 25, label: "Reading file…" },
  { until: 55, label: "Extracting transactions…" },
  { until: 80, label: "Categorizing with AI…" },
  { until: 90, label: "Preparing review…" },
  { until: 100, label: "Ready for review" },
] as const;

// Date/Time Constants
export const DATE_CONSTANTS = {
  MILLISECONDS_PER_DAY: 1000 * 60 * 60 * 24,
  MONTHS_PER_YEAR: 12,
  DEFAULT_REMINDER_DAYS: 3,
  MAX_REMINDER_DAYS: 30,
  /** Window used by Bills sticky summary / Pay Selected. */
  BILLS_DUE_WINDOW_DAYS: 7,
  /** Local hour (0–23) when “Good morning” ends (exclusive). */
  GREETING_MORNING_END_HOUR: 12,
  /** Local hour (0–23) when “Good afternoon” ends (exclusive). */
  GREETING_AFTERNOON_END_HOUR: 17,
};

// Number Formatting
export const NUMBER_FORMAT = {
  DECIMAL_PLACES: 2,
  STEP_VALUE: 0.01,
  MIN_YEAR: 2020,
  MAX_YEAR: 2100,
  MIN_MONTH: 1,
  MAX_MONTH: 12,
};

/**
 * Primary UI text — JetBrains Mono (`--font-sans`, Tailwind `font-sans`).
 * CSS: `--font-sans`. Use for labels, body copy, nav, and chart legends (non-amount).
 */
export const FONT_SANS = {
  CSS_VAR: "--font-sans",
  CLASS: "font-sans",
  STACK: '"JetBrains Mono", ui-monospace, "Cascadia Code", Menlo, monospace',
} as const;

/**
 * Financial numeric typography — Geist with tabular lining figures (CRED-style, not mono).
 * CSS: `--font-numeric` + utilities in `globals.css` (`font-numeric`, `font-amount`, `text-display-balance`).
 * Tailwind: `font-numeric`. Pair with `useCurrencyFormatter()` class helpers on amount nodes.
 */
export const FONT_NUMERIC = {
  /** CSS custom property name (without `var()`). */
  CSS_VAR: "--font-numeric",
  /** General numeric wrapper (KPIs, inline totals, chart-adjacent text). */
  CLASS: "font-numeric",
  /** Transaction rows, tables, compact balances. */
  CLASS_AMOUNT: "font-amount",
  /** Hero balances / dashboard headline figures. */
  CLASS_DISPLAY: "text-display-balance",
  /** Stack string for Recharts / inline style / MUI when classes are unavailable. */
  STACK: '"Geist", ui-sans-serif, system-ui, sans-serif',
} as const;

// Currency Formatting Options
export const CURRENCY_FORMAT_OPTIONS = {
  STANDARD: {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  },
};

// Currency Formatting Thresholds
export const CURRENCY_THRESHOLDS = {
  MILLION: 1000000,
  THOUSAND: 1000,
};

// Default Values
export const DEFAULT_VALUES = {
  AMOUNT: 0,
  BALANCE: 0,
  DATE_TIMESTAMP: 0,
  EMPTY_STRING: "",
};

/**
 * Hard-mapped personal UPI payees → expense categories.
 * Matchers are case-insensitive substrings; keep Naim vs Sameer distinct
 * (never match on "MOHAMMAD" alone).
 */
export const KNOWN_UPI_PAYEE_OVERRIDES = [
  {
    label: "Mohammad Naim",
    category: EXPENSE_CATEGORIES.GROCERIES,
    matchers: ["mohammad.naim1", "mohammad naim", "mohammad n/", "naim"],
  },
  {
    label: "Mohammad Sameer",
    category: EXPENSE_CATEGORIES.HOME_EXPENSE,
    matchers: ["9013411448@axl", "mohammad sameer", "mohammad s/", "sameer"],
  },
] as const;

// Category Detection Patterns
export const CATEGORY_PATTERNS = {
  INCOME: {
    [INCOME_CATEGORIES.SALARY]: ["salary", "payroll", "wage", "pay", "compensation", "income"],
    [INCOME_CATEGORIES.FREELANCE]: ["freelance", "consulting", "contract", "gig", "project"],
    [INCOME_CATEGORIES.INVESTMENT]: [
      "investment",
      "dividend",
      "interest",
      "return",
      "profit",
      "capital gain",
      "ppf",
      "public provident fund",
      "provident fund",
      "trf frm sb",
      "trf from sb",
      "transfer from sb",
      "transfer from savings",
    ],
    [INCOME_CATEGORIES.RENTAL]: ["rent", "rental", "lease", "property income"],
    [INCOME_CATEGORIES.BONUS]: ["bonus", "incentive", "reward", "commission"],
    [INCOME_CATEGORIES.BUSINESS]: ["business", "sale", "revenue", "income from business"],
  },
  EXPENSE: {
    [EXPENSE_CATEGORIES.GROCERIES]: ["grocery", "supermarket", "food", "vegetable", "mart", "store", "provision"],
    [EXPENSE_CATEGORIES.HOUSING]: ["rent", "housing", "mortgage", "emi", "home loan", "maintenance"],
    [EXPENSE_CATEGORIES.TRANSPORTATION]: [
      "fuel",
      "petrol",
      "diesel",
      "uber",
      "ola",
      "taxi",
      "transport",
      "metro",
      "bus",
      "train",
      "flight",
      "travel",
    ],
    [EXPENSE_CATEGORIES.DINING]: ["restaurant", "dining", "cafe", "food delivery", "zomato", "swiggy", "hotel"],
    [EXPENSE_CATEGORIES.UTILITIES]: [
      "electricity",
      "water",
      "gas",
      "utility",
      "bill",
      "phone",
      "mobile",
      "internet",
      "broadband",
    ],
    [EXPENSE_CATEGORIES.HEALTHCARE]: ["medical", "hospital", "pharmacy", "health", "doctor", "medicine", "clinic"],
    [EXPENSE_CATEGORIES.EDUCATION]: ["education", "school", "tuition", "college", "course", "fee"],
    [EXPENSE_CATEGORIES.SHOPPING]: ["shopping", "mall", "store", "amazon", "flipkart", "purchase", "buy"],
    [EXPENSE_CATEGORIES.ENTERTAINMENT]: ["entertainment", "movie", "netflix", "streaming", "spotify", "game", "cinema"],
    [EXPENSE_CATEGORIES.INSURANCE]: ["insurance", "premium", "policy"],
    [EXPENSE_CATEGORIES.SUBSCRIPTIONS]: ["subscription", "membership", "recurring", "auto-debit"],
    [EXPENSE_CATEGORIES.TRAVEL]: ["travel", "vacation", "trip", "hotel booking", "booking"],
    [EXPENSE_CATEGORIES.PERSONAL_CARE]: ["salon", "spa", "beauty", "gym", "fitness"],
    [EXPENSE_CATEGORIES.GIFTS]: ["gift", "donation", "charity"],
    [EXPENSE_CATEGORIES.BONDS]: ["bonds", "bond", "government bond", "corporate bond"],
    [EXPENSE_CATEGORIES.ELSS]: ["elss", "equity linked savings scheme", "tax saving mutual fund"],
    [EXPENSE_CATEGORIES.ETF]: ["etf", "exchange traded fund", "index fund"],
    [EXPENSE_CATEGORIES.INVESTMENTS]: [
      "investment",
      "invest",
      "portfolio",
      "asset",
      "capital",
      "ppf",
      "public provident fund",
      "provident fund",
      "trf frm sb",
      "trf from sb",
      "transfer from sb",
      "transfer from savings",
    ],
    [EXPENSE_CATEGORIES.LOAN_PAYMENTS]: [
      "loan",
      "emi",
      "loan payment",
      "installment",
      "repayment",
      "personal loan",
      "car loan",
      "education loan",
      "ach/bd",
      "bankloan",
      "bank loan",
      "tatacapitalhousingfi",
      "tata capital housing",
    ],
    [EXPENSE_CATEGORIES.MISC_EXPENSES]: ["misc", "miscellaneous", "other expense", "various"],
    [EXPENSE_CATEGORIES.MUTUAL_FUNDS]: ["mutual fund", "mf", "sip", "equity fund", "debt fund", "hybrid fund"],
    [EXPENSE_CATEGORIES.NPS]: ["nps", "national pension scheme", "pension"],
    [EXPENSE_CATEGORIES.PPF]: [
      "ppf",
      "public provident fund",
      "provident fund",
      "trf frm sb",
      "trf from sb",
      "transfer from sb",
      "transfer from savings",
    ],
    [EXPENSE_CATEGORIES.REIT]: ["reit", "real estate investment trust"],
    [EXPENSE_CATEGORIES.SIP]: ["sip", "systematic investment plan", "mutual fund sip"],
    [EXPENSE_CATEGORIES.CREDIT_CARD]: [
      "credit card",
      "cred",
      "paidviacred",
      "dreampurse",
      "mmt/imps",
      "paid via cred",
      "wallet to card",
      "american e",
      "amercian e",
      "standardc",
      "american express",
      "standard chartered",
      "amexcard",
      "amex card pay",
      "amex card",
      "bil/onl",
    ],
  },
  INVESTMENTS: {
    [INVESTMENT_CATEGORIES.STOCKS]: ["stock", "stocks", "equity", "equities"],
  },
  [INVESTMENT_CATEGORIES.BONDS]: ["bond", "bonds", "government bond", "corporate bond"],
  [INVESTMENT_CATEGORIES.MUTUAL_FUNDS]: ["mutual fund", "mf", "sip", "equity fund", "debt fund", "hybrid fund"],
  [INVESTMENT_CATEGORIES.ETF]: ["etf", "exchange traded fund", "index fund"],
  [INVESTMENT_CATEGORIES.REITS]: ["reit", "real estate investment trust"],
  [INVESTMENT_CATEGORIES.P2P]: ["p2p", "peer to peer lending", "peer to peer"],
  [INVESTMENT_CATEGORIES.CRYPTO]: [
    "crypto",
    "bitcoin",
    "ethereum",
    "ripple",
    "litecoin",
    "bitcoin cash",
    "ethereum classic",
    "litecoin",
    "bitcoin cash",
    "ethereum classic",
  ],
  [INVESTMENT_CATEGORIES.PPF]: [
    "ppf",
    "public provident fund",
    "provident fund",
    "trf frm sb",
    "trf from sb",
    "transfer from sb",
    "transfer from savings",
  ],
};

// Bank Statement Column Mapping Patterns
export const COLUMN_MAPPING_PATTERNS = {
  SERIAL: ["serial", "s.no", "sr no", "sno", "sl no", "sl. no", "sr.", "no.", "number"],
  DATE: ["date", "transaction date", "txn date", "value date", "posting date", "transaction_date", "txn_date"],
  MODE: ["mode", "transaction mode", "payment mode", "payment_method", "transaction_mode", "method"],
  DESCRIPTION: [
    "description",
    "narration",
    "details",
    "particular",
    "particulars",
    "remark",
    "transaction remark",
    "transaction_remark",
    "narration/particulars",
    "transaction details",
    "particulars", // Explicitly added for better matching
  ],
  DEPOSITS: ["deposit", "deposits", "credit", "cr", "credit amount", "deposit amount", "amount (cr)", "amount(cr)"],
  WITHDRAW: [
    "withdraw",
    "withdrawal",
    "withdrawals",
    "debit",
    "dr",
    "debit amount",
    "withdrawal amount",
    "amount (dr)",
    "amount(dr)",
  ],
  AMOUNT: ["amount", "transaction amount", "amount(inr)", "amount (inr)", "amount(inr)", "transaction_amount"],
  BALANCE: ["balance", "closing balance", "running balance", "available balance", "balance amount"],
  TYPE: ["type", "debit/credit", "dr/cr", "cr/dr", "transaction type", "credit/debit"],
};

export * from "./cred";
export * from "./gmail";
export * from "./importStream";
export * from "./paymentModeSignals";
