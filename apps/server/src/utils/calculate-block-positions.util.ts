import { Decimal } from 'decimal.js';

import type { IBlock, IPersistBlock, ISyncBlock } from '../schema/block.schema.js';

const PositionDecimal = Decimal.clone({
  precision: 80,
});

const POSITION_STEP = new PositionDecimal(1000);
const MIN_POSITION_GAP = new PositionDecimal('0.000000000001');

type BlockPosition = Decimal | null;

export function calculateBlockPositions(
  pageId: string,
  incomingBlocks: ISyncBlock[],
  existingBlocks: IBlock[],
): IPersistBlock[] {
  const existingBlockMap = new Map(existingBlocks.map((block) => [block.id, block]));

  const siblingGroups = new Map<string | null, ISyncBlock[]>();

  // Group incoming blocks by their parent.
  for (const block of incomingBlocks) {
    const siblings = siblingGroups.get(block.parent_block_id) ?? [];

    siblings.push(block);

    siblingGroups.set(block.parent_block_id, siblings);
  }

  const result: IPersistBlock[] = [];

  // Calculate positions independently for each sibling group.
  for (const siblings of siblingGroups.values()) {
    siblings.sort((a, b) => a.order - b.order);

    const positions = calculateSiblingPositions(siblings, existingBlockMap);

    for (const [index, block] of siblings.entries()) {
      result.push({
        id: block.id,
        page_id: pageId,
        parent_block_id: block.parent_block_id,
        type: block.type,
        content: block.content,
        position: positions[index]!.toFixed(),
      });
    }
  }

  return result;
}

function calculateSiblingPositions(siblings: ISyncBlock[], existingBlockMap: Map<string, IBlock>): Decimal[] {
  const positions: BlockPosition[] = siblings.map((block) => {
    const existingBlock = existingBlockMap.get(block.id);

    // New blocks require a new position.
    if (!existingBlock) {
      return null;
    }

    // Blocks moved to another parent require a new position.
    if (existingBlock.parent_block_id !== block.parent_block_id) {
      return null;
    }

    const position = new PositionDecimal(existingBlock.position);

    if (!position.isFinite() || position.isNegative()) {
      return null;
    }

    return position;
  });

  // Preserve the longest increasing sequence of existing positions.
  const preservedIndices = findPreservedPositionIndices(positions);

  for (let index = 0; index < positions.length; index++) {
    if (!preservedIndices.has(index)) {
      positions[index] = null;
    }
  }

  // Assign positions to new, moved and reordered blocks.
  let index = 0;

  while (index < positions.length) {
    if (positions[index] !== null) {
      index++;
      continue;
    }

    const startIndex = index;

    // Find the next block with a preserved position.
    while (index < positions.length && positions[index] === null) {
      index++;
    }

    const endIndex = index;
    const missingCount = endIndex - startIndex;

    const previousPosition = startIndex > 0 ? positions[startIndex - 1]! : null;

    const nextPosition = endIndex < positions.length ? positions[endIndex]! : null;

    const generatedPositions = generatePositionsBetween(previousPosition, nextPosition, missingCount);

    // Rebalance only this sibling group when there is
    // insufficient space between preserved positions.
    if (!generatedPositions) {
      return rebalanceSiblingPositions(siblings.length);
    }

    for (let offset = 0; offset < missingCount; offset++) {
      positions[startIndex + offset] = generatedPositions[offset]!;
    }
  }

  const finalPositions = positions as Decimal[];

  // Protect against precision loss and invalid ordering.
  if (!hasValidPositions(finalPositions)) {
    return rebalanceSiblingPositions(siblings.length);
  }

  return finalPositions;
}

// Finds the longest strictly increasing subsequence of existing
// positions so that unnecessary position updates are avoided.
function findPreservedPositionIndices(positions: BlockPosition[]): Set<number> {
  const tails: number[] = [];

  const predecessors = new Array<number>(positions.length).fill(-1);

  for (let index = 0; index < positions.length; index++) {
    const position = positions[index];

    if (position === null || position === undefined) {
      continue;
    }

    let left = 0;
    let right = tails.length;

    // Binary search for the first tail greater than
    // or equal to the current position.
    while (left < right) {
      const middle = Math.floor((left + right) / 2);

      const tailPosition = positions[tails[middle]!]!;

      if (tailPosition.lessThan(position)) {
        left = middle + 1;
      } else {
        right = middle;
      }
    }

    if (left > 0) {
      predecessors[index] = tails[left - 1]!;
    }

    tails[left] = index;
  }

  const preservedIndices = new Set<number>();

  let currentIndex = tails[tails.length - 1] ?? -1;

  // Reconstruct the longest increasing subsequence.
  while (currentIndex !== -1) {
    preservedIndices.add(currentIndex);

    currentIndex = predecessors[currentIndex]!;
  }

  return preservedIndices;
}

// Generates positions for one or more consecutive blocks
// between two preserved positions.
function generatePositionsBetween(
  previousPosition: Decimal | null,
  nextPosition: Decimal | null,
  count: number,
): Decimal[] | null {
  if (count === 0) {
    return [];
  }

  // No existing positions in this sibling group.
  if (previousPosition === null && nextPosition === null) {
    return rebalanceSiblingPositions(count);
  }

  // Insert blocks after the last existing block.
  if (nextPosition === null) {
    const start = previousPosition ?? new PositionDecimal(0);

    return Array.from({ length: count }, (_, index) => start.plus(POSITION_STEP.times(index + 1)));
  }

  // Use zero as the lower boundary when inserting
  // before the first existing block.
  const lowerBoundary = previousPosition ?? new PositionDecimal(0);

  const availableGap = nextPosition.minus(lowerBoundary);

  const step = availableGap.dividedBy(count + 1);

  if (step.lessThan(MIN_POSITION_GAP)) {
    return null;
  }

  return Array.from({ length: count }, (_, index) => lowerBoundary.plus(step.times(index + 1)));
}

// Ensures all positions are finite, nonnegative
// and strictly increasing within their sibling group.
function hasValidPositions(positions: Decimal[]): boolean {
  for (const [index, position] of positions.entries()) {
    if (!position.isFinite() || position.isNegative()) {
      return false;
    }

    if (index > 0 && !position.greaterThan(positions[index - 1]!)) {
      return false;
    }
  }

  return true;
}

// Reassigns evenly spaced positions within one sibling group.
function rebalanceSiblingPositions(count: number): Decimal[] {
  return Array.from({ length: count }, (_, index) => POSITION_STEP.times(index + 1));
}
