import type { JSONContent } from '@tiptap/core';

import type { SyncBlock } from '@/schema/block.type';

import { BLOCKCONTAINER, BLOCKGROUP, DOCUMENT } from '../constants/block-variable';
import { getBlockType } from './block-type-mapping';

// Converts a nested Tiptap document into a flat block snapshot.
export function serializeBlocks(document: JSONContent): SyncBlock[] {
  if (document.type !== DOCUMENT) {
    throw new Error('Invalid editor document');
  }

  const rootGroup = document.content?.[0];

  if (document.content?.length !== 1 || rootGroup?.type !== BLOCKGROUP) {
    throw new Error('Invalid root block group');
  }

  const blocks: SyncBlock[] = [];
  const visited = new Set<string>();

  serializeBlockGroup(rootGroup, null, blocks, visited);

  return blocks;
}

// Traverses a block group while maintaining parent IDs and sibling order.
function serializeBlockGroup(
  group: JSONContent,
  parentBlockId: string | null,
  blocks: SyncBlock[],
  visited: Set<string>,
): void {
  if (group.type !== BLOCKGROUP) {
    throw new Error('Invalid block group');
  }

  const containers = group.content ?? [];

  if (containers.length === 0) {
    throw new Error('Block group cannot be empty');
  }

  for (const [order, container] of containers.entries()) {
    serializeBlockContainer(container, parentBlockId, order, blocks, visited);
  }
}

// Extracts the current block and recursively serializes its children.
function serializeBlockContainer(
  container: JSONContent,
  parentBlockId: string | null,
  order: number,
  blocks: SyncBlock[],
  visited: Set<string>,
): void {
  if (container.type !== BLOCKCONTAINER) {
    throw new Error('Invalid block container');
  }

  const blockId = container.attrs?.id;

  if (typeof blockId !== 'string' || !blockId.trim()) {
    throw new Error('Block container ID is missing');
  }

  if (visited.has(blockId)) {
    throw new Error(`Duplicate block ID: ${blockId}`);
  }

  visited.add(blockId);

  const children = container.content ?? [];

  if (children.length < 1 || children.length > 2) {
    throw new Error(`Invalid block container structure: ${blockId}`);
  }

  const blockContent = children[0];

  if (!blockContent) {
    throw new Error(`Block content is missing: ${blockId}`);
  }

  const blockType = getBlockType(blockContent);

  blocks.push({
    id: blockId,
    parent_block_id: parentBlockId,
    type: blockType,
    content: blockContent,
    order,
  });

  const childGroup = children[1];

  if (childGroup) {
    serializeBlockGroup(childGroup, blockId, blocks, visited);
  }
}
