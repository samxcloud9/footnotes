/**
 * Production adapter: REST calls to the Footnotes backend. Endpoints are documented in
 * docs/API_CONTRACT.md. No credentials live here — the backend holds the model API key.
 * Base URL comes from VITE_API_BASE (defaults to same-origin "/api").
 */
import {
  AdapterError,
  type FootnotesAdapter,
  type EngineHealth,
} from "./adapter";
import type { ChatMessage } from "../types/domain";

export function createHttpAdapter(base = "/api"): FootnotesAdapter {
  const url = (p: string) => `${base.replace(/\/$/, "")}${p}`;

  let sessionPromise: Promise<string> | null = null;
  const session = () => {
    if (!sessionPromise)
      sessionPromise = (async () => {
        try {
          const existing = sessionStorage.getItem("footnotes.session.v1");
          if (existing) return existing;
        } catch {
          /* memory only */
        }
        const r = await fetch(url("/session"), { method: "POST" });
        if (!r.ok)
          throw new AdapterError(
            "Could not start a review session. Try again.",
            r.status,
          );
        const { session: id } = await r.json();
        try {
          sessionStorage.setItem("footnotes.session.v1", id);
        } catch {
          /* memory only */
        }
        return id as string;
      })().catch((e) => {
        sessionPromise = null;
        throw e;
      });
    return sessionPromise;
  };
  const clearSession = () => {
    sessionPromise = null;
    try {
      sessionStorage.removeItem("footnotes.session.v1");
      localStorage.removeItem("footnotes.sample.v1");
    } catch {
      /* */
    }
  };
  async function request(path: string, init?: RequestInit) {
    const id = await session();
    const res = await fetch(url(path), {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "X-Footnotes-Session": id,
        ...init?.headers,
      },
    });
    if (res.status === 401) clearSession();
    return res;
  }
  async function call<T>(path: string, init?: RequestInit): Promise<T> {
    let res: Response;
    try {
      res = await request(path, init);
    } catch {
      throw new AdapterError(
        "Can’t reach the Footnotes server. Check your connection and try again.",
        0,
        "unreachable",
      );
    }
    if (res.status === 204) return undefined as T;
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const code =
        body?.code ??
        (res.status === 503
          ? "missing-key"
          : res.status === 429
            ? "rate-limited"
            : res.status === 400
              ? "invalid"
              : "unknown");
      throw new AdapterError(
        body?.message ?? `Request failed (${res.status}).`,
        res.status,
        code,
      );
    }
    return body as T;
  }
  const json = (method: string, data?: unknown): RequestInit => ({
    method,
    body: data === undefined ? undefined : JSON.stringify(data),
  });

  return {
    health: () =>
      call<EngineHealth>("/health").catch(
        (e: AdapterError) =>
          ({
            ai: e.code === "missing-key" ? "missing-key" : "unreachable",
            message: e.message,
          }) as EngineHealth,
      ),
    getProfile: () => call("/profile"),
    saveProfile: (p) => call("/profile", json("PUT", p)),
    getBackup: () => call("/backup"),
    restoreBackup: (snapshot) => call("/backup", json("PUT", snapshot)),
    runAnalysis: () => call("/analyze", json("POST")),
    getYear: () => call("/year"),
    getInsights: () => call("/insights"),
    getPerceptionGaps: () => call("/gaps"),
    testBelief: (belief) => call("/gaps", json("POST", { belief })),
    submitCorrection: (input) =>
      call(
        `/insights/${encodeURIComponent(input.insightId)}/corrections`,
        json("POST", input),
      ),
    challengeInsight: (id, argument) =>
      call(
        `/insights/${encodeURIComponent(id)}/challenge`,
        json("POST", { argument }),
      ),

    async ask(history, question, onToken) {
      // Streams Server-Sent-Event style "data: {...}" lines if the server supports it; otherwise plain JSON.
      let res: Response;
      try {
        res = await request("/ask", {
          method: "POST",
          headers: { Accept: "application/json" },
          body: JSON.stringify({ history: history.slice(-20), question }),
        });
      } catch {
        throw new AdapterError(
          "Can’t reach the Footnotes server.",
          0,
          "unreachable",
        );
      }
      if (!res.ok) {
        const b = await res.json().catch(() => ({}));
        throw new AdapterError(
          b?.message ?? `The assistant could not answer (${res.status}).`,
          res.status,
          b?.code ?? (res.status === 503 ? "missing-key" : "unknown"),
        );
      }
      if (
        !res.headers.get("content-type")?.includes("text/event-stream") ||
        !res.body
      )
        return res.json() as Promise<ChatMessage>;
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let final: ChatMessage | null = null;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const evt = JSON.parse(line.slice(5).trim()) as {
            token?: string;
            message?: ChatMessage;
            error?: string;
          };
          if (evt.error) throw new AdapterError(evt.error);
          if (evt.token) onToken?.(evt.token);
          if (evt.message) final = evt.message;
        }
      }
      if (!final)
        throw new AdapterError("The answer was cut off. Please ask again.");
      return final;
    },

    getPlan: () => call("/plan"),
    generatePlan: (input) => call("/plan/generate", json("POST", input)),
    savePlan: (plan) => call("/plan", json("PUT", plan)),
    getStory: () => call("/story"),
    generateStory: (input) => call("/story/generate", json("POST", input)),
    saveStory: (story) => call("/story", json("PUT", story)),
    async exportStory(options) {
      const res = await request("/story/export", json("POST", options)).catch(
        () => null,
      );
      if (!res || !res.ok) {
        const b = await res?.json().catch(() => null);
        throw new AdapterError(
          b?.message || "Export failed. Nothing was shared.",
        );
      }
      const name =
        res.headers
          .get("content-disposition")
          ?.match(/filename="?([^"]+)"?/)?.[1] ?? "my-year-footnotes.md";
      return { blob: await res.blob(), filename: name };
    },

    listSources: () => call("/sources"),
    async uploadSource(file, onProgress) {
      if (file.size > 1_000_000)
        throw new AdapterError("Files must be 1 MB or smaller.");
      onProgress?.(0);
      const src = await call<import("../types/domain").Source>(
        "/sources",
        json("POST", { name: file.name, content: await file.text() }),
      );
      onProgress?.(100);
      return src;
    },
    updateSourcePermissions: (id, permissions) =>
      call(
        `/sources/${encodeURIComponent(id)}`,
        json("PATCH", { permissions }),
      ),
    removeSource: (id) =>
      call(`/sources/${encodeURIComponent(id)}`, json("DELETE")),
    getPrivacy: () => call("/privacy"),
    savePrivacy: (s) => call("/privacy", json("PUT", s)),
    deleteAllData: () => call("/data", json("DELETE")),
  };
}
