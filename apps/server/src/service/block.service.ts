import { Decimal } from 'decimal.js';
import type { Pool, PoolClient } from 'pg';

import { BlockRepository } from '../repository/block.repository.js';
import { PageRepository } from '../repository/page.repository.js';
import { PagePermissionRepository } from '../repository/page-permission.repository.js';
import { WorkspaceMemberRepository } from '../repository/workspace-member.repository.js';
import type {
  IBlock,
  ICreateBlock,
  IPageDocument,
  ISyncBlocksInput,
  IUpdateBlock,
  SplitBlockInput,
} from '../schema/block.schema.js';
import type { IPagePermissionEnum } from '../schema/page-permission.schema.js';
import { AppError } from '../utils/app-error.util.js';
import { calculateBlockDiff, hasBlockDiff } from '../utils/calculate-block-diff.util.js';
import { calculateBlockPositions } from '../utils/calculate-block-positions.util.js';
import { validateBlocksContent } from '../utils/validate-block-content.util.js';
import { validateBlockHierarchy } from '../utils/validate-block-hierarchy.util.js';

export class BlockService {
  constructor(
    private readonly blockRepository: BlockRepository,
    private readonly pagePermissionRepository: PagePermissionRepository,
    private readonly pageRepository: PageRepository,
    private readonly workspaceMemberRepository: WorkspaceMemberRepository,
    private readonly pool: Pool,
  ) {}

  // ============================================================
  // Transaction management
  // ============================================================

  private async withTransaction<T>(operation: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();

    let transactionStarted = false;
    let destroyClient = false;

    try {
      await client.query('BEGIN');

      transactionStarted = true;

      const result = await operation(client);

      await client.query('COMMIT');

      transactionStarted = false;

      return result;
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          destroyClient = true;

          console.error('Transaction rollback failed:', rollbackError);
        }
      }

      throw error;
    } finally {
      // Destroy the connection if rollback failed instead of
      // returning a potentially invalid connection to the pool.
      client.release(destroyClient);
    }
  }

  private async checkPagePermissionForUser(
    client: PoolClient,
    userId: string,
    pageId: string,
    requiredPermission: IPagePermissionEnum,
  ): Promise<void> {
    const page = await this.pageRepository.getPageById(client, pageId);

    if (!page) {
      throw new AppError('Page not found', 404);
    }

    const membership = await this.workspaceMemberRepository.getWorkspaceMemberForUser(
      client,
      page.workspace_id,
      userId,
    );
    if (!membership) {
      throw new AppError('You do not have access to this page', 403);
    }

    if (page.created_by === userId) {
      return;
    }

    if (membership.role === 'owner' || membership.role === 'admin') {
      return;
    }

    const permission = await this.pagePermissionRepository.getPagePermissionForUserForPage(client, page.id, userId);

    const permissionHierarchy: Record<IPagePermissionEnum, number> = {
      view: 1,
      comment: 2,
      edit: 3,
    };

    if (!permission || permissionHierarchy[permission.permission] < permissionHierarchy[requiredPermission]) {
      throw new AppError('You do not have sufficient permission', 403);
    }
  }

  // ============================================================
  // Document locking and version management
  // ============================================================

  private async lockPageForEditing(client: PoolClient, userId: string, pageId: string): Promise<string> {
    // Check permission before acquiring the exclusive lock.
    await this.checkPagePermissionForUser(client, userId, pageId, 'edit');

    // Serialize all block mutations belonging to this page.
    const version = await this.pageRepository.lockPageDocument(client, pageId);

    if (version === null) {
      throw new AppError('Page not found', 404);
    }

    // Recheck permission after acquiring the lock because
    // permissions may have changed while waiting.
    await this.checkPagePermissionForUser(client, userId, pageId, 'edit');

    return version;
  }

  private async incrementDocumentVersion(client: PoolClient, pageId: string): Promise<string> {
    const version = await this.pageRepository.incrementDocumentVersion(client, pageId);

    if (version === null) {
      throw new AppError('Page not found', 404);
    }

    return version;
  }

  // ============================================================
  // Block validation helpers
  // ============================================================

  private async getExistingBlock(client: PoolClient, blockId: string): Promise<IBlock> {
    const block = await this.blockRepository.getBlockById(client, blockId);

    if (!block) {
      throw new AppError('Block not found', 404);
    }

    return block;
  }

  private async getBlockForEditing(client: PoolClient, userId: string, blockId: string): Promise<IBlock> {
    const block = await this.getExistingBlock(client, blockId);

    await this.lockPageForEditing(client, userId, block.page_id);

    // Fetch again after acquiring the page lock because another
    // transaction may have modified or deleted the block.
    const currentBlock = await this.getExistingBlock(client, blockId);

    if (currentBlock.page_id !== block.page_id) {
      throw new AppError('Block ownership has changed', 409);
    }

    return currentBlock;
  }

  private async validateParentBlock(client: PoolClient, pageId: string, parentBlockId: string | null): Promise<void> {
    if (parentBlockId === null) {
      return;
    }

    const parentBlock = await this.blockRepository.getBlockById(client, parentBlockId);

    if (!parentBlock || parentBlock.page_id !== pageId) {
      throw new AppError('Invalid parent block', 400);
    }
  }

  private async validateBlockIdOwnership(client: PoolClient, pageId: string, blockIds: string[]): Promise<void> {
    const existingBlocks = await this.blockRepository.getBlocksByIds(client, blockIds);

    for (const block of existingBlocks) {
      // Existing block IDs cannot be reused in another page.
      if (block.page_id !== pageId) {
        throw new AppError('One or more block IDs belong to another page', 409);
      }
    }
  }

  private async hasCircularHierarchy(client: PoolClient, blockId: string, parentBlockId: string): Promise<boolean> {
    const visited = new Set<string>();

    let currentParentId: string | null = parentBlockId;

    while (currentParentId !== null) {
      if (currentParentId === blockId || visited.has(currentParentId)) {
        return true;
      }

      visited.add(currentParentId);

      const parent = await this.blockRepository.getBlockById(client, currentParentId);

      currentParentId = parent?.parent_block_id ?? null;
    }

    return false;
  }

  // ============================================================
  // Legacy fractional position calculation
  // ============================================================

  private async calculatePositionAfterBlock(client: PoolClient, currentBlock: IBlock): Promise<string> {
    const nextSibling = await this.blockRepository.getNextSibling(client, currentBlock);

    const currentPosition = new Decimal(currentBlock.position);

    if (!nextSibling) {
      return currentPosition.plus(1000).toFixed();
    }

    const nextPosition = new Decimal(nextSibling.position);

    return currentPosition.plus(nextPosition).dividedBy(2).toFixed();
  }

  // ============================================================
  // Block synchronization — Editor V2
  // ============================================================

  async syncBlocks(userId: string, pageId: string, data: ISyncBlocksInput): Promise<IPageDocument> {
    const normalizedPageId = pageId.toLowerCase();

    // PostgreSQL UUIDs are case-insensitive, so normalize IDs
    // before performing hierarchy and ownership comparisons.
    const incomingBlocks = data.blocks.map((block) => ({
      ...block,
      id: block.id.toLowerCase(),
      parent_block_id: block.parent_block_id?.toLowerCase() ?? null,
    }));

    // Pure validation can run before opening a transaction
    // to minimize the time spent holding database locks.
    validateBlockHierarchy(incomingBlocks);
    validateBlocksContent(incomingBlocks);

    return this.withTransaction(async (client) => {
      // Step 1: Lock the page and verify edit permission.
      const currentVersion = await this.lockPageForEditing(client, userId, normalizedPageId);

      // Step 2: Reject snapshots based on outdated documents.
      if (data.version !== currentVersion) {
        throw new AppError('Document version conflict. Please reload the document.', 409);
      }

      // Step 3: Retrieve the current persisted blocks.
      const existingBlocks = await this.blockRepository.getBlocksByPage(client, normalizedPageId);

      const existingBlockIds = new Set(existingBlocks.map((block) => block.id));

      // Only newly introduced IDs require an ownership check.
      const newBlockIds = incomingBlocks.filter((block) => !existingBlockIds.has(block.id)).map((block) => block.id);

      // Step 4: Prevent reuse of IDs belonging to other pages.
      await this.validateBlockIdOwnership(client, normalizedPageId, newBlockIds);

      // Step 5: Calculate server-managed fractional positions.
      const persistedBlocks = calculateBlockPositions(normalizedPageId, incomingBlocks, existingBlocks);

      // Step 6: Determine which database rows need modification.
      const diff = calculateBlockDiff(existingBlocks, persistedBlocks);

      // Identical snapshots do not require database writes
      // or a document version increment.
      if (!hasBlockDiff(diff)) {
        return {
          version: currentVersion,
          blocks: existingBlocks,
        };
      }

      // Step 7: Insert new blocks first so that newly created
      // parents exist before existing children are reparented.
      if (diff.created.length > 0) {
        try {
          await this.blockRepository.createBlocks(client, normalizedPageId, diff.created);
        } catch (error) {
          // Another page may have inserted the same UUID
          // after our initial ownership validation.
          if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
            throw new AppError('Block ID conflict during synchronization', 409);
          }

          throw error;
        }
      }

      // Step 8: Update existing blocks before deleting removed
      // parents to protect surviving children from cascade deletion.
      if (diff.updated.length > 0) {
        await this.blockRepository.updateBlocks(client, normalizedPageId, diff.updated);
      }

      // Step 9: Delete blocks absent from the incoming snapshot.
      if (diff.deleted.length > 0) {
        await this.blockRepository.deleteBlocks(client, normalizedPageId, diff.deleted);
      }

      // Step 10: Increment the document version once for
      // the complete synchronization operation.
      const newVersion = await this.incrementDocumentVersion(client, normalizedPageId);

      // Step 11: Retrieve the canonical persisted document.
      const blocks = await this.blockRepository.getBlocksByPage(client, normalizedPageId);

      return {
        version: newVersion,
        blocks,
      };

      // withTransaction commits before returning this result.
    });
  }

  async getPageDocument(userId: string, pageId: string): Promise<IPageDocument> {
    const client = await this.pool.connect();

    let transactionStarted = false;
    let destroyClient = false;

    try {
      // All queries within this transaction observe
      // the same database snapshot.
      await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');

      transactionStarted = true;

      await this.checkPagePermissionForUser(client, userId, pageId, 'view');

      const version = await this.pageRepository.getDocumentVersion(client, pageId);

      if (version === null) {
        throw new AppError('Page not found', 404);
      }

      const blocks = await this.blockRepository.getBlocksByPage(client, pageId);

      await client.query('COMMIT');

      transactionStarted = false;

      return {
        version,
        blocks,
      };
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          destroyClient = true;

          console.error('Transaction rollback failed:', rollbackError);
        }
      }

      throw error;
    } finally {
      client.release(destroyClient);
    }
  }

  // ============================================================
  // Existing block retrieval methods
  // ============================================================

  async getBlocksForPage(userId: string, pageId: string): Promise<IBlock[]> {
    const client = await this.pool.connect();

    try {
      await this.checkPagePermissionForUser(client, userId, pageId, 'view');

      return await this.blockRepository.getBlocksByPage(client, pageId);
    } finally {
      client.release();
    }
  }

  async getBlockById(userId: string, blockId: string): Promise<IBlock> {
    const client = await this.pool.connect();

    try {
      const block = await this.getExistingBlock(client, blockId);

      await this.checkPagePermissionForUser(client, userId, block.page_id, 'view');

      return block;
    } finally {
      client.release();
    }
  }

  // ============================================================
  // Legacy block creation — Editor V1
  // ============================================================

  async createBlock(userId: string, data: ICreateBlock): Promise<IBlock> {
    const pageId = data.page_id.toLowerCase();

    const parentBlockId = data.parent_block_id?.toLowerCase() ?? null;

    return this.withTransaction(async (client) => {
      await this.lockPageForEditing(client, userId, pageId);

      await this.validateParentBlock(client, pageId, parentBlockId);

      let position: string;

      if (data.previous_sibling_id) {
        const previousSibling = await this.blockRepository.getBlockById(client, data.previous_sibling_id);

        if (!previousSibling) {
          throw new AppError('Previous sibling not found', 404);
        }

        if (previousSibling.page_id !== pageId) {
          throw new AppError('Previous sibling belongs to another page', 400);
        }

        // A sibling must belong to the same parent.
        if (previousSibling.parent_block_id !== parentBlockId) {
          throw new AppError('Previous sibling belongs to another parent', 400);
        }

        position = await this.calculatePositionAfterBlock(client, previousSibling);
      } else {
        position = await this.blockRepository.getNextPosition(client, pageId, parentBlockId);
      }

      const block = await this.blockRepository.createBlock(
        client,
        {
          ...data,
          page_id: pageId,
          parent_block_id: parentBlockId,
        },
        position,
      );

      await this.incrementDocumentVersion(client, pageId);

      return block;
    });
  }

  // ============================================================
  // Legacy block splitting — Editor V1
  // ============================================================

  async splitBlock(userId: string, data: SplitBlockInput): Promise<IBlock> {
    return this.withTransaction(async (client) => {
      const currentBlock = await this.getBlockForEditing(client, userId, data.block_id);

      const position = await this.calculatePositionAfterBlock(client, currentBlock);

      await this.blockRepository.updateBlock(client, currentBlock.id, {
        content: data.before_content,
      });

      const newBlock = await this.blockRepository.createBlock(
        client,
        {
          page_id: currentBlock.page_id,
          parent_block_id: currentBlock.parent_block_id,
          type: data.new_block_type ?? 'paragraph',
          content: data.after_content,
        },
        position,
      );

      // Splitting modifies multiple blocks but represents
      // a single document mutation.
      await this.incrementDocumentVersion(client, currentBlock.page_id);

      return newBlock;
    });
  }

  // ============================================================
  // Legacy block update — Editor V1
  // ============================================================

  async updateBlock(userId: string, blockId: string, data: IUpdateBlock): Promise<IBlock> {
    return this.withTransaction(async (client) => {
      // Also verifies edit permission, which was missing
      // from the previous updateBlock implementation.
      const block = await this.getBlockForEditing(client, userId, blockId);

      const normalizedData: IUpdateBlock = {
        ...data,
      };

      if (data.parent_block_id !== undefined) {
        const parentBlockId = data.parent_block_id?.toLowerCase() ?? null;

        normalizedData.parent_block_id = parentBlockId;

        await this.validateParentBlock(client, block.page_id, parentBlockId);

        if (parentBlockId !== null) {
          const hasHierarchy = await this.hasCircularHierarchy(client, block.id, parentBlockId);

          if (hasHierarchy) {
            throw new AppError('A block cannot be nested inside itself or its descendants', 400);
          }
        }
      }

      const updatedBlock = await this.blockRepository.updateBlock(client, block.id, normalizedData);

      if (!updatedBlock) {
        throw new AppError('Block not found', 404);
      }

      const diff = calculateBlockDiff([block], [updatedBlock]);

      // Avoid incrementing the document version when
      // persisted block properties have not changed.
      if (hasBlockDiff(diff)) {
        await this.incrementDocumentVersion(client, block.page_id);
      }

      return updatedBlock;
    });
  }

  // ============================================================
  // Legacy block deletion — Editor V1
  // ============================================================

  async deleteBlock(userId: string, blockId: string): Promise<void> {
    return this.withTransaction(async (client) => {
      const block = await this.getBlockForEditing(client, userId, blockId);

      const deleted = await this.blockRepository.deleteBlock(client, block.id);

      if (!deleted) {
        throw new AppError('Block not found', 404);
      }

      await this.incrementDocumentVersion(client, block.page_id);
    });
  }
}
