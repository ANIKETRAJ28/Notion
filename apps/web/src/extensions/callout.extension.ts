import { mergeAttributes, Node, textblockTypeInputRule } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';

import { CalloutBlockView } from '../components/editor/node-views/CalloutBlockView';
import { BLOCKCONTENT, CALLOUT } from '../constants/block-variable';
import { DEFAULT_CALLOUT_ICON } from '../constants/callout-icons';

export const Callout = Node.create({
  name: CALLOUT,

  group: BLOCKCONTENT,

  content: 'inline*',

  defining: true,

  addAttributes() {
    return {
      icon: {
        default: DEFAULT_CALLOUT_ICON,

        parseHTML: (element) => element.getAttribute('data-icon') ?? DEFAULT_CALLOUT_ICON,

        renderHTML: (attributes) => ({
          'data-icon': attributes.icon,
        }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: `div[data-type="${CALLOUT}"]`,
        contentElement: '[data-callout-content]',
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'div',

      mergeAttributes(HTMLAttributes, {
        'data-type': CALLOUT,
      }),

      [
        'span',
        {
          'data-callout-icon': '',
          contenteditable: 'false',
        },
        node.attrs.icon,
      ],

      [
        'div',
        {
          'data-callout-content': '',
        },
        0,
      ],
    ];
  },

  addInputRules() {
    return [
      textblockTypeInputRule({
        find: /^\s*!\s$/,
        type: this.type,
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(CalloutBlockView);
  },
});
