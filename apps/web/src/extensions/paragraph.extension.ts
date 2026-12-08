import Paragraph from '@tiptap/extension-paragraph';

import { BLOCKCONTENT } from '../constants/block-variable';

export const BlockParagraph = Paragraph.extend({
  group: BLOCKCONTENT,
});
