import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import type { EditorState } from '@tiptap/pm/state';

import { BLOCKCONTAINER, BLOCKGROUP } from '../constants/block-variable';
import { getCurrentBlock } from './get-current-block';

interface PreviousBlock {
  block: ProseMirrorNode;
  blockStart: number;
  blockEnd: number;
}

/**
 * Finds the previous block in document order,
 * considering the nested block hierarchy.
 */
export function getPreviousBlock(state: EditorState): PreviousBlock | null {
  const current = getCurrentBlock(state);

  if (!current) {
    return null;
  }

  const { group, groupDepth, blockIndex, blockStart } = current;

  // If the current block is the first child, return its parent.
  if (blockIndex === 0) {
    // The first root-level block has no previous block.
    if (groupDepth <= 1) {
      return null;
    }

    const { $from } = state.selection;

    // Locate the parent blockContainer in the document hierarchy.
    const parentDepth = groupDepth - 1;
    const parentBlock = $from.node(parentDepth);

    if (parentBlock.type.name !== BLOCKCONTAINER) {
      return null;
    }

    return {
      block: parentBlock,
      blockStart: $from.before(parentDepth),
      blockEnd: $from.after(parentDepth),
    };
  }

  // Find the previous sibling and calculate its starting position.
  let previousBlock = group.child(blockIndex - 1);
  let previousBlockStart = blockStart - previousBlock.nodeSize;

  /**
   * Traverse the previous sibling's nested children
   * to find its deepest last descendant.
   */
  while (true) {
    const childGroup = previousBlock.maybeChild(1);

    if (!childGroup || childGroup.type.name !== BLOCKGROUP || childGroup.childCount === 0) {
      break;
    }

    const lastChild = childGroup.lastChild;

    if (!lastChild) {
      break;
    }

    /**
     * Calculate the last child's starting position by subtracting
     * its nodeSize and the two closing boundaries of the
     * blockContainer and blockGroup from the parent's end position.
     */
    previousBlockStart += previousBlock.nodeSize - 2 - lastChild.nodeSize;

    previousBlock = lastChild;
  }

  // Return the previous block with its absolute document boundaries.
  return {
    block: previousBlock,
    blockStart: previousBlockStart,
    blockEnd: previousBlockStart + previousBlock.nodeSize,
  };
}
