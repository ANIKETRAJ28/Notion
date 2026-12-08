import { Extension } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import { ReactRenderer } from '@tiptap/react';
import Suggestion, { exitSuggestion } from '@tiptap/suggestion';
import tippy, { type Instance } from 'tippy.js';

import { transformBlock } from '../commands/transform-block.command';
import { SlashCommandMenu } from '../components/editor/SlashCommandMenu';
import { CODEBLOCK, MERGEABLE_BLOCK_TYPES } from '../constants/block-variable';
import { SLASH_COMMAND_ITEMS } from '../constants/slash-command-items';
import type { SlashCommandItem, SlashCommandMenuProps, SlashCommandMenuRef } from '../schema/slash-command.type';

export const slashCommandPluginKey = new PluginKey('slashCommand');

export const SlashCommand = Extension.create({
  name: 'slashCommand',

  priority: 1100,

  addProseMirrorPlugins() {
    return [
      Suggestion<SlashCommandItem>({
        editor: this.editor,

        pluginKey: slashCommandPluginKey,

        char: '/',

        allowSpaces: false,

        startOfLine: false,

        allow: ({ state, range }) => {
          const $from = state.doc.resolve(range.from);

          const contentType = $from.parent.type.name;

          if (contentType === CODEBLOCK) {
            return false;
          }

          return MERGEABLE_BLOCK_TYPES.has(contentType);
        },

        items: ({ query }) => {
          const normalizedQuery = query.toLowerCase().trim();

          return SLASH_COMMAND_ITEMS.filter((item) => {
            return (
              item.title.toLowerCase().includes(normalizedQuery) ||
              item.keywords.some((keyword) => keyword.includes(normalizedQuery))
            );
          });
        },

        command: ({ editor, range, props }) => {
          const { state, view } = editor;

          const transformed = transformBlock(props.target, range)(state, view.dispatch);

          if (transformed) {
            view.focus();
          }
        },

        render: () => {
          let component: ReactRenderer<SlashCommandMenuRef> | null = null;

          let popup: Instance | null = null;

          return {
            onStart: (props) => {
              component = new ReactRenderer<SlashCommandMenuRef, SlashCommandMenuProps>(SlashCommandMenu, {
                props,
                editor: props.editor,
              });

              const rect = props.clientRect?.();

              if (!rect) {
                return;
              }

              popup = tippy(document.body, {
                getReferenceClientRect: () => props.clientRect?.() ?? rect,

                appendTo: () => document.body,

                content: component.element,

                showOnCreate: true,

                interactive: true,

                trigger: 'manual',

                placement: 'bottom-start',

                maxWidth: 'none',

                theme: 'slash-command',

                arrow: false,
              });
            },

            onUpdate: (props) => {
              component?.updateProps(props);

              const rect = props.clientRect?.();

              if (!rect) {
                return;
              }

              popup?.setProps({
                getReferenceClientRect: () => props.clientRect?.() ?? rect,
              });
            },

            onKeyDown: ({ event, view }) => {
              if (event.key === 'Escape') {
                exitSuggestion(view, slashCommandPluginKey);

                return true;
              }

              const handled = component?.ref?.onKeyDown(event);

              if (handled) {
                return true;
              }

              // Prevent block keyboard shortcuts from
              // running before the menu ref is available.
              if (
                event.key === 'Enter' ||
                event.key === 'Tab' ||
                event.key === 'ArrowUp' ||
                event.key === 'ArrowDown'
              ) {
                return true;
              }

              return false;
            },

            onExit: () => {
              popup?.destroy();
              component?.destroy();

              popup = null;
              component = null;
            },
          };
        },
      }),
    ];
  },
});
