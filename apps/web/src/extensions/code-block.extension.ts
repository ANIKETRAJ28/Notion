import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { ReactNodeViewRenderer } from '@tiptap/react';

import { CodeBlockView } from '../components/editor/node-views/CodeBlockView';
import { BLOCKCONTENT } from '../constants/block-variable';
import { lowlight } from './lowlight.config';

export const BlockCode = CodeBlockLowlight.extend({
  group: BLOCKCONTENT,

  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockView, {
      contentDOMElementTag: 'code',
    });
  },
}).configure({
  lowlight,

  defaultLanguage: null,

  enableTabIndentation: true,
  tabSize: 2,

  exitOnTripleEnter: false,
  exitOnArrowDown: false,
});
