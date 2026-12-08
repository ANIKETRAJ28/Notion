import type { Command } from '@tiptap/pm/state';
import { TextSelection } from '@tiptap/pm/state';

import {
  BLOCKCONTAINER,
  CODEBLOCK,
  LIST_BLOCK_TYPES,
  MERGEABLE_BLOCK_TYPES,
  PARAGRAPH,
} from '../constants/block-variable';

export const enterBlock: Command = (state, dispatch) => {
  const { selection, schema } = state;

  if (!(selection instanceof TextSelection)) {
    return false;
  }

  if (!selection.$from.sameParent(selection.$to)) {
    return false;
  }

  const tr = state.tr.deleteSelection();
  const { $from } = tr.selection;

  const contentNode = $from.parent;
  const contentType = contentNode.type.name;

  // Insert a newline inside a code block.
  if (contentType === CODEBLOCK) {
    if (dispatch) {
      tr.insertText('\n');

      dispatch(tr.scrollIntoView());
    }

    return true;
  }

  if (!MERGEABLE_BLOCK_TYPES.has(contentType)) {
    return false;
  }

  const containerDepth = $from.depth - 1;

  if (containerDepth < 1) {
    return false;
  }

  const container = $from.node(containerDepth);

  if (container.type.name !== BLOCKCONTAINER) {
    return false;
  }

  const containerStart = $from.before(containerDepth);
  const containerEnd = $from.after(containerDepth);

  const isListBlock = LIST_BLOCK_TYPES.has(contentType);

  // Convert an empty list item into a paragraph.
  if (isListBlock && contentNode.content.size === 0) {
    if (dispatch) {
      tr.setNodeMarkup(containerStart + 1, schema.nodes[PARAGRAPH], null);

      dispatch(tr.scrollIntoView());
    }

    return true;
  }

  const offset = $from.parentOffset;

  const beforeContent = contentNode.content.cut(0, offset);
  const afterContent = contentNode.content.cut(offset);

  const updatedContent = contentNode.copy(beforeContent);
  const existingChildren = container.maybeChild(1);

  const updatedContainer = schema.nodes[BLOCKCONTAINER].createChecked(
    container.attrs,
    existingChildren ? [updatedContent, existingChildren] : [updatedContent],
    container.marks,
  );

  // Continue the same list type.
  const nextContentType = isListBlock ? contentNode.type : schema.nodes[PARAGRAPH];

  const newContent = nextContentType.createChecked(null, afterContent);

  const newContainer = schema.nodes[BLOCKCONTAINER].createChecked(null, [newContent]);

  if (!dispatch) {
    return true;
  }

  tr.replaceWith(containerStart, containerEnd, [updatedContainer, newContainer]);

  const newContainerStart = containerStart + updatedContainer.nodeSize;

  tr.setSelection(TextSelection.create(tr.doc, newContainerStart + 2));

  dispatch(tr.scrollIntoView());

  return true;
};
