import { Fragment, type Node as ProseMirrorNode } from '@tiptap/pm/model';

import { BLOCKCONTAINER } from '../constants/block-variable';

export function cloneBlock(node: ProseMirrorNode): ProseMirrorNode {
  if (node.isText) {
    return node;
  }

  const children: ProseMirrorNode[] = [];

  node.forEach((child) => {
    children.push(cloneBlock(child));
  });

  const attrs =
    node.type.name === BLOCKCONTAINER
      ? {
          ...node.attrs,
          id: crypto.randomUUID(),
        }
      : node.attrs;

  return node.type.createChecked(attrs, Fragment.fromArray(children), node.marks);
}
