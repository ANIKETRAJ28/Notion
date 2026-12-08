export const BLOCK_TYPES = [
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
] as const;

export type BlockType = (typeof BLOCK_TYPES)[number];

export type BlockContent = Record<string, unknown>;

// Persisted database block.
export interface Block {
  id: string;
  page_id: string;
  parent_block_id: string | null;
  type: BlockType;
  content: BlockContent;
  position: string;
  created_at: string;
  updated_at: string;
}

// Complete persisted page document.
export interface PageDocument {
  version: string;
  blocks: Block[];
}

// Individual block in the synchronization snapshot.
export interface SyncBlock {
  id: string;
  parent_block_id: string | null;
  type: BlockType;
  content: BlockContent;
  order: number;
}

// Complete document synchronization request.
export interface SyncBlocksInput {
  version: string;
  blocks: SyncBlock[];
}

// Document retrieval and synchronization response.
export interface PageDocumentResponse {
  success: boolean;
  message: string;
  data: PageDocument;
}
