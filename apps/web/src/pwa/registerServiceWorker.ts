export interface ServiceWorkerStatus {
  readonly registered: boolean;
  readonly updateWaiting: boolean;
}

export interface RegisterServiceWorkerOptions {
  readonly swUrl?: string;
  readonly onStatusChange?: (status: ServiceWorkerStatus) => void;
}

export interface ServiceWorkerHandle {
  readonly checkForUpdates: () => Promise<void>;
  readonly dispose: () => void;
}

interface MinimalServiceWorker {
  readonly state: string;
  postMessage(message: unknown): void;
  addEventListener(type: string, listener: () => void): void;
}

interface MinimalRegistration {
  readonly waiting: MinimalServiceWorker | null;
  readonly installing: MinimalServiceWorker | null;
  update(): Promise<unknown>;
  addEventListener(type: string, listener: () => void): void;
}

interface MinimalContainer {
  readonly controller: unknown;
  register(
    scriptURL: string,
    options?: RegistrationOptions,
  ): Promise<MinimalRegistration>;
}

interface MinimalWindow {
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

/**
 * Registers the PWA Service Worker with a strict between-sessions update policy:
 * - Always checks `/sw.js` with `updateViaCache: "none"` so new deploys are discovered.
 * - NEVER reloads or swaps the active session while the child is playing.
 * - When a new version finishes installing, it waits quietly until the session ends
 *   (`pagehide` or full app close), then activates so the very next launch runs
 *   the updated version automatically without manual action.
 */
export async function setupServiceWorkerLifecycle(
  container: MinimalContainer,
  win: MinimalWindow,
  options: RegisterServiceWorkerOptions = {},
): Promise<ServiceWorkerHandle> {
  const swUrl = options.swUrl ?? "/sw.js";
  const notify = (registered: boolean, updateWaiting: boolean) => {
    options.onStatusChange?.({ registered, updateWaiting });
  };

  const registration = await container.register(swUrl, {
    scope: "/",
    updateViaCache: "none",
  });

  const markWaitingIfPresent = () => {
    notify(true, Boolean(registration.waiting));
  };

  markWaitingIfPresent();

  const onUpdateFound = () => {
    const installing = registration.installing;
    if (!installing) {
      return;
    }

    installing.addEventListener("statechange", () => {
      if (installing.state === "installed" && container.controller) {
        // A new version is precached and waiting; do NOT reload mid-session.
        notify(true, true);
      }
    });
  };

  registration.addEventListener("updatefound", onUpdateFound);

  const onPageHide = () => {
    // Session is closing: let the waiting worker promote so the next launch
    // immediately uses the newly precached version (including iOS standalone PWAs).
    if (registration.waiting) {
      registration.waiting.postMessage({ type: "ACTIVATE_ON_SESSION_END" });
    }
  };

  win.addEventListener("pagehide", onPageHide);

  return {
    checkForUpdates: async () => {
      try {
        await registration.update();
      } catch {
        // Offline or transient network error — safe to ignore.
      }
    },
    dispose: () => {
      win.removeEventListener("pagehide", onPageHide);
    },
  };
}

export async function registerServiceWorker(
  options: RegisterServiceWorkerOptions = {},
): Promise<ServiceWorkerHandle | null> {
  if (
    typeof navigator === "undefined" ||
    !("serviceWorker" in navigator) ||
    import.meta.env.DEV
  ) {
    return null;
  }

  return setupServiceWorkerLifecycle(navigator.serviceWorker, window, options);
}
