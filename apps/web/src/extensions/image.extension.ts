import { mergeAttributes, Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';

import { ImageBlockView } from '../components/editor/node-views/ImageBlockView';
import { BLOCKCONTENT, IMAGE } from '../constants/block-variable';

export const BlockImage = Node.create({
  name: IMAGE,

  group: BLOCKCONTENT,

  atom: true,

  selectable: true,

  defining: true,

  draggable: false,

  addAttributes() {
    return {
      src: {
        default: null,
      },

      alt: {
        default: '',
      },

      caption: {
        default: '',
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: `figure[data-type="${IMAGE}"]`,

        getAttrs: (element) => {
          const image = element.querySelector('img');
          const caption = element.querySelector('figcaption');

          return {
            src: image?.getAttribute('src') ?? null,
            alt: image?.getAttribute('alt') ?? '',
            caption: caption?.textContent ?? '',
          };
        },
      },

      {
        tag: 'img[src]',

        getAttrs: (element) => ({
          src: element.getAttribute('src'),
          alt: element.getAttribute('alt') ?? '',
          caption: '',
        }),
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    const { src, alt, caption } = node.attrs;

    return [
      'figure',

      mergeAttributes(HTMLAttributes, {
        'data-type': IMAGE,
      }),

      src ? ['img', { src, alt }] : ['span', {}, 'No image'],

      ['figcaption', {}, caption],
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageBlockView);
  },
});
