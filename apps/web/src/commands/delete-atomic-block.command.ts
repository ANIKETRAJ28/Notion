import type { Command } from '@tiptap/pm/state';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';

import { ATOMIC_BLOCK_TYPES, BLOCKCONTAINER, BLOCKGROUP, PARAGRAPH } from '../constants/block-variable';

export const deleteAtomicBlock: Command = (state, dispatch) => {
  const { selection, schema } = state;

  if (!(selection instanceof NodeSelection)) {
    return false;
  }

  if (!ATOMIC_BLOCK_TYPES.has(selection.node.type.name)) {
    return false;
  }

  const { $from } = selection;

  const containerDepth = $from.depth;

  const container = $from.node(containerDepth);

  if (container.type.name !== BLOCKCONTAINER) {
    return false;
  }

  const groupDepth = containerDepth - 1;
  const group = $from.node(groupDepth);

  if (group.type.name !== BLOCKGROUP) {
    return false;
  }

  const containerStart = $from.before(containerDepth);

  const containerEnd = $from.after(containerDepth);

  const childGroup = container.maybeChild(1);

  if (!dispatch) {
    return true;
  }

  const tr = state.tr;

  // Preserve children and prevent empty block groups.
  if (childGroup || group.childCount === 1) {
    const paragraph = schema.nodes[PARAGRAPH].createChecked();

    const updatedContainer = schema.nodes[BLOCKCONTAINER].createChecked(
      container.attrs,
      childGroup ? [paragraph, childGroup] : [paragraph],
      container.marks,
    );

    tr.replaceWith(containerStart, containerEnd, updatedContainer);

    tr.setSelection(TextSelection.create(tr.doc, containerStart + 2));
  } else {
    tr.delete(containerStart, containerEnd);

    tr.setSelection(TextSelection.near(tr.doc.resolve(containerStart), -1));
  }

  dispatch(tr.scrollIntoView());

  return true;
};
