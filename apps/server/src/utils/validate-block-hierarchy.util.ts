import type { ISyncBlock } from '../schema/block.schema.js';
import { AppError } from './app-error.util.js';

export function validateBlockHierarchy(blocks: ISyncBlock[]): void {
  const blockMap = new Map<string, ISyncBlock>();
  const siblingGroups = new Map<string | null, ISyncBlock[]>();

  for (const block of blocks) {
    // Prevent duplicate block IDs.
    if (blockMap.has(block.id)) {
      throw new AppError(`Duplicate block ID: ${block.id}`, 400);
    }

    // Prevent a block from being its own parent.
    if (block.parent_block_id === block.id) {
      throw new AppError('A block cannot be its own parent', 400);
    }

    blockMap.set(block.id, block);

    // Group blocks belonging to the same parent.
    const siblings = siblingGroups.get(block.parent_block_id) ?? [];

    siblings.push(block);

    siblingGroups.set(block.parent_block_id, siblings);
  }

  // Validate that every parent exists in the incoming snapshot.
  for (const block of blocks) {
    if (block.parent_block_id !== null && !blockMap.has(block.parent_block_id)) {
      throw new AppError(`Parent block not found for block: ${block.id}`, 400);
    }
  }

  validateCircularHierarchy(blockMap);
  validateSiblingOrder(siblingGroups);
}

// Detects circular relationships between blocks.
function validateCircularHierarchy(blockMap: Map<string, ISyncBlock>): void {
  // Stores blocks whose complete parent chain has been validated.
  const validated = new Set<string>();

  for (const blockId of blockMap.keys()) {
    if (validated.has(blockId)) {
      continue;
    }

    // Stores blocks visited in the current parent chain.
    const visiting = new Set<string>();

    let currentBlockId: string | null = blockId;

    while (currentBlockId !== null) {
      // This parent chain has already been validated.
      if (validated.has(currentBlockId)) {
        break;
      }

      // Revisiting a block in the same chain indicates a cycle.
      if (visiting.has(currentBlockId)) {
        throw new AppError(`Circular block hierarchy detected at block: ${currentBlockId}`, 400);
      }

      visiting.add(currentBlockId);

      const currentBlock = blockMap.get(currentBlockId);

      if (!currentBlock) {
        throw new AppError(`Block not found in hierarchy: ${currentBlockId}`, 400);
      }

      // Continue traversing towards the root.
      currentBlockId = currentBlock.parent_block_id;
    }

    // Mark the successfully traversed parent chain as validated.
    for (const visitedBlockId of visiting) {
      validated.add(visitedBlockId);
    }
  }
}

// Validates ordering independently for every sibling group.
function validateSiblingOrder(siblingGroups: Map<string | null, ISyncBlock[]>): void {
  for (const [parentBlockId, siblings] of siblingGroups) {
    const orders = new Set<number>();

    for (const block of siblings) {
      // Sibling order must be a valid zero-based index.
      if (!Number.isSafeInteger(block.order) || block.order < 0 || block.order >= siblings.length) {
        throw new AppError(`Invalid sibling order for block: ${block.id}`, 400);
      }

      // Two blocks under the same parent cannot share an order.
      if (orders.has(block.order)) {
        throw new AppError(`Duplicate sibling order under parent: ${parentBlockId ?? 'root'}`, 400);
      }

      orders.add(block.order);
    }
  }
}
