import { z } from 'zod';

export const blockTypeEnum = z.enum([
  'paragraph',
  'heading_1',
  'heading_2',
  'heading_3',
  'heading_4',
  'bulleted_list_item',
  'numbered_list_item',
  'todo',
  'code',
  'quote',
  'divider',
  'image',
  'callout',
]);

export const blockContentSchema = z.record(z.string(), z.unknown());

export const blockPositionSchema = z.string().regex(/^\d+(\.\d+)?$/, 'Invalid block position');

export const documentVersionSchema = z.string().regex(/^(0|[1-9]\d*)$/, 'Invalid document version');

// Existing block creation schema
export const createBlockSchema = z.object({
  page_id: z.uuid(),
  parent_block_id: z.uuid().nullable().optional(),
  previous_sibling_id: z.uuid().optional(),
  type: blockTypeEnum.default('paragraph'),
  content: blockContentSchema.default({}),
});

// Existing block update schema
export const updateBlockSchema = z.object({
  parent_block_id: z.uuid().nullable().optional(),
  type: blockTypeEnum.optional(),
  content: blockContentSchema.optional(),
  position: z.union([blockPositionSchema, z.number().int().nonnegative()]).optional(),
});

// Existing block split schema
export const splitBlockSchema = z.object({
  block_id: z.uuid(),
  before_content: blockContentSchema,
  after_content: blockContentSchema,
  new_block_type: blockTypeEnum.optional(),
});

// Represents a single block in the incoming editor snapshot
export const syncBlockSchema = z.object({
  id: z.uuid(),
  parent_block_id: z.uuid().nullable(),
  type: blockTypeEnum,
  content: blockContentSchema,
  order: z.number().int().nonnegative(),
});

// Represents the complete page editor snapshot
export const syncBlocksSchema = z
  .object({
    version: documentVersionSchema,
    blocks: z.array(syncBlockSchema),
  })
  .superRefine(({ blocks }, ctx) => {
    const blockIds = new Set<string>();

    for (const [index, block] of blocks.entries()) {
      if (blockIds.has(block.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['blocks', index, 'id'],
          message: 'Duplicate block ID',
        });
      }

      blockIds.add(block.id);

      if (block.parent_block_id === block.id) {
        ctx.addIssue({
          code: 'custom',
          path: ['blocks', index, 'parent_block_id'],
          message: 'A block cannot be its own parent',
        });
      }
    }

    for (const [index, block] of blocks.entries()) {
      if (block.parent_block_id !== null && !blockIds.has(block.parent_block_id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['blocks', index, 'parent_block_id'],
          message: 'Parent block is missing from the snapshot',
        });
      }
    }
  });

// Types
export type IBlockType = z.infer<typeof blockTypeEnum>;

export type IBlockContent = z.infer<typeof blockContentSchema>;

export type ICreateBlock = z.infer<typeof createBlockSchema>;

export type IUpdateBlock = z.infer<typeof updateBlockSchema>;

export type SplitBlockInput = z.infer<typeof splitBlockSchema>;

export type ISyncBlock = z.infer<typeof syncBlockSchema>;

export type ISyncBlocksInput = z.infer<typeof syncBlocksSchema>;

// Database block record
export interface IBlock {
  id: string;
  page_id: string;
  parent_block_id: string | null;
  type: IBlockType;
  content: IBlockContent;
  position: string;
  created_at: Date;
  updated_at: Date;
}

// Persisted page document
export interface IPageDocument {
  version: string;
  blocks: IBlock[];
}

// Internal block structure used during synchronization
export interface IPersistBlock {
  id: string;
  page_id: string;
  parent_block_id: string | null;
  type: IBlockType;
  content: IBlockContent;
  position: string;
}
