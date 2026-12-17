import { useState, useRef, useCallback, useEffect } from 'react';

export interface ToastState {
  id: number;
  message: string;
}

export interface UseToastReturn {
  toastState: ToastState | null;
  showToast: (message: string) => void;
  pauseToast: () => void;
  resumeToast: () => void;
}

/**
 * Hook modular para gerenciamento de notificações tipo Sonner.
 * Suporta pausa automática ao ocultar a aba (visibilitychange) e no hover.
 */
export function useToast(displayDurationMs: number = 2800): UseToastReturn {
  const [toastState, setToastState] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextIdRef = useRef(0);
  const remainingMsRef = useRef(displayDurationMs);
  const startedAtRef = useRef<number | null>(null);
  const isPausedRef = useRef(false);

  const clearToastTimer = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const scheduleDismiss = useCallback(
    (delayMs: number) => {
      clearToastTimer();
      startedAtRef.current = Date.now();
      toastTimerRef.current = setTimeout(() => {
        startedAtRef.current = null;
        setToastState(null);
      }, Math.max(0, delayMs));
    },
    [clearToastTimer]
  );

  const pauseToast = useCallback(() => {
    if (isPausedRef.current || startedAtRef.current === null) return;
    isPausedRef.current = true;
    const elapsed = Date.now() - startedAtRef.current;
    remainingMsRef.current = Math.max(0, remainingMsRef.current - elapsed);
    startedAtRef.current = null;
    clearToastTimer();
  }, [clearToastTimer]);

  const resumeToast = useCallback(() => {
    if (!isPausedRef.current) return;
    isPausedRef.current = false;
    if (toastState === null) return;
    scheduleDismiss(remainingMsRef.current);
  }, [scheduleDismiss, toastState]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseToast();
      } else {
        resumeToast();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [pauseToast, resumeToast]);

  // Updating the visibility listener must not cancel a newly scheduled dismissal.
  useEffect(() => clearToastTimer, [clearToastTimer]);

  const showToast = useCallback(
    (message: string) => {
      nextIdRef.current += 1;
      remainingMsRef.current = displayDurationMs;
      isPausedRef.current = document.hidden;
      setToastState({ id: nextIdRef.current, message });

      if (document.hidden) {
        clearToastTimer();
        startedAtRef.current = null;
        return;
      }

      scheduleDismiss(displayDurationMs);
    },
    [clearToastTimer, displayDurationMs, scheduleDismiss]
  );

  return { toastState, showToast, pauseToast, resumeToast };
}
