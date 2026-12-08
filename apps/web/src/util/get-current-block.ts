import type { EditorState } from '@tiptap/pm/state';

import { BLOCKCONTAINER, BLOCKGROUP } from '../constants/block-variable';

/**
 * @description
 * Retrieves the blockContainer containing the current cursor position
 * along with its parent blockGroup and positional information.
 *
 * @param state - The current immutable ProseMirror editor state,
 * containing the document, selection, schema, and plugin states.
 *
 * @returns The current block, its parent group, document boundaries,
 * hierarchy depths, sibling index, and relative cursor offset.
 * Returns null if the selection is not collapsed or the cursor
 * is not inside a valid blockContainer and blockGroup structure.
 *
 * @remarks
 * Traverses upward through the document hierarchy to find the nearest
 * blockContainer ancestor of the current cursor position.
 */
export function getCurrentBlock(state: EditorState) {
  /**
   * selection represents the currently selected
   * document range or the current cursor position.
   */
  const { selection } = state;

  /**
   * selection.empty is true when the selection has zero length,
   * meaning its start and end positions are equal.
   */
  if (!selection.empty) {
    return null;
  }

  /**
   * $from is a ResolvedPos (resolved position).
   * Unlike a numeric position, it provides information about
   * surrounding nodes, ancestors, depth, and child indexes.
   */
  const { $from } = selection;

  /**
   * $from.depth represents the depth of the node containing the resolved position.
   * Traverse upwards through the document hierarchy, starting from the cursor's parent node.
   * Depth 0 represents the root document.
   */
  for (let depth = $from.depth; depth > 0; depth--) {
    /**
     * node(depth) returns the ancestor node at the given depth
     * along the path from the document root to the cursor.
     */
    const node = $from.node(depth);

    // node.type.name returns the name registered in the ProseMirror schema for this node type.
    if (node.type.name !== BLOCKCONTAINER) {
      continue;
    }

    const groupDepth = depth - 1;
    // Retrieve the parent node of the current blockContainer.
    const group = $from.node(groupDepth);

    // The parent of a blockContainer should be a blockGroup.
    if (group.type.name !== BLOCKGROUP) {
      return null;
    }

    /**
     * before(depth) returns the absolute document position
     * immediately before the opening boundary of this node.
     */
    const blockStart = $from.before(depth);

    /**
     * after(depth) returns the absolute document position
     * immediately after the closing boundary of this node.
     */
    const blockEnd = $from.after(depth);

    return {
      block: node,
      blockDepth: depth,
      blockStart,
      blockEnd,

      group,
      groupDepth,

      /**
       * index(depth) returns the zero-based child index
       * along the resolved position's path at that depth.
       * Here, it identifies the blockContainer's index inside its parent blockGroup.
       */
      blockIndex: $from.index(groupDepth),

      /**
       * selection.from is the absolute starting position of the selection in the document.
       * Subtracting blockStart gives the cursor's position
       * relative to the blockContainer's outer boundary.
       * This includes structural node boundaries.
       */
      cursorOffset: selection.from - blockStart,
    };
  }
  return null;
}
