import { google, type tagmanager_v2 } from "googleapis";
import { getAuthClient } from "./auth.js";

let cachedApi: tagmanager_v2.Tagmanager | null = null;

export async function getTagManager(): Promise<tagmanager_v2.Tagmanager> {
  if (cachedApi) return cachedApi;
  const auth = await getAuthClient();
  cachedApi = google.tagmanager({ version: "v2", auth });
  return cachedApi;
}

/**
 * Exponential backoff with jitter for 429 / 503 responses.
 * GTM API quota is ~25 req/sec/project.
 */
export async function withBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 5,
): Promise<T> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      const status = (err as { code?: number }).code;
      if ((status === 429 || status === 503) && attempt < maxRetries) {
        const baseMs = Math.pow(2, attempt) * 500;
        const jitter = Math.random() * baseMs;
        await new Promise((r) => setTimeout(r, baseMs + jitter));
        continue;
      }
      throw err;
    }
  }
  throw new Error("withBackoff: unreachable");
}
