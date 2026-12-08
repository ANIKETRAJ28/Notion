import Heading from '@tiptap/extension-heading';

import { BLOCKCONTENT } from '../constants/block-variable';

export const BlockHeading = Heading.extend({
  group: BLOCKCONTENT,
}).configure({
  levels: [1, 2, 3, 4],
});
