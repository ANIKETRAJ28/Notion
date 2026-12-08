import { Fragment, type Node as ProseMirrorNode, type Schema } from '@tiptap/pm/model';

import { ATOMIC_BLOCK_TYPES, CODEBLOCK } from '../constants/block-variable';
import type { BlockTransformTarget } from '../schema/block-transform.type';

export function transformBlockContent(
  schema: Schema,
  currentContent: ProseMirrorNode,
  target: BlockTransformTarget,
): ProseMirrorNode | null {
  const targetNodeType = schema.nodes[target.type];

  if (!targetNodeType) {
    return null;
  }

  // Handle atomic blocks.
  if (ATOMIC_BLOCK_TYPES.has(target.type)) {
    if (currentContent.content.size > 0) {
      return null;
    }

    return targetNodeType.createChecked(target.attrs ?? null);
  }

  let content = currentContent.content;

  // Rich text -> Code block.
  if (target.type === CODEBLOCK) {
    const text = currentContent.textBetween(0, currentContent.content.size, '\n', '\n');

    content = text ? Fragment.from(schema.text(text)) : Fragment.empty;
  }

  // Atomic block -> Text block.
  if (ATOMIC_BLOCK_TYPES.has(currentContent.type.name)) {
    content = Fragment.empty;
  }

  // Ensure the target node supports the resulting content.
  if (!targetNodeType.validContent(content)) {
    return null;
  }

  return targetNodeType.createChecked(target.attrs ?? null, content);
}
