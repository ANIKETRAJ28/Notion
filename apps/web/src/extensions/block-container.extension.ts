import { mergeAttributes, Node } from '@tiptap/core';

import { BLOCKCONTAINER, BLOCKCONTENT, BLOCKGROUP } from '../constants/block-variable';

export const BlockContainer = Node.create({
  name: BLOCKCONTAINER,
  content: `${BLOCKCONTENT} ${BLOCKGROUP}?`,
  defining: true,
  parseHTML() {
    return [
      {
        tag: `div[data-type="${BLOCKCONTAINER}"]`,
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': BLOCKCONTAINER,
      }),
      0,
    ];
  },
});
