import { createSign } from "node:crypto";

import { FIREBASE_ADMIN_ENV } from "@constants/admin";

export interface VertexConfig {
  projectId: string;
  location: string;
  clientEmail: string;
  privateKey: string;
}

type VertexTokenCache = {
  token: string;
  expiresAtMs: number;
  cacheKey: string;
};

const globalForVertex = globalThis as typeof globalThis & {
  __budgetyVertexTokenCache?: VertexTokenCache | null;
  __budgetyVertexTokenInflight?: Promise<string> | null;
};

function resolvePrivateKey(raw?: string): string | null {
  if (!raw?.trim()) return null;
  return raw.trim().replace(/^["']|["']$/g, "").replace(/\\n/g, "\n");
}

/**
 * Resolve Google Cloud Vertex AI configuration from env vars.
 * Reuses Firebase Admin service account credentials when VERTEX_AI_* overrides are absent.
 * Set `VERTEX_AI_ENABLED=false` to force Google AI Studio API-key mode.
 */
export function resolveVertexConfig(): VertexConfig | null {
  if (process.env.VERTEX_AI_ENABLED?.trim().toLowerCase() === "false") {
    return null;
  }

  const projectId =
    process.env.VERTEX_AI_PROJECT_ID?.trim() ||
    process.env[FIREBASE_ADMIN_ENV.PROJECT_ID]?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    "";
  const clientEmail =
    process.env.VERTEX_AI_CLIENT_EMAIL?.trim() ||
    process.env[FIREBASE_ADMIN_ENV.CLIENT_EMAIL]?.trim() ||
    "";
  const privateKey =
    resolvePrivateKey(process.env.VERTEX_AI_PRIVATE_KEY) ||
    resolvePrivateKey(process.env[FIREBASE_ADMIN_ENV.PRIVATE_KEY]) ||
    "";
  const location = process.env.VERTEX_AI_LOCATION?.trim() || "global";

  if (!projectId || !clientEmail || !privateKey) {
    return null;
  }

  return { projectId, location, clientEmail, privateKey };
}

export function isVertexAiConfigured(): boolean {
  return Boolean(resolveVertexConfig());
}

export function buildVertexGenerateUrl(config: VertexConfig, model: string): string {
  const host =
    config.location === "global"
      ? "aiplatform.googleapis.com"
      : `${config.location}-aiplatform.googleapis.com`;
  return `https://${host}/v1/projects/${encodeURIComponent(config.projectId)}/locations/${encodeURIComponent(config.location)}/publishers/google/models/${encodeURIComponent(model)}:generateContent`;
}

function base64Url(input: object): string {
  return Buffer.from(JSON.stringify(input)).toString("base64url");
}

/**
 * Mint (and cache for ~55m) a Google Cloud OAuth2 access token using a service account JWT.
 * Zero extra dependencies — uses Node built-in `node:crypto`.
 */
export async function getVertexAccessToken(config: VertexConfig): Promise<string> {
  const cacheKey = `${config.projectId}:${config.clientEmail}`;
  const cached = globalForVertex.__budgetyVertexTokenCache;
  if (cached && cached.cacheKey === cacheKey && cached.expiresAtMs > Date.now() + 60_000) {
    return cached.token;
  }
  if (globalForVertex.__budgetyVertexTokenInflight) {
    return globalForVertex.__budgetyVertexTokenInflight;
  }

  const job = (async () => {
    const now = Math.floor(Date.now() / 1000);
    const header = base64Url({ alg: "RS256", typ: "JWT" });
    const claim = base64Url({
      iss: config.clientEmail,
      scope: "https://www.googleapis.com/auth/cloud-platform",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    });
    const unsigned = `${header}.${claim}`;
    const signer = createSign("RSA-SHA256");
    signer.update(unsigned);
    const assertion = `${unsigned}.${signer.sign(config.privateKey, "base64url")}`;

    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
    });

    if (!res.ok) {
      throw new Error(`VERTEX_OAUTH_FAILED_${res.status}`);
    }

    const data = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) {
      throw new Error("VERTEX_OAUTH_NO_TOKEN");
    }

    globalForVertex.__budgetyVertexTokenCache = {
      token: data.access_token,
      expiresAtMs: Date.now() + (data.expires_in ?? 3600) * 1000,
      cacheKey,
    };
    return data.access_token;
  })();

  globalForVertex.__budgetyVertexTokenInflight = job;
  try {
    return await job;
  } finally {
    globalForVertex.__budgetyVertexTokenInflight = null;
  }
}

export function __resetVertexTokenCacheForTests(): void {
  globalForVertex.__budgetyVertexTokenCache = null;
  globalForVertex.__budgetyVertexTokenInflight = null;
}
