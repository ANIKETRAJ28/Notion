import { useEffect, useRef, useState } from 'react';

import { useBlock } from '../hooks/use-block.hook';
import { useCreateBlock } from '../hooks/use-create-block.hook';
import { useDeleteBlock } from '../hooks/use-delete-block.hook';
import { useSplitBlock } from '../hooks/use-split-block.hook';
import { useUpdateBlock } from '../hooks/use-update-block';
import type { BlockContent, BlockType, SplitBlockContent } from '../types/block.type';
import { transformBlockContent } from '../utils/block.content';
import { BlockRenderer } from './BlockRenderer';
import { BlockTypeMenu } from './BlockTypeMenu';

interface BlockEditorProps {
  pageId: string;
}

const EMPTY_PARAGRAPH_CONTENT: BlockContent = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
};

type SaveStatus = 'unsaved' | 'saving' | 'saved' | 'error';

export function BlockEditor({ pageId }: BlockEditorProps) {
  const { data, isPending, isError } = useBlock(pageId);

  const createBlock = useCreateBlock();
  const updateBlock = useUpdateBlock(pageId);
  const splitBlock = useSplitBlock(pageId);
  const deleteBlockMutation = useDeleteBlock(pageId);

  const [focusPosition, setFocusPosition] = useState<'start' | 'end'>('end');
  const [saveStatuses, setSaveStatuses] = useState<Record<string, SaveStatus>>({});
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [editedContents, setEditedContents] = useState<Record<string, BlockContent>>({});

  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const latestContents = useRef<Record<string, BlockContent>>({});
  const savingBlocks = useRef<Set<string>>(new Set());
  const pendingBlocks = useRef<Set<string>>(new Set());
  const initialBlockCreated = useRef(false);

  const blocks = data?.data.blocks ?? [];

  useEffect(() => {
    if (isPending || isError || !data || !pageId) return;

    if (blocks.length > 0) {
      initialBlockCreated.current = true;
      return;
    }

    if (initialBlockCreated.current || createBlock.isPending) return;

    initialBlockCreated.current = true;

    createBlock.mutate(
      {
        page_id: pageId,
        type: 'paragraph',
        content: EMPTY_PARAGRAPH_CONTENT,
      },
      {
        onSuccess: ({ data }) => {
          setFocusedBlockId(data.block.id);
        },
        onError: () => {
          initialBlockCreated.current = false;
        },
      },
    );
  }, [isPending, isError, data, pageId, createBlock]);

  useEffect(() => {
    initialBlockCreated.current = false;
  }, [pageId]);

  // Clean up pending timers when the editor unmounts.
  useEffect(() => {
    return () => {
      Object.values(saveTimers.current).forEach(clearTimeout);
    };
  }, []);

  function handleSlashCommand(blockId: string, type: BlockType, editorContent: BlockContent) {
    if (saveTimers.current[blockId]) {
      clearTimeout(saveTimers.current[blockId]);
      delete saveTimers.current[blockId];
    }

    const transformedContent = transformBlockContent(type, editorContent);

    latestContents.current[blockId] = transformedContent;

    setEditedContents((previous) => ({
      ...previous,
      [blockId]: transformedContent,
    }));

    setSaveStatuses((previous) => ({
      ...previous,
      [blockId]: 'saving',
    }));

    updateBlock.mutate(
      {
        blockId,
        data: {
          type,
          content: transformedContent,
        },
      },
      {
        onSuccess: () => {
          setSaveStatuses((previous) => ({
            ...previous,
            [blockId]: 'saved',
          }));

          if (type !== 'divider') {
            setFocusedBlockId(blockId);
            return;
          }

          // Create a paragraph immediately after the divider.
          createBlock.mutate(
            {
              page_id: pageId,
              type: 'paragraph',
              content: EMPTY_PARAGRAPH_CONTENT,
            },
            {
              onSuccess: ({ data }) => {
                setFocusedBlockId(data.block.id);
              },
              onError: (error) => {
                console.error('Failed to create paragraph after divider:', error);
              },
            },
          );
        },
        onError: (error) => {
          console.error('Failed to transform block:', error);

          setSaveStatuses((previous) => ({
            ...previous,
            [blockId]: 'error',
          }));
        },
      },
    );
  }

  function handleAddBlock(type: BlockType) {
    console.log('handle add block');
    const content: BlockContent = (() => {
      switch (type) {
        case 'heading_1':
        case 'heading_2':
        case 'heading_3':
          return {
            type: 'doc',
            content: [
              {
                type: 'heading',
                attrs: {
                  level: type === 'heading_1' ? 1 : type === 'heading_2' ? 2 : 3,
                },
              },
            ],
          };

        case 'bulleted_list_item':
          return {
            type: 'doc',
            content: [
              {
                type: 'bulletList',
                content: [
                  {
                    type: 'listItem',
                    content: [{ type: 'paragraph' }],
                  },
                ],
              },
            ],
          };

        case 'numbered_list_item':
          return {
            type: 'doc',
            content: [
              {
                type: 'orderedList',
                content: [
                  {
                    type: 'listItem',
                    content: [{ type: 'paragraph' }],
                  },
                ],
              },
            ],
          };

        case 'quote':
          return {
            type: 'doc',
            content: [
              {
                type: 'blockquote',
                content: [{ type: 'paragraph' }],
              },
            ],
          };

        case 'code':
          return {
            type: 'doc',
            content: [
              {
                type: 'codeBlock',
              },
            ],
          };

        case 'divider':
          return {
            type: 'doc',
            content: [{ type: 'horizontalRule' }],
          };

        case 'todo':
          return {
            text: '',
            checked: false,
          };

        case 'image':
          return {
            url: '',
            alt: '',
          };

        case 'callout':
          return {
            icon: '💡',
            text: '',
          };

        default:
          return EMPTY_PARAGRAPH_CONTENT;
      }
    })();

    createBlock.mutate(
      {
        page_id: pageId,
        type,
        content,
      },
      {
        onSuccess: ({ data }) => {
          console.log('type...', type);
          if (type !== 'divider') {
            setFocusedBlockId(data.block.id);
            return;
          }

          createBlock.mutate(
            {
              page_id: pageId,
              type: 'paragraph',
              content: EMPTY_PARAGRAPH_CONTENT,
            },
            {
              onSuccess: ({ data: paragraphData }) => {
                setFocusedBlockId(paragraphData.block.id);
              },
            },
          );
        },
      },
    );
  }

  async function saveBlock(blockId: string) {
    if (savingBlocks.current.has(blockId)) {
      pendingBlocks.current.add(blockId);
      return;
    }

    const content = latestContents.current[blockId];
    if (!content) return;

    savingBlocks.current.add(blockId);
    pendingBlocks.current.delete(blockId);

    setSaveStatuses((previous) => ({
      ...previous,
      [blockId]: 'saving',
    }));

    try {
      await updateBlock.mutateAsync({
        blockId,
        data: { content },
      });

      setSaveStatuses((previous) => ({
        ...previous,
        [blockId]: 'saved',
      }));
    } catch (error) {
      console.error(`Failed to save block ${blockId}`, error);

      setSaveStatuses((previous) => ({
        ...previous,
        [blockId]: 'error',
      }));
    } finally {
      savingBlocks.current.delete(blockId);

      if (pendingBlocks.current.has(blockId)) {
        pendingBlocks.current.delete(blockId);
        void saveBlock(blockId);
      }
    }
  }

  function handleContentChange(blockId: string, content: BlockContent) {
    latestContents.current[blockId] = content;

    setEditedContents((previous) => ({
      ...previous,
      [blockId]: content,
    }));

    setSaveStatuses((previous) => ({
      ...previous,
      [blockId]: 'unsaved',
    }));

    if (saveTimers.current[blockId]) {
      clearTimeout(saveTimers.current[blockId]);
    }

    saveTimers.current[blockId] = setTimeout(() => {
      delete saveTimers.current[blockId];
      void saveBlock(blockId);
    }, 700);
  }

  function handleEnter(blockId: string, content: SplitBlockContent) {
    if (saveTimers.current[blockId]) {
      clearTimeout(saveTimers.current[blockId]);
      delete saveTimers.current[blockId];
    }

    splitBlock.mutate(
      {
        block_id: blockId,
        before_content: content.before_content,
        after_content: content.after_content,
        new_block_type: content.new_block_type,
      },
      {
        onSuccess: ({ data }) => {
          latestContents.current[blockId] = content.before_content;

          setEditedContents((previous) => ({
            ...previous,
            [blockId]: content.before_content,
          }));

          setSaveStatuses((previous) => ({
            ...previous,
            [blockId]: 'saved',
          }));

          setFocusedBlockId(data.block.id);
        },
        onError: (error) => {
          console.error('Failed to split block:', error);
        },
      },
    );
  }

  function handleNavigate(blockId: string, direction: 'up' | 'down') {
    const currentIndex = sortedBlocks.findIndex((block) => block.id === blockId);

    if (currentIndex === -1) return;

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    const targetBlock = sortedBlocks[targetIndex];

    // There is no block in that direction.
    if (!targetBlock) return;

    setFocusPosition(direction === 'up' ? 'end' : 'start');
    setFocusedBlockId(targetBlock.id);
  }

  function handleDeleteBlock(blockId: string) {
    const currentIndex = sortedBlocks.findIndex((block) => block.id === blockId);

    if (currentIndex === -1) return;

    const previousBlock = sortedBlocks[currentIndex - 1];
    const nextBlock = sortedBlocks[currentIndex + 1];

    // If this is the only block, reset it instead of deleting it.
    if (!previousBlock && !nextBlock) {
      updateBlock.mutate(
        {
          blockId,
          data: {
            type: 'paragraph',
            content: {
              type: 'doc',
              content: [{ type: 'paragraph' }],
            },
          },
        },
        {
          onSuccess: () => {
            setFocusPosition('start');
            setFocusedBlockId(blockId);
          },
        },
      );

      return;
    }

    deleteBlockMutation.mutate(blockId, {
      onSuccess: () => {
        if (previousBlock) {
          setFocusPosition('end');
          setFocusedBlockId(previousBlock.id);
        } else if (nextBlock) {
          setFocusPosition('start');
          setFocusedBlockId(nextBlock.id);
        }
      },
    });
  }

  if (isPending || createBlock.isPending) {
    return <div className="py-6 text-sm text-muted-foreground">Loading editor...</div>;
  }

  if (isError || createBlock.isError) {
    return <div className="py-6 text-sm text-destructive">Failed to load or initialize the editor.</div>;
  }

  const sortedBlocks = [...blocks].sort((a, b) => Number(a.position) - Number(b.position));

  const numberedListStarts: Record<string, number> = {};

  let previousWasNumbered = false;
  let previousParentBlockId: string | null = null;
  let currentNumber = 0;

  for (const block of sortedBlocks) {
    if (block.type !== 'numbered_list_item') {
      previousWasNumbered = false;
      previousParentBlockId = null;
      currentNumber = 0;
      continue;
    }

    if (!previousWasNumbered || block.parent_block_id !== previousParentBlockId) {
      currentNumber = 1;
    } else {
      currentNumber++;
    }

    numberedListStarts[block.id] = currentNumber;

    previousWasNumbered = true;
    previousParentBlockId = block.parent_block_id;
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="mb-3 flex justify-end text-xs text-muted-foreground">
        {Object.values(saveStatuses).includes('saving')
          ? 'Saving...'
          : Object.values(saveStatuses).includes('unsaved')
            ? 'Unsaved changes'
            : Object.values(saveStatuses).includes('error')
              ? 'Failed to save'
              : Object.values(saveStatuses).includes('saved')
                ? 'Saved'
                : null}
      </div>
      <div className="space-y-3">
        {sortedBlocks.map((block) => (
          <BlockRenderer
            block={{
              ...block,
              content: editedContents[block.id] ?? block.content,
            }}
            onContentChange={handleContentChange}
            onEnter={handleEnter}
            onSlashCommand={handleSlashCommand}
            autoFocus={block.id === focusedBlockId}
            focusPosition={focusPosition}
            onDelete={handleDeleteBlock}
            onNavigate={handleNavigate}
          />
        ))}
      </div>

      <BlockTypeMenu onSelect={handleAddBlock} />
    </div>
  );
}
