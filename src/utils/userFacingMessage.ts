import { ERROR_MESSAGES, UI_TEXT } from "@constants";

import { GMAIL_ERROR_MESSAGES, GMAIL_UI_TEXT } from "@constants/gmail";

/** True in local dev; false in production builds and most tests. */
export function isDevEnvironment(): boolean {
  return process.env.NODE_ENV === "development";
}

export function pickUserFacingMessage(devMessage: string, productionMessage: string): string {
  return isDevEnvironment() ? devMessage : productionMessage;
}

export function apiHttpStatusUserMessage(status: number, devFallback: string): string {
  if (status === 404) {
    return pickUserFacingMessage(ERROR_MESSAGES.API_NOT_FOUND, ERROR_MESSAGES.API_NOT_FOUND_USER);
  }
  if (status === 500) {
    return pickUserFacingMessage(ERROR_MESSAGES.API_INTERNAL_ERROR, ERROR_MESSAGES.API_INTERNAL_ERROR_USER);
  }
  return devFallback;
}

export function importFirestoreBlockedUserMessage(): string {
  return pickUserFacingMessage(ERROR_MESSAGES.IMPORT_FIRESTORE_BLOCKED, ERROR_MESSAGES.IMPORT_FIRESTORE_BLOCKED_USER);
}

export function authNotConfiguredUserMessage(): string {
  return pickUserFacingMessage(UI_TEXT.AUTH_ERROR_NOT_CONFIGURED, UI_TEXT.AUTH_ERROR_NOT_CONFIGURED_USER);
}

export function gmailOAuthNotConfiguredUserMessage(): string {
  return pickUserFacingMessage(
    GMAIL_ERROR_MESSAGES.OAUTH_NOT_CONFIGURED,
    GMAIL_UI_TEXT.OAUTH_NOT_CONFIGURED_USER,
  );
}

export function gmailOAuthNotConfiguredHint(): string {
  return pickUserFacingMessage(GMAIL_UI_TEXT.OAUTH_NOT_CONFIGURED_HINT, GMAIL_UI_TEXT.OAUTH_NOT_CONFIGURED_USER);
}