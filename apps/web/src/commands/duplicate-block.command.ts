import type { Command } from '@tiptap/pm/state';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';

import { cloneBlock } from '../util/clone-block';
import { getBlockById } from '../util/get-block-by-id';

export function duplicateBlock(blockId: string): Command {
  return (state, dispatch) => {
    const current = getBlockById(state.doc, blockId);

    if (!current) {
      return false;
    }

    const { block, blockEnd } = current;

    if (!dispatch) {
      return true;
    }

    const duplicatedBlock = cloneBlock(block);

    const tr = state.tr;

    tr.insert(blockEnd, duplicatedBlock);

    const contentNode = duplicatedBlock.child(0);

    const contentPosition = blockEnd + 1;

    if (contentNode.isTextblock) {
      tr.setSelection(TextSelection.create(tr.doc, contentPosition + 1));
    } else if (NodeSelection.isSelectable(contentNode)) {
      tr.setSelection(NodeSelection.create(tr.doc, contentPosition));
    }

    dispatch(tr.scrollIntoView());

    return true;
  };
}
