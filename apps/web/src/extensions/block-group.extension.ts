import { mergeAttributes, Node } from '@tiptap/core';

import { BLOCKCONTAINER, BLOCKGROUP } from '../constants/block-variable';

export const BlockGroup = Node.create({
  name: BLOCKGROUP,
  content: `${BLOCKCONTAINER}+`,
  parseHTML() {
    return [
      {
        tag: `div[data-type="${BLOCKGROUP}"]`,
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': BLOCKGROUP,
      }),
      0,
    ];
  },
});
