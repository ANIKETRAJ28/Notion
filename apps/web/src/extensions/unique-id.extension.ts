import { UniqueID } from '@tiptap/extension-unique-id';

import { BLOCKCONTAINER } from '../constants/block-variable';

export const BlockUniqueID = UniqueID.configure({
  types: [BLOCKCONTAINER],

  attributeName: 'id',

  generateID: () => crypto.randomUUID(),
});
