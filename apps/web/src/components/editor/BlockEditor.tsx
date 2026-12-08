import 'tippy.js/dist/tippy.css';
import 'highlight.js/styles/github.css';
import '../../styles/editor.css';

import { EditorContent, useEditor } from '@tiptap/react';
import { useState } from 'react';

import { editorExtensions } from '@/extensions/editor-extensions';
import { usePageDocument } from '@/hooks/block/use-page-document.hook';
import { useDebouncedSave } from '@/hooks/editor/use-debounced-save.hook';
import { useDocumentSave } from '@/hooks/editor/use-document-save.hook';
import { useUnsavedChanges } from '@/hooks/editor/use-unsaved-changes.hook';
import type { PageDocument } from '@/schema/block.type';
import { deserializeBlocks } from '@/util/deserialize-blocks';
import { serializeBlocks } from '@/util/serialize-blocks';

import { DocumentConflict } from './DocumentConflict';
import { DocumentSaveIndicator } from './DocumentSaveIndicator';

interface BlockEditorProps {
  pageId: string;
}

interface EditorInstanceProps {
  pageId: string;
  document: PageDocument;
  onReload: () => Promise<void>;
}

export function BlockEditor({ pageId }: BlockEditorProps) {
  return <PageEditor key={pageId} pageId={pageId} />;
}

function PageEditor({ pageId }: BlockEditorProps) {
  const { data: document, isPending, isError, error, refetch } = usePageDocument(pageId);

  const [editorRevision, setEditorRevision] = useState(0);

  async function reloadDocument(): Promise<void> {
    const result = await refetch({
      throwOnError: true,
    });

    if (!result.data) {
      throw new Error('Unable to reload document');
    }

    deserializeBlocks(result.data.blocks);

    setEditorRevision((revision) => revision + 1);
  }

  if (isPending) {
    return <div className="py-4 text-sm text-muted-foreground">Loading document...</div>;
  }

  if (!document) {
    return (
      <div className="space-y-2 py-4">
        <p className="text-sm text-destructive">{isError ? error.message : 'Unable to load document'}</p>

        <button type="button" className="text-sm underline" onClick={() => void refetch()}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <EditorInstance key={`${pageId}:${editorRevision}`} pageId={pageId} document={document} onReload={reloadDocument} />
  );
}

function EditorInstance({ pageId, document, onReload }: EditorInstanceProps) {
  const [initialDocument] = useState(() => ({
    version: document.version,
    content: deserializeBlocks(document.blocks),
  }));

  const [serializationError, setSerializationError] = useState<Error | null>(null);

  const [reloadError, setReloadError] = useState<Error | null>(null);

  const [isReloading, setIsReloading] = useState(false);

  const { queueSave, invalidateSnapshot, save, status, error, retrySave, hasUnsavedChanges } = useDocumentSave({
    pageId,
    initialVersion: initialDocument.version,
  });

  const { scheduleSave, cancelSave } = useDebouncedSave({
    onSave: () => {
      void save();
    },
    delay: 800,
  });

  useUnsavedChanges({
    hasUnsavedChanges,
  });

  const editor = useEditor({
    extensions: editorExtensions,

    content: initialDocument.content,

    editorProps: {
      attributes: {
        class: 'min-h-[500px] outline-none',
      },
    },

    onUpdate: ({ editor, transaction }) => {
      if (!transaction.docChanged) {
        return;
      }

      try {
        const blocks = serializeBlocks(editor.getJSON());

        setSerializationError(null);

        queueSave(blocks);
        scheduleSave();
      } catch (cause) {
        cancelSave();

        invalidateSnapshot();

        setSerializationError(cause instanceof Error ? cause : new Error('Failed to serialize document'));
      }
    },
  });

  async function handleReload(): Promise<void> {
    if (isReloading) {
      return;
    }

    const confirmed = window.confirm('Reloading will discard your unsaved local changes. Continue?');

    if (!confirmed) {
      return;
    }

    cancelSave();

    setIsReloading(true);
    setReloadError(null);

    editor?.setEditable(false, false);

    try {
      await onReload();
    } catch (cause) {
      setReloadError(cause instanceof Error ? cause : new Error('Failed to reload document'));

      editor?.setEditable(true, false);

      setIsReloading(false);
    }
  }

  const displayedError = serializationError ?? reloadError ?? (status !== 'conflict' ? error : null);

  const displayedStatus = status === 'conflict' ? 'conflict' : serializationError ? 'error' : status;

  return (
    <div>
      <div className="mb-3 flex min-h-5 items-center justify-end">
        <DocumentSaveIndicator status={displayedStatus} />
      </div>

      {status === 'conflict' && <DocumentConflict isReloading={isReloading} onReload={() => void handleReload()} />}

      {displayedError && (
        <div className="mb-2 flex items-center gap-2 text-sm text-destructive">
          <span>{displayedError.message}</span>

          {!serializationError && status === 'error' && (
            <button type="button" className="underline" onClick={() => void retrySave()}>
              Retry
            </button>
          )}
        </div>
      )}

      <EditorContent editor={editor} className="editor-v2 text-base leading-7" />
    </div>
  );
}
