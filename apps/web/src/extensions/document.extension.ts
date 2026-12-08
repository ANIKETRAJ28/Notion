import { Node } from '@tiptap/core';

import { BLOCKGROUP, DOCUMENT } from '../constants/block-variable';

export const Document = Node.create({
  name: DOCUMENT,
  topNode: true,
  content: BLOCKGROUP,
});
