import { Decimal } from 'decimal.js';
import { Pool, PoolClient } from 'pg';

import { BlockRepository } from '../repository/block.repository.js';
import { PageRepository } from '../repository/page.repository.js';
import { PagePermissionRepository } from '../repository/page-permission.repository.js';
import { WorkspaceMemberRepository } from '../repository/workspace-member.repository.js';
import { IBlock, ICreateBlock, IUpdateBlock, SplitBlockInput } from '../schema/block.schema.js';
import { IPagePermissionEnum } from '../schema/page-permission.schema.js';
import { AppError } from '../utils/app-error.util.js';

export class BlockService {
  constructor(
    private readonly blockRepository: BlockRepository,
    private readonly pagePermissionRepository: PagePermissionRepository,
    private readonly pageRepository: PageRepository,
    private readonly workspaceMemberRepository: WorkspaceMemberRepository,
    private readonly pool: Pool,
  ) {}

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

  private async hasCircularHierarchy(client: PoolClient, blockId: string, parentBlockId: string): Promise<boolean> {
    let currentParentId: string | null = parentBlockId;

    while (currentParentId) {
      if (currentParentId === blockId) {
        return true;
      }

      const parent = await this.blockRepository.getBlockById(client, currentParentId);

      currentParentId = parent?.parent_block_id ?? null;
    }
    return false;
  }

  private async calculatePositionAfterBlock(client: PoolClient, currentBlock: IBlock): Promise<string> {
    const nextSibling = await this.blockRepository.getNextSibling(client, currentBlock);
    const currentPosition = new Decimal(currentBlock.position);

    if (!nextSibling) {
      return currentPosition.plus(1000).toString();
    }

    const nextPosition = new Decimal(nextSibling.position);
    return currentPosition.plus(nextPosition).dividedBy(2).toString();
  }

  // private async calculatePositionBeforeBlock(client: PoolClient, currentBlock: IBlock): Promise<string> {
  //   const previousSibling = await this.blockRepository.getPreviousSibling(client, currentBlock);
  //   const currentPosition = new Decimal(currentBlock.position);

  //   if (!previousSibling) {
  //     return currentPosition.dividedBy(2).toString();
  //   }

  //   const previousPosition = new Decimal(previousSibling.position);
  //   return previousPosition.plus(currentPosition).dividedBy(2).toString();
  // }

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
      const block = await this.blockRepository.getBlockById(client, blockId);

      if (!block) {
        throw new AppError('Block not found', 400);
      }

      await this.checkPagePermissionForUser(client, userId, block.page_id, 'view');
      return block;
    } finally {
      client.release();
    }
  }

  async createBlock(userId: string, data: ICreateBlock): Promise<IBlock> {
    const client = await this.pool.connect();
    try {
      const page = await this.pageRepository.getPageById(client, data.page_id);
      if (!page) {
        throw new AppError('Page not found', 404);
      }

      await this.checkPagePermissionForUser(client, userId, page.id, 'edit');
      const parentBlockId = data.parent_block_id ?? null;

      if (parentBlockId) {
        const parentBlock = await this.blockRepository.getBlockById(client, parentBlockId);
        if (!parentBlock || parentBlock.page_id !== data.page_id) {
          throw new AppError('Invalid parent block', 400);
        }
      }

      const position = await this.blockRepository.getNextPosition(client, data.page_id, data.parent_block_id ?? null);
      const block = await this.blockRepository.createBlock(client, data, position);
      return block;
    } finally {
      client.release();
    }
  }

  async splitBlock(userId: string, data: SplitBlockInput): Promise<IBlock> {
    const client = await this.pool.connect();
    let transactionStarted = false;
    try {
      await client.query('BEGIN');
      transactionStarted = true;

      const currentBlock = await this.blockRepository.getBlockById(client, data.block_id);
      if (!currentBlock) {
        throw new AppError('Block not found', 404);
      }

      await this.checkPagePermissionForUser(client, userId, currentBlock.page_id, 'edit');

      const position = await this.calculatePositionAfterBlock(client, currentBlock);
      await this.blockRepository.updateBlock(client, currentBlock.id, { content: data.before_content });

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

      await client.query('COMMIT');
      transactionStarted = false;
      return newBlock;
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          console.error('Transaction rollback failed:', rollbackError);
        }
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async updateBlock(userId: string, blockId: string, data: IUpdateBlock): Promise<IBlock> {
    const client = await this.pool.connect();
    try {
      const block = await this.blockRepository.getBlockById(client, blockId);

      if (!block) {
        throw new AppError('Block not found', 404);
      }

      if (data.parent_block_id) {
        const parentBlock = await this.blockRepository.getBlockById(client, data.parent_block_id);
        if (!parentBlock) {
          throw new AppError('Parent block not found', 404);
        }
        const hasHierarchy = await this.hasCircularHierarchy(client, block.id, data.parent_block_id);
        if (hasHierarchy) {
          throw new AppError('A block cannot be nested inside itself or its descendants', 400);
        }
      }

      const updatedBlock = await this.blockRepository.updateBlock(client, block.id, data);

      if (!updatedBlock) {
        throw new AppError('Block not found', 404);
      }

      return updatedBlock;
    } finally {
      client.release();
    }
  }

  async deleteBlock(userId: string, blockId: string): Promise<void> {
    const client = await this.pool.connect();
    try {
      const block = await this.blockRepository.getBlockById(client, blockId);

      if (!block) {
        throw new AppError('Block not found', 404);
      }

      const page = await this.pageRepository.getPageById(client, block.page_id);

      if (!page) {
        throw new AppError('Page not found', 404);
      }

      await this.checkPagePermissionForUser(client, userId, page.id, 'edit');

      const deleted = await this.blockRepository.deleteBlock(client, block.id);

      if (!deleted) {
        throw new AppError('Block not found', 404);
      }
    } finally {
      client.release();
    }
  }
}
