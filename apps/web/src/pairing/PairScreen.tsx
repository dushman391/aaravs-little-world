import { APP_NAME } from "@alw/shared";
import { useState, type FormEvent } from "react";
import "./pair.css";

export interface PairCacheState {
  readonly cached: number;
  readonly total: number;
  readonly syncing: boolean;
}

export interface PairScreenProps {
  readonly paired: boolean;
  readonly busy: boolean;
  readonly error: string | null;
  readonly cacheState: PairCacheState;
  readonly onPair: (token: string) => Promise<boolean>;
  readonly onUnpair: () => Promise<void>;
  readonly onRefreshCache: () => Promise<void>;
  readonly onGoHome: () => void;
}

export function PairScreen({
  paired,
  busy,
  error,
  cacheState,
  onPair,
  onUnpair,
  onRefreshCache,
  onGoHome,
}: PairScreenProps) {
  const [tokenInput, setTokenInput] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ok = await onPair(tokenInput);
    if (ok) {
      setTokenInput("");
    }
  };

  const cacheSummary = cacheState.syncing
    ? `Caching offline audio (${cacheState.cached}/${cacheState.total})`
    : cacheState.total > 0
      ? `Offline audio: ${cacheState.cached}/${cacheState.total}`
      : "Offline audio: not cached";

  return (
    <main className="pair-screen" aria-label="Device pairing">
      <section className="pair-card">
        <h1 className="pair-title">Device pairing</h1>
        <p className="pair-copy">
          Paste your family device token to enable private voice audio on this
          device.
        </p>

        <div className="pair-status-row">
          <span
            className={`pair-badge ${paired ? "pair-badge--paired" : "pair-badge--unpaired"}`}
            data-testid="pair-status"
          >
            {paired ? "Paired" : "Not paired"}
          </span>
          {paired && (
            <span className="pair-cache-meta" data-testid="pair-cache-status">
              {cacheSummary}
            </span>
          )}
        </div>

        {error && (
          <p className="pair-error" role="alert" data-testid="pair-error">
            {error}
          </p>
        )}

        <form className="pair-form" onSubmit={(e) => void handleSubmit(e)}>
          <label className="pair-label" htmlFor="pair-token-input">
            Device token
          </label>
          <input
            id="pair-token-input"
            className="pair-input"
            data-testid="pair-token-input"
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="Paste token"
            value={tokenInput}
            disabled={busy}
            onChange={(e) => setTokenInput(e.target.value)}
          />
          <div className="pair-actions">
            <button
              type="submit"
              className="pair-btn pair-btn--primary"
              data-testid="pair-submit-button"
              disabled={busy}
            >
              {busy ? "Checking..." : paired ? "Update token" : "Pair device"}
            </button>
          </div>
        </form>

        <div className="pair-actions">
          {paired && (
            <>
              <button
                type="button"
                className="pair-btn pair-btn--secondary"
                data-testid="pair-refresh-cache-button"
                disabled={busy || cacheState.syncing}
                onClick={() => void onRefreshCache()}
              >
                Refresh offline audio
              </button>
              <button
                type="button"
                className="pair-btn pair-btn--danger"
                data-testid="pair-unpair-button"
                disabled={busy}
                onClick={() => void onUnpair()}
              >
                Unpair
              </button>
            </>
          )}
          <button
            type="button"
            className="pair-btn pair-btn--secondary"
            data-testid="pair-home-button"
            onClick={onGoHome}
          >
            {`Back to ${APP_NAME}`}
          </button>
        </div>
      </section>
    </main>
  );
}

export default PairScreen;
