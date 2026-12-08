import type { Node as ProseMirrorNode } from '@tiptap/pm/model';

import { BLOCKCONTAINER, BLOCKGROUP } from '../constants/block-variable';

export interface BlockLocation {
  block: ProseMirrorNode;
  blockStart: number;
  blockEnd: number;

  group: ProseMirrorNode;
  groupDepth: number;
  groupStart: number;
  groupEnd: number;

  blockIndex: number;
}

export function getBlockById(doc: ProseMirrorNode, blockId: string): BlockLocation | null {
  let result: BlockLocation | null = null;

  doc.descendants((node, position) => {
    if (result) {
      return false;
    }

    if (node.type.name !== BLOCKCONTAINER || node.attrs.id !== blockId) {
      return;
    }

    const $position = doc.resolve(position);

    const group = $position.parent;
    const groupDepth = $position.depth;

    if (group.type.name !== BLOCKGROUP || groupDepth < 1) {
      return false;
    }

    result = {
      block: node,

      blockStart: position,
      blockEnd: position + node.nodeSize,

      group,
      groupDepth,

      groupStart: $position.before(groupDepth),
      groupEnd: $position.after(groupDepth),

      blockIndex: $position.index(groupDepth),
    };

    return false;
  });

  return result;
}
