import { API_STREAM, ERROR_MESSAGES } from "@constants";

export type SseSend = (event: string, data: unknown) => void;

export function wantsEventStream(request: Request): boolean {
  const accept = request.headers.get("accept") || "";
  const flag = request.headers.get(API_STREAM.HEADER) || "";
  return accept.includes(API_STREAM.ACCEPT) || flag === "1";
}

/** Headers that opt a fetch into SSE while still accepting JSON from older servers. */
export function streamApiHeaders(): Record<string, string> {
  return {
    Accept: `${API_STREAM.ACCEPT}, application/json`,
    [API_STREAM.HEADER]: "1",
  };
}

function encodeSse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export function sseResponse(
  run: (send: SseSend) => Promise<void>,
  signal?: AbortSignal,
): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const close = () => {
        if (closed) return;
        closed = true;
        controller.close();
      };
      const send: SseSend = (event, data) => {
        if (closed) return;
        controller.enqueue(encoder.encode(encodeSse(event, data)));
      };
      const heartbeat = setInterval(() => {
        if (closed) return;
        controller.enqueue(encoder.encode(`: ping\n\n`));
      }, API_STREAM.HEARTBEAT_MS);

      const onAbort = () => {
        clearInterval(heartbeat);
        close();
      };
      signal?.addEventListener("abort", onAbort, { once: true });

      try {
        await run(send);
      } catch {
        send(API_STREAM.EVENT_ERROR, {
          error: ERROR_MESSAGES.REQUEST_FAILED,
          status: 500,
        });
      } finally {
        clearInterval(heartbeat);
        signal?.removeEventListener("abort", onAbort);
        close();
      }
    },
    cancel() {
      // Consumer disconnected; start() finally still clears the heartbeat.
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": `${API_STREAM.ACCEPT}; charset=utf-8`,
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

async function emitJsonResult(send: SseSend, response: Response): Promise<void> {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    send(API_STREAM.EVENT_ERROR, {
      ...(payload && typeof payload === "object" ? payload : {}),
      status: response.status,
    });
    return;
  }
  send(API_STREAM.EVENT_RESULT, payload);
}

/**
 * JSON by default. When the client asks for SSE, keep the connection alive
 * with progress + heartbeats, then emit the same payload the JSON handler returns.
 */
export async function respondJsonOrSse(
  request: Request,
  handler: (sendProgress?: (data: unknown) => void) => Promise<Response>,
  progressStage: string,
): Promise<Response> {
  if (!wantsEventStream(request)) {
    return handler();
  }

  return sseResponse(async (send) => {
    send(API_STREAM.EVENT_PROGRESS, { stage: progressStage });
    const response = await handler((data) => send(API_STREAM.EVENT_PROGRESS, data));
    await emitJsonResult(send, response);
  }, request.signal);
}

export class StreamApiError extends Error {
  status: number;
  code?: string;
  payload: unknown;

  constructor(message: string, status: number, payload: unknown, code?: string) {
    super(message);
    this.name = "StreamApiError";
    this.status = status;
    this.payload = payload;
    this.code = code;
  }
}

export async function readApiJsonOrSse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes(API_STREAM.ACCEPT)) {
    return (await response.json()) as T;
  }

  const text = await response.text();
  const blocks = text.split("\n\n");
  let result: T | undefined;
  let errorPayload: { error?: string; code?: string; status?: number } | undefined;

  for (const block of blocks) {
    const lines = block.split("\n");
    const event = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
    const dataLine = lines.find((line) => line.startsWith("data:"))?.slice(5).trim();
    if (!dataLine) continue;
    const payload = JSON.parse(dataLine) as T & { error?: string; code?: string; status?: number };
    if (event === API_STREAM.EVENT_RESULT) result = payload;
    if (event === API_STREAM.EVENT_ERROR) errorPayload = payload;
  }

  if (errorPayload) {
    throw new StreamApiError(
      errorPayload.error || ERROR_MESSAGES.REQUEST_FAILED,
      errorPayload.status ?? 500,
      errorPayload,
      errorPayload.code,
    );
  }
  if (result === undefined) {
    throw new StreamApiError(ERROR_MESSAGES.REQUEST_FAILED, 500, null);
  }
  return result;
}
