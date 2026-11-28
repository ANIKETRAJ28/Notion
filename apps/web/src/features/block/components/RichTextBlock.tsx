import { Extension } from '@tiptap/core';
import { EditorContent, ReactRenderer, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Suggestion from '@tiptap/suggestion';
import { useEffect, useMemo, useRef } from 'react';
import tippy, { type Instance } from 'tippy.js';

import type { BlockContent, BlockType, SplitBlockContent } from '../types/block.type';
import { filterSlashCommands, type SlashCommandItem } from '../utils/slash-command-data';
import { SlashCommandMenu, type SlashCommandMenuRef } from './SlashCommandMenu';

interface RichTextBlockProps {
  type: BlockType;
  content: BlockContent;
  onChange: (content: BlockContent) => void;
  onEnter: (data: SplitBlockContent) => void;
  onSlashCommand: (type: BlockType, content: BlockContent) => void;
  onDelete: () => void;
  onNavigate: (direction: 'up' | 'down') => void;
  autoFocus?: boolean;
  orderedListStart?: number;
  focusPosition?: 'start' | 'end';
}

const BLOCK_STYLES: Partial<Record<BlockType, string>> = {
  paragraph: 'text-base leading-7',

  heading_1: '[&_h1]:text-3xl [&_h1]:font-bold [&_h1]:leading-tight',

  heading_2: '[&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:leading-tight',

  heading_3: '[&_h3]:text-xl [&_h3]:font-semibold',

  bulleted_list_item: '[&_ul]:list-disc [&_ul]:pl-6 [&_li]:my-1',

  numbered_list_item: '[&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1',

  quote:
    '[&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground',

  code: '[&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-sm [&_code]:font-mono',
};

function getNextBlockType(type: BlockType): BlockType {
  switch (type) {
    case 'heading_1':
    case 'heading_2':
    case 'heading_3':
      return 'paragraph';

    case 'bulleted_list_item':
      return 'bulleted_list_item';

    case 'numbered_list_item':
      return 'numbered_list_item';

    case 'quote':
      return 'quote';

    default:
      return 'paragraph';
  }
}

export function RichTextBlock({
  type,
  content,
  onChange,
  onEnter,
  onSlashCommand,
  onDelete,
  onNavigate,
  orderedListStart = 1,
  autoFocus = false,
}: RichTextBlockProps) {
  const onSlashCommandRef = useRef(onSlashCommand);
  const isSlashMenuOpenRef = useRef(false);
  const onDeleteRef = useRef(onDelete);
  const onNavigateRef = useRef(onNavigate);
  const onEnterRef = useRef(onEnter);
  const typeRef = useRef(type);

  useEffect(() => {
    onDeleteRef.current = onDelete;
    onNavigateRef.current = onNavigate;
    onEnterRef.current = onEnter;
    onSlashCommandRef.current = onSlashCommand;
    typeRef.current = type;
  }, [onDelete, onNavigate, onEnter, onSlashCommand, type]);

  const slashCommandExtension = useMemo(
    () =>
      Extension.create({
        name: 'slashCommand',

        addProseMirrorPlugins() {
          return [
            Suggestion<SlashCommandItem>({
              editor: this.editor,
              char: '/',
              allowSpaces: false,
              startOfLine: false,

              items: ({ query }) => filterSlashCommands(query),

              command: ({ editor, range, props }) => {
                editor.chain().focus().deleteRange(range).run();

                onSlashCommandRef.current(props.type, editor.getJSON() as BlockContent);
              },

              render: () => {
                let component: ReactRenderer<SlashCommandMenuRef> | undefined;

                let popup: Instance[] = [];

                return {
                  onStart: (props) => {
                    isSlashMenuOpenRef.current = true;

                    component = new ReactRenderer(SlashCommandMenu, {
                      props: {
                        items: props.items,
                        command: props.command,
                      },
                      editor: props.editor,
                    });

                    const clientRect = props.clientRect?.();

                    if (!clientRect) return;

                    popup = tippy('body', {
                      getReferenceClientRect: () => props.clientRect?.() ?? clientRect,
                      appendTo: () => document.body,
                      content: component.element,
                      showOnCreate: true,
                      interactive: true,
                      trigger: 'manual',
                      placement: 'bottom-start',
                    });
                  },

                  onUpdate: (props) => {
                    component?.updateProps({
                      items: props.items,
                      command: props.command,
                    });

                    const clientRect = props.clientRect?.();

                    if (clientRect) {
                      popup[0]?.setProps({
                        getReferenceClientRect: () => props.clientRect?.() ?? clientRect,
                      });
                    }
                  },

                  onKeyDown: ({ event }) => {
                    if (event.key === 'Escape') {
                      popup[0]?.hide();
                      return true;
                    }

                    return component?.ref?.onKeyDown(event) ?? false;
                  },

                  onExit: () => {
                    isSlashMenuOpenRef.current = false;

                    popup.forEach((instance) => instance.destroy());
                    component?.destroy();
                  },
                };
              },
            }),
          ];
        },
      }),
    [],
  );

  const editorContent = useMemo(() => {
    if (type !== 'numbered_list_item' || !Array.isArray(content.content)) {
      return content;
    }

    return {
      ...content,
      content: content.content.map((node) => {
        if (typeof node !== 'object' || node === null) {
          return node;
        }

        const listNode = node as Record<string, unknown>;

        if (listNode.type !== 'orderedList') {
          return node;
        }

        const attrs =
          typeof listNode.attrs === 'object' && listNode.attrs !== null
            ? (listNode.attrs as Record<string, unknown>)
            : {};

        return {
          ...listNode,
          attrs: {
            ...attrs,
            start: orderedListStart,
          },
        };
      }),
    };
  }, [content, type, orderedListStart]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        trailingNode: false,
      }),
      slashCommandExtension,
    ],

    content:
      editorContent.type === 'doc'
        ? editorContent
        : {
            type: 'doc',
            content: [{ type: 'paragraph' }],
          },

    onUpdate: ({ editor }) => {
      onChange(editor.getJSON() as BlockContent);
    },

    editorProps: {
      attributes: {
        class: 'min-h-7 outline-none',
      },

      handleKeyDown: (view, event) => {
        // 1. Let the slash command menu handle Enter.
        if (event.key === 'Enter' && isSlashMenuOpenRef.current) {
          return false;
        }

        const { state } = view;
        const { selection, doc } = state;
        const { $from, empty } = selection;

        // 2. Backspace handling.
        if (event.key === 'Backspace' && empty && $from.parentOffset === 0) {
          const isEmptyBlock = doc.textContent.trim().length === 0;

          // Delete an empty block.
          if (isEmptyBlock) {
            event.preventDefault();
            onDeleteRef.current();
            return true;
          }

          // Convert a non-empty special block into a paragraph.
          if (typeRef.current !== 'paragraph') {
            event.preventDefault();
            onSlashCommandRef.current('paragraph', doc.toJSON());
            return true;
          }
        }

        // 3. Navigate to the previous block when at the beginning.
        if (event.key === 'ArrowUp' && empty && $from.parentOffset === 0) {
          event.preventDefault();
          onNavigateRef.current('up');
          return true;
        }

        // 4. Navigate to the next block when at the end.
        if (event.key === 'ArrowDown' && empty && $from.parentOffset === $from.parent.content.size) {
          event.preventDefault();
          onNavigateRef.current('down');
          return true;
        }

        // 5. Enter handling.
        if (event.key !== 'Enter' || event.shiftKey) {
          return false;
        }

        // Code blocks should allow Enter to insert a new line.
        if (typeRef.current === 'code') {
          return false;
        }

        event.preventDefault();

        // Empty list/quote blocks should become paragraphs.
        if (
          doc.textContent.trim().length === 0 &&
          ['bulleted_list_item', 'numbered_list_item', 'quote'].includes(typeRef.current)
        ) {
          onSlashCommandRef.current('paragraph', doc.toJSON());
          return true;
        }

        // Split the current block at the cursor.
        const { from, to } = selection;

        const transaction = state.tr.delete(from, to);
        const position = transaction.mapping.map(from);

        const beforeContent = transaction.doc.content.cut(0, position);
        const afterContent = transaction.doc.content.cut(position);

        onEnterRef.current({
          before_content: {
            type: 'doc',
            content: beforeContent.toJSON(),
          },
          after_content: {
            type: 'doc',
            content: afterContent.toJSON(),
          },
          new_block_type: getNextBlockType(typeRef.current),
        });

        return true;
      },
    },
  });

  // Synchronize external content changes with the Tiptap editor.
  useEffect(() => {
    if (!editor || editorContent.type !== 'doc') return;

    if (JSON.stringify(editor.getJSON()) !== JSON.stringify(editorContent)) {
      editor.commands.setContent(editorContent, {
        emitUpdate: false,
      });
    }
  }, [editorContent, editor]);

  // Focus the editor when requested.
  useEffect(() => {
    if (!editor || !autoFocus) return;

    editor.commands.focus('end');
  }, [editor, autoFocus]);

  return <EditorContent editor={editor} className={`min-h-7 ${BLOCK_STYLES[type] ?? ''}`} />;
}
