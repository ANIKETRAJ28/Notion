import type { Command } from '@tiptap/pm/state';
import { Selection, TextSelection } from '@tiptap/pm/state';

import { BLOCKCONTAINER, PARAGRAPH } from '../constants/block-variable';
import { getBlockById } from '../util/get-block-by-id';

export function deleteBlock(blockId: string): Command {
  return (state, dispatch) => {
    const { doc, schema } = state;

    const current = getBlockById(doc, blockId);

    if (!current) {
      return false;
    }

    const { blockStart, blockEnd, group, groupDepth, groupStart, groupEnd, blockIndex } = current;

    if (!dispatch) {
      return true;
    }

    const tr = state.tr;

    // Case 1: The group contains multiple blocks.
    if (group.childCount > 1) {
      tr.delete(blockStart, blockEnd);

      const position = tr.mapping.map(blockStart);

      const bias = blockIndex > 0 ? -1 : 1;

      tr.setSelection(Selection.near(tr.doc.resolve(position), bias));

      dispatch(tr.scrollIntoView());

      return true;
    }

    // Case 2: The target is the only block
    // inside a nested block group.
    if (groupDepth > 1) {
      tr.delete(groupStart, groupEnd);

      const position = tr.mapping.map(groupStart);

      tr.setSelection(Selection.near(tr.doc.resolve(position), -1));

      dispatch(tr.scrollIntoView());

      return true;
    }

    // Case 3: The target is the only root block.
    const paragraph = schema.nodes[PARAGRAPH].createChecked();

    const newContainer = schema.nodes[BLOCKCONTAINER].createChecked(null, [paragraph]);

    tr.replaceWith(blockStart, blockEnd, newContainer);

    tr.setSelection(TextSelection.create(tr.doc, blockStart + 2));

    dispatch(tr.scrollIntoView());

    return true;
  };
}
