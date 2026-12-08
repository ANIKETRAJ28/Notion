import { Fragment } from '@tiptap/pm/model';
import type { Command } from '@tiptap/pm/state';
import { TextSelection } from '@tiptap/pm/state';

import {
  ATOMIC_BLOCK_TYPES,
  BLOCKCONTAINER,
  BLOCKGROUP,
  CODEBLOCK,
  MERGEABLE_BLOCK_TYPES,
  PARAGRAPH,
  RESETTABLE_BLOCK_TYPES,
} from '../constants/block-variable';
import { getCurrentBlock } from '../util/get-current-block';
import { getPreviousBlock } from '../util/get-previous-block';
import { outdentBlock } from './outdent-block.command';

/**
 * A ProseMirror Command receives the current EditorState and an optional dispatch function.
 *
 * @param state - The current ProseMirror editor state.
 * @param dispatch - Optional function used to dispatch a transaction.
 *
 * @returns true when the command handles the operation.
 * @returns false to allow other commands or default behavior.
 *
 * @remark
 * When dispatch is undefined, the command should only check whether
 * the operation can be handled without changing state.
 */
export const backspaceBlock: Command = (state, dispatch) => {
  /**
   * The schema defines the registered node and mark types,
   * their attributes, and their allowed content structures.
   *
   * selection represents the currently selected document
   * range or the current cursor position.
   */
  const { selection, schema } = state;

  /**
   * TextSelection represents a cursor or a text selection.
   * Allow normal deletion when text or an entire node is selected.
   */
  if (!(selection instanceof TextSelection) || !selection.empty) {
    return false;
  }

  /**
   * $from is a ResolvedPos representing the selection's starting
   * position, providing access to its parent, ancestors, and offsets.
   */
  const { $from } = selection;

  /**
   * parentOffset represents the position relative to the beginning
   * of the immediate parent node's content.
   * Allow normal character deletion when the cursor is not at the start.
   */
  if ($from.parentOffset !== 0) {
    return false;
  }

  const current = getCurrentBlock(state);

  if (!current) {
    return false;
  }

  const { block, blockStart, blockEnd, blockIndex, groupDepth } = current;

  /**
   * child(index) returns the child node at the given index.
   * It throws an error if that child does not exist.
   * The first child of our blockContainer is its content node.
   */
  const contentNode = block.child(0);

  /**
   * maybeChild(index) returns the child node if it exists,
   * otherwise returns null instead of throwing an error.
   * The optional second child is the nested blockGroup.
   */
  const childGroup = block.maybeChild(1);

  /**
   * Convert a code block into a paragraph when Backspace is
   * pressed at the beginning of its content.
   */
  if (contentNode.type.name === CODEBLOCK) {
    if (dispatch) {
      // state.tr creates a new Transaction based on the current editor state.
      const tr = state.tr;
      /**
       * setNodeMarkup(position, type, attrs) changes the node
       * type and attributes at the specified document position.
       *
       * blockStart + 1 points to the content node inside the blockContainer.
       *
       * schema.nodes[PARAGRAPH] retrieves the registered
       * paragraph NodeType from the schema.
       *
       * null uses the new node type's default attributes.
       * The existing content is preserved if it is valid for the new node type.
       */
      tr.setNodeMarkup(blockStart + 1, schema.nodes[PARAGRAPH], null);

      /**
       * scrollIntoView() marks the transaction so the editor
       * scrolls the resulting selection into view.
       * dispatch applies the transaction to the editor.
       */
      dispatch(tr.scrollIntoView());
    }

    return true;
  }

  // Only handle supported text blocks.
  if (!MERGEABLE_BLOCK_TYPES.has(contentNode.type.name)) {
    return false;
  }

  // Convert formatted blocks into paragraphs.
  if (RESETTABLE_BLOCK_TYPES.has(contentNode.type.name)) {
    if (dispatch) {
      const tr = state.tr;

      /**
       * Change only the content node's type to paragraph,
       * preserving its content and the surrounding container.
       */
      tr.setNodeMarkup(blockStart + 1, schema.nodes[PARAGRAPH], null);

      dispatch(tr.scrollIntoView());
    }

    return true;
  }

  // Un-nest the first paragraph in a nested group.
  if (groupDepth > 1 && blockIndex === 0) {
    return outdentBlock(state, dispatch);
  }

  // Find the previous visible block.
  const previous = getPreviousBlock(state);

  if (!previous) {
    return true;
  }

  const { block: previousBlock, blockStart: previousBlockStart, blockEnd: previousBlockEnd } = previous;

  /**
   * Retrieve the previous block's required content node
   * and its optional nested blockGroup.
   */
  const previousContent = previousBlock.child(0);
  const previousChildren = previousBlock.maybeChild(1);

  // Remove a preceding atomic block instead of merging.
  if (ATOMIC_BLOCK_TYPES.has(previousContent.type.name)) {
    if (dispatch) {
      const tr = state.tr;

      if (previousChildren) {
        /**
         * Replace the atomic content node with a paragraph
         * while preserving its surrounding blockContainer
        // and nested descendants.
         */
        tr.setNodeMarkup(previousBlockStart + 1, schema.nodes[PARAGRAPH], null);
      } else {
        /**
         * delete(from, to) removes the document content
         * between the two absolute positions.
         * These positions include the blockContainer's
         * boundaries, so the entire block is removed.
         */
        tr.delete(previousBlockStart, previousBlockEnd);
      }

      dispatch(tr.scrollIntoView());
    }

    return true;
  }

  // Handle Backspace when the previous block is a code block.
  if (previousContent.type.name === CODEBLOCK) {
    // Prevent accidental deletion of nested children.
    if (childGroup) {
      return true;
    }

    // Without dispatch, only report that the command can handle this operation.
    if (!dispatch) {
      return true;
    }

    const tr = state.tr;

    /**
     * Extract plain text because code blocks do not support
     * rich-text marks such as bold, italic, and links.
     */
    const text = contentNode.textBetween(0, contentNode.content.size, '\n', '\n');

    /**
     * Move the cursor to the end of the previous code block.
     * previousBlockStart + 1 points to the code block node.
     * previousBlockStart + 2 points to its inner content.
     *
     * Adding content.size gives the end of that content.
     */
    const cursorPosition = previousBlockStart + 2 + previousContent.content.size;

    // Remove the current empty block.
    tr.delete(blockStart, blockEnd);

    // Insert the current paragraph's text into the previous code block.
    if (text.length > 0) {
      tr.insert(cursorPosition, schema.text(text));
    }

    /**
     * TextSelection.create(doc, position) creates a collapsed
     * text selection (cursor) at the specified position.
     *
     * tr.doc is the document after the transaction's changes.
     * Use it instead of state.doc when setting a selection
     * after modifying the document.
     */
    tr.setSelection(TextSelection.create(tr.doc, cursorPosition));

    dispatch(tr.scrollIntoView());

    return true;
  }

  // Validate the previous block.
  if (!MERGEABLE_BLOCK_TYPES.has(previousContent.type.name)) {
    return true;
  }

  /**
   * Merge inline content.
   * Fragment.append(otherFragment) combines two fragments
   * and returns a new Fragment without mutating either.
   *
   * This preserves the inline nodes and their marks,
   * unlike merging only their plain text.
   */
  const mergedContent = previousContent.content.append(contentNode.content);

  /**
   * validContent(fragment) checks whether the fragment
   * satisfies the NodeType's schema-defined content rules.
   *
   * For example, a paragraph may accept inline nodes
   * but not arbitrary block-level nodes.
   */
  if (!previousContent.type.validContent(mergedContent)) {
    return true;
  }

  /**
   * node.copy(content) creates a node with the same type,
   * attributes, and marks, but with the supplied content.
   *
   * ProseMirror nodes are immutable, so the original node
   * is not modified.
   */
  const updatedContent = previousContent.copy(mergedContent);

  /**
   * Preserve children from both blocks.
   *
   * Fragment is an immutable collection of ProseMirror nodes.
   * Here, it represents the nested blockContainers that
   * should be preserved after merging the two blocks.
   */
  let mergedChildren: Fragment | null = null;

  if (previousChildren && childGroup) {
    // Combine the previous block's children with the current block's children.
    mergedChildren = previousChildren.content.append(childGroup.content);
  } else if (previousChildren) {
    mergedChildren = previousChildren.content;
  } else if (childGroup) {
    mergedChildren = childGroup.content;
  }

  /**
   * NodeType.createChecked(attrs, content, marks) creates
   * a new node and validates its content against the schema.
   * It throws an error if the supplied content is invalid.
   *
   * node.attrs contains the attributes stored on a node.
   *
   * Reuse the existing group's attributes where available.
   */

  const updatedChildGroup = mergedChildren
    ? schema.nodes[BLOCKGROUP].createChecked(previousChildren?.attrs ?? childGroup?.attrs ?? null, mergedChildren)
    : null;

  /**
   * Create a new blockContainer using the previous block's
   * attributes and marks.
   *
   * Its first child is the merged content node.
   * Its optional second child is the merged blockGroup.
   *
   * node.marks contains the marks associated with the node.
   */
  const updatedBlock = schema.nodes[BLOCKCONTAINER].createChecked(
    previousBlock.attrs,
    updatedChildGroup ? [updatedContent, updatedChildGroup] : [updatedContent],
    previousBlock.marks,
  );

  if (!dispatch) {
    return true;
  }

  // Create a transaction to perform the document changes.
  const tr = state.tr;

  /**
   * Delete the current block first.
   * Remove the entire current blockContainer from the document.
   */
  tr.delete(blockStart, blockEnd);

  // Update the previous visible block.
  /**
   * replaceWith(from, to, content) replaces the document
   * range with the supplied node or fragment.
   *
   * Replace the previous blockContainer with the newly
   * constructed container containing merged content
   * and preserved nested children.
   */
  tr.replaceWith(previousBlockStart, previousBlockEnd, updatedBlock);

  /**
   * Restore the cursor at the merge boundary.
   * Calculate the end of the previous block's original content
   * so the cursor appears between the original and appended text.
   */
  const cursorPosition = previousBlockStart + 2 + previousContent.content.size;

  /**
   * Create the cursor selection against the updated document
   * and assign it to the transaction.
   */
  tr.setSelection(TextSelection.create(tr.doc, cursorPosition));

  /**
   * Apply all accumulated document and selection changes
   * together as a single transaction.
   */
  dispatch(tr.scrollIntoView());

  return true;
};
