import { runInNewContext } from "node:vm";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

interface MockRequest {
  url: string;
  method: string;
  mode: string;
  destination: string;
}

interface MockWorkerEvent {
  request?: MockRequest;
  respondWith?: (response: Promise<Response>) => void;
}

type WorkerListener = (event: MockWorkerEvent) => void;

const requestUrl = (request: string | MockRequest): string =>
  typeof request === "string" ? request : request.url;

const loadServiceWorker = (fetcher: (request: MockRequest) => Promise<Response>) => {
  const listeners = new Map<string, WorkerListener>();
  const entries = new Map<string, Response>();
  const cache = {
    addAll: vi.fn(async () => {}),
    match: vi.fn(async (request: string | MockRequest) =>
      entries.get(requestUrl(request))
    ),
    put: vi.fn(async (request: string | MockRequest, response: Response) => {
      entries.set(requestUrl(request), response);
    }),
  };
  const caches = {
    open: vi.fn(async () => cache),
    keys: vi.fn(async () => []),
    delete: vi.fn(async () => true),
    match: cache.match,
  };
  const self = {
    registration: { scope: "https://todo.example/" },
    location: { origin: "https://todo.example" },
    clients: { claim: vi.fn() },
    skipWaiting: vi.fn(),
    addEventListener: (type: string, listener: WorkerListener) => {
      listeners.set(type, listener);
    },
  };
  const source = readFileSync(new URL("./sw.js", import.meta.url), "utf8");

  runInNewContext(source, { self, caches, fetch: fetcher, URL, Set, Response });

  return { listeners, entries, cache };
};

const requestWith = (
  url: string,
  { mode = "no-cors", destination = "script" } = {}
): MockRequest => ({
  url,
  method: "GET",
  mode,
  destination,
});

const respondToFetch = async (
  listener: WorkerListener,
  request: MockRequest
): Promise<Response> => {
  let responsePromise: Promise<Response> | undefined;
  listener({
    request,
    respondWith: (response) => {
      responsePromise = response;
    },
  });
  if (!responsePromise) throw new Error("Fetch request was not handled");
  return responsePromise;
};

describe("service worker cache strategy", () => {
  it("uses the network first for navigations and refreshes the shell cache", async () => {
    const fetcher = vi.fn(async () => new Response("fresh app shell"));
    const { listeners, cache } = loadServiceWorker(fetcher);
    const response = await respondToFetch(
      listeners.get("fetch")!,
      requestWith("https://todo.example/tasks", { mode: "navigate", destination: "" })
    );

    expect(await response.text()).toBe("fresh app shell");
    expect(fetcher).toHaveBeenCalledOnce();
    expect(cache.put).toHaveBeenCalledWith(
      "https://todo.example/index.html",
      expect.any(Response)
    );
  });

  it("falls back to the cached app shell when navigation is offline", async () => {
    const fetcher = vi.fn(async () => {
      throw new Error("offline");
    });
    const { listeners, entries } = loadServiceWorker(fetcher);
    entries.set("https://todo.example/index.html", new Response("cached app shell"));

    const response = await respondToFetch(
      listeners.get("fetch")!,
      requestWith("https://todo.example/tasks", { mode: "navigate", destination: "" })
    );

    expect(await response.text()).toBe("cached app shell");
  });

  it("uses cache-first for versioned JavaScript and CSS assets", async () => {
    const fetcher = vi.fn(async () => new Response("network asset"));
    const { listeners, entries } = loadServiceWorker(fetcher);
    entries.set(
      "https://todo.example/assets/index-Ab12Cd34.js",
      new Response("cached asset")
    );

    const response = await respondToFetch(
      listeners.get("fetch")!,
      requestWith("https://todo.example/assets/index-Ab12Cd34.js")
    );

    expect(await response.text()).toBe("cached asset");
    expect(fetcher).not.toHaveBeenCalled();
  });
});
