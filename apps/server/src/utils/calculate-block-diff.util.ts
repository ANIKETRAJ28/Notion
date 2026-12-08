import { isDeepStrictEqual } from 'node:util';

import { Decimal } from 'decimal.js';

import type { IBlock, IPersistBlock } from '../schema/block.schema.js';

export interface IBlockDiff {
  created: IPersistBlock[];
  updated: IPersistBlock[];
  deleted: string[];
}

export function calculateBlockDiff(existingBlocks: IBlock[], incomingBlocks: IPersistBlock[]): IBlockDiff {
  const existingBlockMap = new Map(existingBlocks.map((block) => [block.id, block]));

  const incomingBlockMap = new Map(incomingBlocks.map((block) => [block.id, block]));

  const created: IPersistBlock[] = [];
  const updated: IPersistBlock[] = [];
  const deleted: string[] = [];

  for (const incomingBlock of incomingBlocks) {
    const existingBlock = existingBlockMap.get(incomingBlock.id);

    // Blocks that do not exist in the database must be created.
    if (!existingBlock) {
      created.push(incomingBlock);
      continue;
    }

    // Existing blocks are updated only when their persisted
    // properties have changed.
    if (hasBlockChanged(existingBlock, incomingBlock)) {
      updated.push(incomingBlock);
    }
  }

  for (const existingBlock of existingBlocks) {
    // Blocks missing from the complete incoming snapshot
    // must be deleted from the database.
    if (!incomingBlockMap.has(existingBlock.id)) {
      deleted.push(existingBlock.id);
    }
  }

  return {
    created,
    updated,
    deleted,
  };
}

// Determines whether any persisted block property has changed.
function hasBlockChanged(existingBlock: IBlock, incomingBlock: IPersistBlock): boolean {
  // Handles indentation, outdentation and reparenting.
  if (existingBlock.parent_block_id !== incomingBlock.parent_block_id) {
    return true;
  }

  // Handles block transformations.
  if (existingBlock.type !== incomingBlock.type) {
    return true;
  }

  // Compare numeric values instead of their string representations.
  // For example, "1000" and "1000.000" represent the same position.
  if (!new Decimal(existingBlock.position).equals(incomingBlock.position)) {
    return true;
  }

  // Deeply compare content without depending on JSON object key order.
  if (!isDeepStrictEqual(existingBlock.content, incomingBlock.content)) {
    return true;
  }

  return false;
}

// Determines whether the snapshot contains any database changes.
export function hasBlockDiff(diff: IBlockDiff): boolean {
  return diff.created.length > 0 || diff.updated.length > 0 || diff.deleted.length > 0;
}
