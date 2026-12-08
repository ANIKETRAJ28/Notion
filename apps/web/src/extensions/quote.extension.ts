import { mergeAttributes, Node, textblockTypeInputRule } from '@tiptap/core';

import { BLOCKCONTENT, QUOTE } from '../constants/block-variable';

export const Quote = Node.create({
  name: QUOTE,

  group: BLOCKCONTENT,

  content: 'inline*',

  defining: true,

  parseHTML() {
    return [
      {
        tag: 'blockquote',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'blockquote',
      mergeAttributes(HTMLAttributes, {
        'data-type': QUOTE,
      }),
      0,
    ];
  },

  addInputRules() {
    return [
      textblockTypeInputRule({
        find: /^\s*>\s$/,
        type: this.type,
      }),
    ];
  },
});
