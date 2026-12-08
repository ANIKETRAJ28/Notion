import { useCallback, useRef, useState } from 'react';

import { useSyncBlocks } from '@/hooks/block/use-sync-blocks.hook';
import { ApiError } from '@/lib/api-client';
import type { SyncBlock } from '@/schema/block.type';

import type { DocumentSaveStatus } from '../../schema/document.type';

interface UseDocumentSaveOptions {
  pageId: string;
  initialVersion: string;
}

export function useDocumentSave({ pageId, initialVersion }: UseDocumentSaveOptions) {
  const { mutateAsync } = useSyncBlocks(pageId);

  const [status, setStatus] = useState<DocumentSaveStatus>('saved');

  const [error, setError] = useState<Error | null>(null);

  const versionRef = useRef(initialVersion);

  const pendingBlocksRef = useRef<SyncBlock[] | null>(null);

  const isSavingRef = useRef(false);

  const hasConflictRef = useRef(false);

  const hasInvalidSnapshotRef = useRef(false);

  // Replaces the pending snapshot with the latest document.
  const queueSave = useCallback((blocks: SyncBlock[]) => {
    hasInvalidSnapshotRef.current = false;

    pendingBlocksRef.current = blocks;

    if (!hasConflictRef.current) {
      setStatus(isSavingRef.current ? 'saving' : 'unsaved');
    }
  }, []);

  // Prevents an older snapshot from being saved after serialization fails.
  const invalidateSnapshot = useCallback(() => {
    pendingBlocksRef.current = null;

    hasInvalidSnapshotRef.current = true;

    if (!hasConflictRef.current) {
      setStatus('error');
    }
  }, []);

  // Processes pending snapshots sequentially.
  const save = useCallback(async () => {
    if (isSavingRef.current || hasConflictRef.current || hasInvalidSnapshotRef.current) {
      return;
    }

    if (pendingBlocksRef.current === null) {
      return;
    }

    isSavingRef.current = true;

    setError(null);
    setStatus('saving');

    try {
      while (pendingBlocksRef.current !== null && !hasInvalidSnapshotRef.current) {
        const blocks = pendingBlocksRef.current;

        pendingBlocksRef.current = null;

        try {
          const document = await mutateAsync({
            version: versionRef.current,
            blocks,
          });

          versionRef.current = document.version;
        } catch (cause) {
          // Restore the failed snapshot only when it is still valid.
          if (pendingBlocksRef.current === null && !hasInvalidSnapshotRef.current) {
            pendingBlocksRef.current = blocks;
          }

          throw cause;
        }
      }

      setStatus(hasInvalidSnapshotRef.current ? 'error' : 'saved');
    } catch (cause) {
      const saveError = cause instanceof Error ? cause : new Error('Failed to save document');

      setError(saveError);

      if (saveError instanceof ApiError && saveError.status === 409) {
        hasConflictRef.current = true;

        setStatus('conflict');
      } else {
        setStatus('error');
      }
    } finally {
      isSavingRef.current = false;
    }
  }, [mutateAsync]);

  const retrySave = useCallback(async () => {
    if (hasConflictRef.current || hasInvalidSnapshotRef.current) {
      return;
    }

    await save();
  }, [save]);

  const hasUnsavedChanges = useCallback(() => {
    return (
      pendingBlocksRef.current !== null ||
      isSavingRef.current ||
      hasInvalidSnapshotRef.current ||
      hasConflictRef.current
    );
  }, []);

  const getVersion = useCallback(() => {
    return versionRef.current;
  }, []);

  return {
    status,
    error,
    queueSave,
    invalidateSnapshot,
    save,
    retrySave,
    hasUnsavedChanges,
    getVersion,
  };
}
