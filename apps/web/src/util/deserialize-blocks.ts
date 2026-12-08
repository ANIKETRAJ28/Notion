import type { JSONContent } from '@tiptap/core';

import type { Block } from '@/schema/block.type';

import { BLOCKCONTAINER, BLOCKGROUP, DOCUMENT, PARAGRAPH } from '../constants/block-variable';
import { getBlockType } from './block-type-mapping';

// Creates the initial document for an empty page.
export function createEmptyDocument(): JSONContent {
  return {
    type: DOCUMENT,
    content: [
      {
        type: BLOCKGROUP,
        content: [
          {
            type: BLOCKCONTAINER,
            attrs: {
              id: crypto.randomUUID(),
            },
            content: [
              {
                type: PARAGRAPH,
              },
            ],
          },
        ],
      },
    ],
  };
}

// Converts flat database records into a nested Tiptap document.
export function deserializeBlocks(blocks: Block[]): JSONContent {
  if (blocks.length === 0) {
    return createEmptyDocument();
  }

  const blockMap = new Map<string, Block>();

  const childrenMap = new Map<string | null, Block[]>();

  for (const block of blocks) {
    if (blockMap.has(block.id)) {
      throw new Error(`Duplicate block ID: ${block.id}`);
    }

    blockMap.set(block.id, block);
  }

  // Group blocks by their parent while preserving database order.
  for (const block of blocks) {
    const parentId = block.parent_block_id;

    if (parentId !== null && !blockMap.has(parentId)) {
      throw new Error(`Parent block not found: ${parentId}`);
    }

    const siblings = childrenMap.get(parentId) ?? [];

    siblings.push(block);

    childrenMap.set(parentId, siblings);
  }

  const visited = new Set<string>();

  const rootBlocks = childrenMap.get(null) ?? [];

  const content = rootBlocks.map((block) => createBlockContainer(block, childrenMap, visited));

  // Detect unreachable blocks caused by circular relationships.
  if (visited.size !== blocks.length) {
    throw new Error('Invalid or circular block hierarchy');
  }

  return {
    type: DOCUMENT,
    content: [
      {
        type: BLOCKGROUP,
        content,
      },
    ],
  };
}

// Recursively builds a block container and its nested children.
function createBlockContainer(
  block: Block,
  childrenMap: Map<string | null, Block[]>,
  visited: Set<string>,
): JSONContent {
  if (visited.has(block.id)) {
    throw new Error(`Circular block hierarchy: ${block.id}`);
  }

  visited.add(block.id);

  const blockContent = getBlockContent(block);

  const content: JSONContent[] = [blockContent];

  const children = childrenMap.get(block.id) ?? [];

  if (children.length > 0) {
    content.push({
      type: BLOCKGROUP,
      content: children.map((child) => createBlockContainer(child, childrenMap, visited)),
    });
  }

  return {
    type: BLOCKCONTAINER,
    attrs: {
      id: block.id,
    },
    content,
  };
}

// Validates that the persisted content matches its block type.
function getBlockContent(block: Block): JSONContent {
  const content = block.content as JSONContent;

  const blockType = getBlockType(content);

  if (blockType !== block.type) {
    throw new Error(`Content type mismatch for block: ${block.id}`);
  }

  return content;
}
