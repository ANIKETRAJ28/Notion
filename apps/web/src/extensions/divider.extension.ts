import { InputRule, mergeAttributes, Node } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';

import { BLOCKCONTAINER, BLOCKCONTENT, DIVIDER, PARAGRAPH } from '../constants/block-variable';

export const Divider = Node.create({
  name: DIVIDER,

  group: BLOCKCONTENT,

  atom: true,

  selectable: true,

  defining: true,

  parseHTML() {
    return [
      {
        tag: 'hr',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'hr',
      mergeAttributes(HTMLAttributes, {
        'data-type': DIVIDER,
      }),
    ];
  },

  addInputRules() {
    return [
      new InputRule({
        find: /^---$/,

        handler: ({ state, range }) => {
          const { schema } = state;

          const $from = state.doc.resolve(range.from);

          const contentDepth = $from.depth;
          const containerDepth = contentDepth - 1;

          if (containerDepth < 1) {
            return null;
          }

          const contentNode = $from.parent;
          const container = $from.node(containerDepth);

          if (contentNode.type.name !== PARAGRAPH || container.type.name !== BLOCKCONTAINER) {
            return null;
          }

          // Only transform a paragraph containing the shortcut.
          if (range.from !== $from.start() || range.to !== $from.end()) {
            return null;
          }

          const containerStart = $from.before(containerDepth);
          const containerEnd = $from.after(containerDepth);

          const childGroup = container.maybeChild(1);

          const divider = schema.nodes[DIVIDER].createChecked();

          const dividerContainer = schema.nodes[BLOCKCONTAINER].createChecked(
            container.attrs,
            childGroup ? [divider, childGroup] : [divider],
            container.marks,
          );

          const paragraph = schema.nodes[PARAGRAPH].createChecked();

          const paragraphContainer = schema.nodes[BLOCKCONTAINER].createChecked(null, [paragraph]);

          const tr = state.tr;

          tr.replaceWith(containerStart, containerEnd, [dividerContainer, paragraphContainer]);

          const paragraphStart = containerStart + dividerContainer.nodeSize;

          tr.setSelection(TextSelection.create(tr.doc, paragraphStart + 2));

          tr.scrollIntoView();
        },
      }),
    ];
  },
});
