import { NextResponse } from "next/server";

import { GMAIL_ENDPOINTS, GMAIL_ERROR_MESSAGES } from "@constants";

import { APP_ROUTES } from "@constants/routes";

import { exchangeCodeForTokens, parseSafeOAuthRedirectUri, resolveRedirectUri } from "@/lib/gmail/googleAuth";
import { verifyOAuthState } from "@/lib/gmail/oauthState";
import { getStoredGmailAccount, GmailStorageError, saveGmailTokens } from "@/lib/gmail/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Prefer GOOGLE_REDIRECT_URI origin so post-OAuth redirects never follow a forged Host.
 * Fall back to loopback-resolved origin, then the known local default — never raw request.url alone.
 * parseSafeOAuthRedirectUri blocks userinfo tricks (`localhost:3000@evil.com` → evil.com).
 */
function trustedAppOrigin(request: Request): string {
  const envUri = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (envUri) {
    try {
      return parseSafeOAuthRedirectUri(envUri).origin;
    } catch {
      // Invalid / unsafe env URI — continue to safer fallbacks.
    }
  }
  try {
    return parseSafeOAuthRedirectUri(resolveRedirectUri(request)).origin;
  } catch {
    return parseSafeOAuthRedirectUri(GMAIL_ENDPOINTS.DEFAULT_REDIRECT_URI).origin;
  }
}

function importRedirect(request: Request, params: Record<string, string>): NextResponse {
  const url = new URL(APP_ROUTES.transactionsImport, trustedAppOrigin(request));
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return NextResponse.redirect(url);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  let redirectUri: string;
  try {
    redirectUri = resolveRedirectUri(request);
  } catch {
    return importRedirect(request, {
      gmail_error: GMAIL_ERROR_MESSAGES.OAUTH_REDIRECT_URI_REQUIRED,
    });
  }

  if (error || !code) {
    // Map only known Google error codes; never echo raw provider strings into the URL.
    return importRedirect(request, {
      gmail_error: GMAIL_ERROR_MESSAGES.OAUTH_CONNECT_FAILED,
    });
  }

  const userId = verifyOAuthState(state);
  if (!userId) {
    return importRedirect(request, {
      gmail_error: GMAIL_ERROR_MESSAGES.OAUTH_STATE_INVALID,
    });
  }

  try {
    const tokens = await exchangeCodeForTokens(code, redirectUri);

    let email: string | null = null;
    try {
      const userinfoRes = await fetch(GMAIL_ENDPOINTS.USERINFO, {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      if (userinfoRes.ok) {
        const userInfo = (await userinfoRes.json()) as { email?: string };
        email = userInfo.email || null;
      }
    } catch {
      // Non-fatal if userinfo fails
    }

    const existingAccount = await getStoredGmailAccount(userId);
    const refreshToken = tokens.refresh_token?.trim() || existingAccount?.refreshToken || "";
    if (!refreshToken) {
      return importRedirect(request, {
        gmail_error: GMAIL_ERROR_MESSAGES.OAUTH_CONNECT_FAILED,
      });
    }

    await saveGmailTokens(userId, {
      refreshToken,
      accessToken: tokens.access_token,
      expiresIn: tokens.expires_in,
      email,
    });

    return importRedirect(request, {
      gmail: "connected",
      email: email || "",
    });
  } catch (err) {
    if (err instanceof GmailStorageError) {
      return importRedirect(request, {
        gmail_error: err.message,
      });
    }
    return importRedirect(request, {
      gmail_error: GMAIL_ERROR_MESSAGES.OAUTH_CONNECT_FAILED,
    });
  }
}
