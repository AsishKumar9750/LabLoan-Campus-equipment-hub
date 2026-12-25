import { useEffect, useRef } from 'react';

interface UseAutoRefreshOptions {
  enabled: boolean;
  intervalMs?: number;
  onRefresh: () => void | Promise<void>;
}

/**
 * Triggers `onRefresh` on a fixed interval while `enabled` is true and the tab is visible,
 * and also refreshes immediately on window focus and visibilitychange (when returning to tab).
 */
export function useAutoRefresh({
  enabled,
  intervalMs = 10000,
  onRefresh,
}: UseAutoRefreshOptions): void {
  const onRefreshRef = useRef(onRefresh);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    if (!enabled) return;

    const triggerIfVisible = () => {
      if (document.visibilityState === 'visible') {
        void onRefreshRef.current();
      }
    };

    const intervalId = window.setInterval(triggerIfVisible, intervalMs);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void onRefreshRef.current();
      }
    };
    const handleFocus = () => {
      triggerIfVisible();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [enabled, intervalMs]);
}
