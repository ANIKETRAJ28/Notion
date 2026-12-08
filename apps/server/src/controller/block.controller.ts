import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

import { createBlockSchema, splitBlockSchema, syncBlocksSchema, updateBlockSchema } from '../schema/block.schema.js';
import { BlockService } from '../service/block.service.js';
import { AppError } from '../utils/app-error.util.js';
import { getAuthenticatedUserId } from '../utils/validate-request.util.js';

const uuidSchema = z.uuid();

export class BlockController {
  constructor(private readonly blockService: BlockService) {}

  private getValidatedId(value: unknown, name: string): string {
    const validation = uuidSchema.safeParse(value);

    if (!validation.success) {
      throw new AppError(`Invalid ${name}`, 400);
    }

    return validation.data.toLowerCase();
  }

  getBlockForPage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const pageId = this.getValidatedId(req.params.page_id, 'page ID');

      const document = await this.blockService.getPageDocument(userId, pageId);

      res.status(200).json({
        success: true,
        message: 'Document fetched successfully',
        data: document,
      });
    } catch (error) {
      next(error);
    }
  };

  // Synchronizes the complete incoming editor snapshot.
  syncBlocks = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);

      const pageId = this.getValidatedId(req.params.page_id, 'page ID');

      const validation = syncBlocksSchema.safeParse(req.body);

      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid document synchronization data',
          errors: validation.error.issues,
        });

        return;
      }

      const document = await this.blockService.syncBlocks(userId, pageId, validation.data);

      res.status(200).json({
        success: true,
        message: 'Document synchronized successfully',
        data: document,
      });
    } catch (error) {
      next(error);
    }
  };

  // Legacy individual block retrieval.
  getBlockById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);

      const blockId = this.getValidatedId(req.params.block_id, 'block ID');

      const block = await this.blockService.getBlockById(userId, blockId);

      res.status(200).json({
        success: true,
        message: 'Block fetched successfully',
        data: { block },
      });
    } catch (error) {
      next(error);
    }
  };

  // Legacy individual block creation.
  createBlock = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);

      const validation = createBlockSchema.safeParse(req.body);

      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid block creation data',
          errors: validation.error.issues,
        });

        return;
      }

      const block = await this.blockService.createBlock(userId, validation.data);

      res.status(201).json({
        success: true,
        message: 'Block created successfully',
        data: { block },
      });
    } catch (error) {
      next(error);
    }
  };

  // Legacy block splitting.
  splitBlock = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);

      const validation = splitBlockSchema.safeParse(req.body);

      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid split block data',
          errors: validation.error.issues,
        });

        return;
      }

      const block = await this.blockService.splitBlock(userId, validation.data);

      res.status(201).json({
        success: true,
        message: 'Block split successfully',
        data: { block },
      });
    } catch (error) {
      next(error);
    }
  };

  // Legacy individual block update.
  updateBlock = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);

      const blockId = this.getValidatedId(req.params.block_id, 'block ID');

      const validation = updateBlockSchema.safeParse(req.body);

      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid block update data',
          errors: validation.error.issues,
        });

        return;
      }

      const block = await this.blockService.updateBlock(userId, blockId, validation.data);

      res.status(200).json({
        success: true,
        message: 'Block updated successfully',
        data: { block },
      });
    } catch (error) {
      next(error);
    }
  };

  // Legacy individual block deletion.
  deleteBlock = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);

      const blockId = this.getValidatedId(req.params.block_id, 'block ID');

      await this.blockService.deleteBlock(userId, blockId);

      res.status(200).json({
        success: true,
        message: 'Block deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}
