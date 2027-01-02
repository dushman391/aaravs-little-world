interface VoiceStatusPillProps {
  readonly message: string | null;
  readonly onRetry?: (() => void) | undefined;
  readonly testId?: string;
}

export function VoiceStatusPill({
  message,
  onRetry,
  testId = "voice-retry-pill",
}: VoiceStatusPillProps) {
  if (!message) return null;
  return (
    <div className="tracing-voice-pill" role="status" data-testid={testId}>
      <span>{message}</span>
      {onRetry && (
        <button
          type="button"
          className="tracing-voice-pill__btn"
          data-testid={`${testId}-button`}
          onClick={onRetry}
        >
          Retry
        </button>
      )}
    </div>
  );
}
