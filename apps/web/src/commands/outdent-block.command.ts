import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Fragment } from '@tiptap/pm/model';
import type { Command } from '@tiptap/pm/state';
import { TextSelection } from '@tiptap/pm/state';

import { BLOCKCONTAINER, BLOCKGROUP } from '../constants/block-variable';
import { getCurrentBlock } from '../util/get-current-block';

export const outdentBlock: Command = (state, dispatch) => {
  const current = getCurrentBlock(state);

  if (!current) {
    return false;
  }

  const { block, group, groupDepth, blockIndex, cursorOffset } = current;

  // Root-level blocks cannot be outdented.
  if (groupDepth <= 1) {
    return false;
  }

  const { $from } = state.selection;
  const { schema } = state;

  // Locate the parent blockContainer and its document boundaries.
  const parentBlockDepth = groupDepth - 1;
  const parentBlock = $from.node(parentBlockDepth);

  if (parentBlock.type.name !== BLOCKCONTAINER) {
    return false;
  }

  const parentBlockStart = $from.before(parentBlockDepth);
  const parentBlockEnd = $from.after(parentBlockDepth);

  const parentContent = parentBlock.child(0);
  const currentContent = block.child(0);
  const currentChildren = block.maybeChild(1);

  const precedingNodes: ProseMirrorNode[] = [];
  const followingNodes: ProseMirrorNode[] = [];

  // Separate siblings appearing before and after the current block.
  group.forEach((child, _offset, index) => {
    if (index < blockIndex) {
      precedingNodes.push(child);
    } else if (index > blockIndex) {
      followingNodes.push(child);
    }
  });

  const precedingSiblings = Fragment.fromArray(precedingNodes);
  const followingSiblings = Fragment.fromArray(followingNodes);

  // Preserve existing children and append the following siblings.
  const mergedChildren = (currentChildren?.content ?? Fragment.empty).append(followingSiblings);

  // Keep only the preceding siblings under the original parent.
  const updatedParentChildren =
    precedingSiblings.size > 0
      ? schema.nodes[BLOCKGROUP].createChecked(group.attrs, precedingSiblings, group.marks)
      : null;

  // Reconstruct the original parent with its remaining children.
  const updatedParentBlock = schema.nodes[BLOCKCONTAINER].createChecked(
    parentBlock.attrs,
    updatedParentChildren ? [parentContent, updatedParentChildren] : [parentContent],
    parentBlock.marks,
  );

  // Create the child group for the outdented block.
  const updatedBlockChildren =
    mergedChildren.size > 0
      ? schema.nodes[BLOCKGROUP].createChecked(
          currentChildren?.attrs ?? group.attrs,
          mergedChildren,
          currentChildren?.marks ?? group.marks,
        )
      : null;

  // Reconstruct the outdented block with its updated children.
  const updatedBlock = schema.nodes[BLOCKCONTAINER].createChecked(
    block.attrs,
    updatedBlockChildren ? [currentContent, updatedBlockChildren] : [currentContent],
    block.marks,
  );

  if (!dispatch) {
    return true;
  }

  const tr = state.tr;

  /**
   * Replace the original parent with the updated parent
   * and the outdented block at the same nesting level.
   */
  tr.replaceWith(parentBlockStart, parentBlockEnd, [updatedParentBlock, updatedBlock]);

  // Calculate the outdented block's new starting position.
  const newBlockStart = parentBlockStart + updatedParentBlock.nodeSize;

  // Restore the cursor at its original offset inside the moved block.
  tr.setSelection(TextSelection.create(tr.doc, newBlockStart + cursorOffset));

  dispatch(tr.scrollIntoView());

  return true;
};
