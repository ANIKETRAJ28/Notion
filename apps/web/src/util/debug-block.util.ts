import type { Editor } from '@tiptap/core';

import { BLOCKCONTAINER } from '../constants/block-variable';

export function debugBlocks(editor: Editor) {
  const blocks: {
    id: string | null;
    type: string;
    text: string;
    position: number;
    attributes: Record<string, unknown>;
  }[] = [];

  editor.state.doc.descendants((node, position) => {
    if (node.type.name !== BLOCKCONTAINER) {
      return;
    }

    const contentNode = node.child(0);

    blocks.push({
      id: node.attrs.id,
      type: contentNode.type.name,
      text: contentNode.textContent,
      position,
      attributes: { ...contentNode.attrs },
    });
  });

  console.table(blocks);
}
