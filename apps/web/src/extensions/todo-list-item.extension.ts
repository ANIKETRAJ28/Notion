import { mergeAttributes, Node, textblockTypeInputRule } from '@tiptap/core';

import { BLOCKCONTENT, TODOLISTITEM } from '../constants/block-variable';

export const TodoListItem = Node.create({
  name: TODOLISTITEM,

  group: BLOCKCONTENT,

  content: 'inline*',

  defining: true,

  addAttributes() {
    return {
      checked: {
        default: false,

        parseHTML: (element) => element.getAttribute('data-checked') === 'true',

        renderHTML: (attributes) => ({
          'data-checked': String(attributes.checked),
        }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: `div[data-type="${TODOLISTITEM}"]`,
        contentElement: '[data-todo-content]',
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': TODOLISTITEM,
      }),
      [
        'span',
        {
          'data-todo-marker': '',
          contenteditable: 'false',
        },
        [
          'input',
          {
            type: 'checkbox',
            checked: node.attrs.checked ? 'checked' : null,
          },
        ],
      ],
      [
        'div',
        {
          'data-todo-content': '',
        },
        0,
      ],
    ];
  },

  addInputRules() {
    return [
      textblockTypeInputRule({
        find: /^\s*\[\s?\]\s$/,
        type: this.type,
      }),
    ];
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      let currentNode = node;

      const dom = document.createElement('div');
      dom.dataset.type = TODOLISTITEM;

      const marker = document.createElement('span');
      marker.dataset.todoMarker = '';
      marker.contentEditable = 'false';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.setAttribute('aria-label', 'Mark task complete');

      const contentDOM = document.createElement('div');
      contentDOM.dataset.todoContent = '';

      marker.appendChild(checkbox);

      dom.appendChild(marker);
      dom.appendChild(contentDOM);

      const updateCheckedState = () => {
        const checked = Boolean(currentNode.attrs.checked);

        checkbox.checked = checked;
        checkbox.disabled = !editor.isEditable;
        dom.dataset.checked = String(checked);
      };

      updateCheckedState();

      const handleChange = () => {
        const position = getPos();

        if (typeof position !== 'number' || !editor.isEditable) {
          updateCheckedState();
          return;
        }

        const tr = editor.state.tr;

        tr.setNodeMarkup(position, undefined, {
          ...currentNode.attrs,
          checked: checkbox.checked,
        });

        editor.view.dispatch(tr);
      };

      checkbox.addEventListener('change', handleChange);

      return {
        dom,
        contentDOM,

        update(updatedNode) {
          if (updatedNode.type !== currentNode.type) {
            return false;
          }

          currentNode = updatedNode;

          updateCheckedState();

          return true;
        },

        stopEvent(event) {
          return event.target instanceof globalThis.Node && marker.contains(event.target);
        },

        ignoreMutation(mutation) {
          if (mutation.type === 'selection') {
            return false;
          }

          return !contentDOM.contains(mutation.target);
        },

        destroy() {
          checkbox.removeEventListener('change', handleChange);
        },
      };
    };
  },
});
