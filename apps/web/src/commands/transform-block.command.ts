import type { Range } from '@tiptap/core';
import type { Command } from '@tiptap/pm/state';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';

import { ATOMIC_BLOCK_TYPES, BLOCKCONTAINER, PARAGRAPH } from '../constants/block-variable';
import type { BlockTransformTarget } from '../schema/block-transform.type';
import { getBlockById } from '../util/get-block-by-id';
import { transformBlockContent } from '../util/transform-block-content';

interface TransformBlockOptions {
  blockId?: string;
  range?: Range;
}

export function transformBlock(target: BlockTransformTarget, range?: Range): Command {
  return executeTransformBlock(target, { range });
}

export function transformBlockById(blockId: string, target: BlockTransformTarget): Command {
  return executeTransformBlock(target, { blockId });
}

function executeTransformBlock(target: BlockTransformTarget, options: TransformBlockOptions = {}): Command {
  return (state, dispatch) => {
    const { schema } = state;
    const { blockId, range } = options;

    const tr = state.tr;

    if (range) {
      if (range.from < 0 || range.to < range.from || range.to > tr.doc.content.size) {
        return false;
      }

      const $start = tr.doc.resolve(range.from);
      const $end = tr.doc.resolve(range.to);

      if (!$start.sameParent($end) || !$start.parent.isTextblock) {
        return false;
      }

      tr.delete(range.from, range.to);

      tr.setSelection(TextSelection.create(tr.doc, range.from));
    }

    const { selection } = tr;

    let container;
    let containerStart: number;
    let containerEnd: number;

    if (blockId) {
      const current = getBlockById(tr.doc, blockId);

      if (!current) {
        return false;
      }

      container = current.block;
      containerStart = current.blockStart;
      containerEnd = current.blockEnd;
    } else {
      const { $from, $to } = selection;

      let containerDepth = $from.depth;

      while (containerDepth > 0 && $from.node(containerDepth).type.name !== BLOCKCONTAINER) {
        containerDepth--;
      }

      if (containerDepth === 0) {
        return false;
      }

      container = $from.node(containerDepth);
      containerStart = $from.before(containerDepth);
      containerEnd = $from.after(containerDepth);

      const contentStart = containerStart + 1;
      const contentEnd = contentStart + container.child(0).nodeSize;

      if ($from.pos < contentStart || $to.pos > contentEnd) {
        return false;
      }
    }

    const currentContent = container.child(0);
    const childGroup = container.maybeChild(1);

    const newContent = transformBlockContent(schema, currentContent, target);

    if (!newContent) {
      return false;
    }

    const updatedContainer = schema.nodes[BLOCKCONTAINER].createChecked(
      container.attrs,
      childGroup ? [newContent, childGroup] : [newContent],
      container.marks,
    );

    if (!dispatch) {
      return true;
    }

    if (ATOMIC_BLOCK_TYPES.has(target.type) && !blockId) {
      const paragraph = schema.nodes[PARAGRAPH].createChecked();

      const paragraphContainer = schema.nodes[BLOCKCONTAINER].createChecked(null, [paragraph]);

      tr.replaceWith(containerStart, containerEnd, [updatedContainer, paragraphContainer]);

      const paragraphStart = containerStart + updatedContainer.nodeSize;

      tr.setSelection(TextSelection.create(tr.doc, paragraphStart + 2));
    } else {
      tr.replaceWith(containerStart, containerEnd, updatedContainer);

      const contentPosition = containerStart + 1;

      if (newContent.isTextblock) {
        const textStart = contentPosition + 1;

        const cursorOffset =
          blockId || selection instanceof NodeSelection ? 0 : Math.max(0, selection.from - textStart);

        const safeOffset = Math.min(cursorOffset, newContent.content.size);

        tr.setSelection(TextSelection.create(tr.doc, textStart + safeOffset));
      } else if (NodeSelection.isSelectable(newContent)) {
        tr.setSelection(NodeSelection.create(tr.doc, contentPosition));
      }
    }

    dispatch(tr.scrollIntoView());

    return true;
  };
}
