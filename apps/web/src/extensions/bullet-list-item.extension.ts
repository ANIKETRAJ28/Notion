import { mergeAttributes, Node, textblockTypeInputRule } from '@tiptap/core';

import { BLOCKCONTENT, BULLETLISTITEM } from '../constants/block-variable';

export const BulletListItem = Node.create({
  name: BULLETLISTITEM,

  group: BLOCKCONTENT,

  content: 'inline*',

  defining: true,

  parseHTML() {
    return [
      {
        tag: `div[data-type="${BULLETLISTITEM}"]`,
        contentElement: '[data-bullet-content]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': BULLETLISTITEM,
      }),
      [
        'span',
        {
          'data-bullet-marker': '',
          contenteditable: 'false',
          'aria-hidden': 'true',
        },
        '•',
      ],
      [
        'div',
        {
          'data-bullet-content': '',
        },
        0,
      ],
    ];
  },

  addInputRules() {
    return [
      textblockTypeInputRule({
        find: /^\s*[-*]\s$/,
        type: this.type,
      }),
    ];
  },
});
