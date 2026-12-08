import { useCallback, useEffect } from 'react';
import { useBeforeUnload, useBlocker } from 'react-router';

interface UseUnsavedChangesOptions {
  hasUnsavedChanges: () => boolean;
}

export function useUnsavedChanges({ hasUnsavedChanges }: UseUnsavedChangesOptions) {
  // Blocks internal navigation when unsaved changes exist.
  const blocker = useBlocker(useCallback(() => hasUnsavedChanges(), [hasUnsavedChanges]));

  useEffect(() => {
    if (blocker.state !== 'blocked') {
      return;
    }

    const confirmed = window.confirm(
      'You have unsaved changes. Leaving this page may discard them. Do you want to continue?',
    );

    if (confirmed) {
      blocker.proceed();
    } else {
      blocker.reset();
    }
  }, [blocker]);

  // Protects against browser refresh and tab closure.
  useBeforeUnload(
    useCallback(
      (event: BeforeUnloadEvent) => {
        if (!hasUnsavedChanges()) {
          return;
        }

        event.preventDefault();
        event.returnValue = '';
      },
      [hasUnsavedChanges],
    ),
  );
}
