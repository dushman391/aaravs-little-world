import { describe, expect, it, vi } from "vitest";
import {
  setupServiceWorkerLifecycle,
  type ServiceWorkerStatus,
} from "./registerServiceWorker.ts";

function createFakeWorker(initialState = "installing") {
  const listeners = new Map<string, Array<() => void>>();
  return {
    state: initialState,
    postMessage: vi.fn(),
    addEventListener(type: string, listener: () => void) {
      const list = listeners.get(type) ?? [];
      list.push(listener);
      listeners.set(type, list);
    },
    setState(next: string) {
      this.state = next;
      for (const fn of listeners.get("statechange") ?? []) {
        fn();
      }
    },
  };
}

function createFakeWindow() {
  const listeners = new Map<string, Set<() => void>>();
  return {
    addEventListener(type: string, listener: () => void) {
      const set = listeners.get(type) ?? new Set();
      set.add(listener);
      listeners.set(type, set);
    },
    removeEventListener(type: string, listener: () => void) {
      listeners.get(type)?.delete(listener);
    },
    emit(type: string) {
      for (const fn of listeners.get(type) ?? []) {
        fn();
      }
    },
  };
}

describe("setupServiceWorkerLifecycle", () => {
  it("registers /sw.js with updateViaCache: none and does NOT activate waiting worker mid-session", async () => {
    const installing = createFakeWorker("installing");
    const regListeners = new Map<string, Array<() => void>>();
    const registration = {
      waiting: null as ReturnType<typeof createFakeWorker> | null,
      installing: installing as ReturnType<typeof createFakeWorker> | null,
      update: vi.fn().mockResolvedValue(undefined),
      addEventListener(type: string, listener: () => void) {
        const list = regListeners.get(type) ?? [];
        list.push(listener);
        regListeners.set(type, list);
      },
      emit(type: string) {
        for (const fn of regListeners.get(type) ?? []) {
          fn();
        }
      },
    };

    const register = vi.fn().mockResolvedValue(registration);
    const fakeWindow = createFakeWindow();
    const statuses: ServiceWorkerStatus[] = [];

    const handle = await setupServiceWorkerLifecycle(
      { controller: {}, register },
      fakeWindow,
      { onStatusChange: (s) => statuses.push(s) },
    );

    expect(register).toHaveBeenCalledWith("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });
    expect(statuses[0]).toEqual({ registered: true, updateWaiting: false });

    // Simulate a new deploy downloading while session is active
    registration.emit("updatefound");
    registration.waiting = installing;
    installing.setState("installed");

    // Must mark update waiting, but NEVER postMessage mid-session
    expect(statuses.at(-1)).toEqual({ registered: true, updateWaiting: true });
    expect(installing.postMessage).not.toHaveBeenCalled();

    // When session ends (pagehide), signal waiting SW to promote for next launch
    fakeWindow.emit("pagehide");
    expect(installing.postMessage).toHaveBeenCalledWith({
      type: "ACTIVATE_ON_SESSION_END",
    });

    handle.dispose();
  });

  it("ignores offline errors during checkForUpdates", async () => {
    const registration = {
      waiting: null,
      installing: null,
      update: vi.fn().mockRejectedValue(new Error("offline")),
      addEventListener: vi.fn(),
    };
    const handle = await setupServiceWorkerLifecycle(
      { controller: null, register: vi.fn().mockResolvedValue(registration) },
      createFakeWindow(),
    );

    await expect(handle.checkForUpdates()).resolves.toBeUndefined();
    handle.dispose();
  });
});
