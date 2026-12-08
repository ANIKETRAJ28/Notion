import { mergeAttributes, Node, textblockTypeInputRule } from '@tiptap/core';

import { BLOCKCONTENT, NUMBEREDLISTITEM } from '../constants/block-variable';

export const NumberedListItem = Node.create({
  name: NUMBEREDLISTITEM,

  group: BLOCKCONTENT,

  content: 'inline*',

  defining: true,

  parseHTML() {
    return [
      {
        tag: `div[data-type="${NUMBEREDLISTITEM}"]`,
        contentElement: '[data-numbered-content]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': NUMBEREDLISTITEM,
      }),
      [
        'span',
        {
          'data-numbered-marker': '',
          contenteditable: 'false',
          'aria-hidden': 'true',
        },
      ],
      [
        'div',
        {
          'data-numbered-content': '',
        },
        0,
      ],
    ];
  },

  addInputRules() {
    return [
      textblockTypeInputRule({
        find: /^\s*1\.\s$/,
        type: this.type,
      }),
    ];
  },
});
