import { Fragment } from '@tiptap/pm/model';
import type { Command } from '@tiptap/pm/state';
import { TextSelection } from '@tiptap/pm/state';

import { getCurrentBlock } from '../util/get-current-block';

export const indentBlock: Command = (state, dispatch) => {
  const current = getCurrentBlock(state);

  if (!current) {
    return false;
  }

  const { block, blockStart, blockEnd, blockIndex, group, cursorOffset } = current;

  // The first sibling cannot be nested.
  if (blockIndex === 0) {
    return false;
  }

  const previousBlock = group.child(blockIndex - 1);

  const previousBlockStart = blockStart - previousBlock.nodeSize;

  const previousContent = previousBlock.child(0);
  const previousChildren = previousBlock.maybeChild(1);

  const updatedChildren = previousChildren
    ? previousChildren.content.append(Fragment.from(block))
    : Fragment.from(block);

  const newChildGroup = state.schema.nodes.blockGroup.createChecked(previousChildren?.attrs ?? null, updatedChildren);

  const updatedPreviousBlock = state.schema.nodes.blockContainer.createChecked(
    previousBlock.attrs,
    [previousContent, newChildGroup],
    previousBlock.marks,
  );

  if (!dispatch) {
    return true;
  }

  const tr = state.tr;

  tr.replaceWith(previousBlockStart, blockEnd, updatedPreviousBlock);

  const newBlockStart = previousBlockStart + 1 + previousContent.nodeSize + 1 + (previousChildren?.content.size ?? 0);

  tr.setSelection(TextSelection.create(tr.doc, newBlockStart + cursorOffset));

  dispatch(tr.scrollIntoView());

  return true;
};
