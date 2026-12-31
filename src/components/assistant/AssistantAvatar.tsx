import styles from './AssistantAvatar.module.css';

type Props = { variant?: 'welcome' | 'message' | 'thinking' };

export function AssistantAvatar({ variant = 'message' }: Props) {
  return (
    <div
      data-testid="assistant-avatar"
      data-variant={variant}
      className={styles.avatar}
      aria-hidden="true"
    >
      <svg viewBox="0 0 72 72" className={styles.figure} fill="none" focusable="false">
        <ellipse className={styles.shadow} cx="36" cy="63" rx="20" ry="3" fill="#071d32" opacity=".32" />
        <g className={styles.robot}>
          <g className={styles.antenna}>
            <path d="M36 17V9" stroke="#8ee8db" strokeWidth="3" strokeLinecap="round" />
            <circle cx="36" cy="7.5" r="4.3" fill="#b5a4ff" />
            <circle cx="34.7" cy="6.2" r="1.4" fill="#fff" opacity=".8" />
          </g>
          <rect x="7.5" y="28" width="9" height="17" rx="4.5" fill="#26b8ac" />
          <rect x="55.5" y="28" width="9" height="17" rx="4.5" fill="#26b8ac" />
          <rect x="13" y="16" width="46" height="42" rx="16" fill="#79e2d5" stroke="#b7fff2" strokeWidth="1.3" />
          <path d="M20 25c3-5 8-6 13-6h8c5 0 9 1.2 12 5" stroke="#d2fff5" strokeWidth="1.7" strokeLinecap="round" opacity=".75" />
          <rect x="19" y="24" width="34" height="28" rx="11" fill="#12354b" />
          <rect x="21" y="26" width="30" height="24" rx="9" fill="#0b2b40" />
          <g className={styles.eyes} fill="#a9fff2">
            <ellipse cx="28.5" cy="35" rx="3.4" ry="4.3" />
            <ellipse cx="43.5" cy="35" rx="3.4" ry="4.3" />
          </g>
          <path d="M30 43.4c3.2 3.6 8.8 3.6 12 0" stroke="#e1fff8" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M24.5 42h2M45.5 42h2" stroke="#edb6c0" strokeWidth="2.5" strokeLinecap="round" opacity=".85" />
          <path d="M31 56.5h10" stroke="#36a69e" strokeWidth="2.4" strokeLinecap="round" />
        </g>
        {variant === 'welcome' && (
          <g className={styles.sparkle} stroke="#b6a5ff" strokeWidth="1.8" strokeLinecap="round">
            <path d="M59 11v7m-3.5-3.5h7" />
            <path d="M10 53v5m-2.5-2.5h5" opacity=".7" />
          </g>
        )}
      </svg>
    </div>
  );
}
export function AssistantProcessing({ label }: { label: string }) {
  return (
    <div className={styles.processing} role="status" aria-live="polite" data-context-help="assistant.processing" data-testid="assistant-processing">
      <svg viewBox="0 0 56 48" className={styles.brain} fill="none" aria-hidden="true" focusable="false">
        <g className={styles.brainLobes} fill="#c2a6f2" fillOpacity=".17" stroke="#c6b4ff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M28 10C25 4 17 4 14 10c-5 0-9 4-8 10-5 5-3 12 2 15 0 7 8 10 13 6 3 2 7 0 7-5V10Z" />
          <path d="M28 10c3-6 11-6 14 0 5 0 9 4 8 10 5 5 3 12-2 15 0 7-8 10-13 6-3 2-7 0-7-5V10Z" />
          <path d="M14 10c-1 4 1 7 5 8m-10 4c5-3 10-1 11 4m-12 9c3 1 7-1 8-4m5 10c-3-3-3-7 0-10m21-21c1 4-1 7-5 8m10 4c-5-3-10-1-11 4m12 9c-3 1-7-1-8-4m-5 10c3-3 3-7 0-10M19 18c4 0 8-3 9-6m9 6c-4 0-8-3-9-6" fill="none" />
        </g>
        <g fill="#8cf2df">
          <circle className={styles.brainSignal} cx="19" cy="18" r="2.4" />
          <circle className={styles.brainSignal} cx="21" cy="31" r="2.4" />
          <circle className={styles.brainSignal} cx="37" cy="18" r="2.4" />
          <circle className={styles.brainSignal} cx="35" cy="31" r="2.4" />
        </g>
      </svg>
      <span>{label}</span>
    </div>
  );
}