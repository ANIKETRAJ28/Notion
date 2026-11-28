import { z } from 'zod';

const blockTypeEnum = z.enum([
  'paragraph',
  'heading_1',
  'heading_2',
  'heading_3',
  'bulleted_list_item',
  'numbered_list_item',
  'todo',
  'code',
  'quote',
  'divider',
  'image',
  'callout',
]);

export const createBlockSchema = z.object({
  page_id: z.string().trim(),
  parent_block_id: z.string().trim().nullable().optional(),
  type: blockTypeEnum.default('paragraph'),
  content: z.record(z.string(), z.unknown()).default({}),
});

export const updateBlockSchema = z.object({
  parent_block_id: z.string().trim().nullable().optional(),
  type: blockTypeEnum.optional(),
  content: z.record(z.string(), z.unknown()).optional(),
  position: z.number().int().nonnegative().optional(),
});

export type IBlockType = z.infer<typeof blockTypeEnum>;

export type ICreateBlock = z.infer<typeof createBlockSchema>;

export type IBlock = {
  id: string;
  page_id: string;
  parent_block_id: string | null;
  type: IBlockType;
  content: Record<string, unknown>;
  position: string;
  created_at: Date;
  updated_at: Date;
};

export type IUpdateBlock = z.infer<typeof updateBlockSchema>;

export const splitBlockSchema = z.object({
  block_id: z.string().trim(),
  before_content: z.record(z.string(), z.unknown()),
  after_content: z.record(z.string(), z.unknown()),
  new_block_type: blockTypeEnum.optional(),
});

export type SplitBlockInput = z.infer<typeof splitBlockSchema>;
