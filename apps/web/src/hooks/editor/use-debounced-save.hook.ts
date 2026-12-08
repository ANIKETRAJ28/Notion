import { useCallback, useEffect, useRef } from 'react';

const DEFAULT_SAVE_DELAY = 800;

interface UseDebouncedSaveOptions {
  onSave: () => void;
  delay?: number;
}

export function useDebouncedSave({ onSave, delay = DEFAULT_SAVE_DELAY }: UseDebouncedSaveOptions) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onSaveRef = useRef(onSave);

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  // Cancels the currently scheduled save.
  const cancelSave = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Schedules a save after the user stops editing.
  const scheduleSave = useCallback(() => {
    cancelSave();

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      onSaveRef.current();
    }, delay);
  }, [cancelSave, delay]);

  // Immediately executes a pending save.
  const flushSave = useCallback(() => {
    if (timerRef.current === null) {
      return;
    }

    cancelSave();

    onSaveRef.current();
  }, [cancelSave]);

  const hasPendingSave = useCallback(() => {
    return timerRef.current !== null;
  }, []);

  useEffect(() => {
    return cancelSave;
  }, [cancelSave]);

  return {
    scheduleSave,
    cancelSave,
    flushSave,
    hasPendingSave,
  };
}
