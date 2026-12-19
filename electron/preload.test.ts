import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

describe("Electron preload menu listener", () => {
  it("removes the exact listener registered by the subscription", () => {
    const ipcRenderer = {
      on: vi.fn(),
      removeListener: vi.fn(),
    };
    let exposedApi:
      | { onMenuAction: (callback: (action: string) => void) => () => void }
      | undefined;

    const source = readFileSync(new URL("./preload.js", import.meta.url), "utf8");
    runInNewContext(source, {
      require: () => ({
        contextBridge: {
          exposeInMainWorld: (_name: string, api: typeof exposedApi) => {
            exposedApi = api as typeof exposedApi;
          },
        },
        ipcRenderer,
      }),
    });

    if (!exposedApi) throw new Error("Preload did not expose the Electron API");

    const callback = vi.fn();
    const unsubscribe = exposedApi.onMenuAction(callback);
    const [channel, listener] = ipcRenderer.on.mock.calls[0] as [
      string,
      (event: unknown, action: string) => void,
    ];

    listener({}, "export");
    expect(channel).toBe("menu-action");
    expect(callback).toHaveBeenCalledWith("export");

    unsubscribe();
    expect(ipcRenderer.removeListener).toHaveBeenCalledWith(channel, listener);
  });
});
