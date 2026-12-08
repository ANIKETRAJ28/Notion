import type { JSONContent } from '@tiptap/core';

import type { BlockType } from '@/schema/block.type';

import {
  BULLETLISTITEM,
  CALLOUT,
  CODEBLOCK,
  DIVIDER,
  HEADING,
  IMAGE,
  NUMBEREDLISTITEM,
  PARAGRAPH,
  QUOTE,
  TODOLISTITEM,
} from '../constants/block-variable';

const BLOCK_TYPE_TO_NODE_TYPE: Record<BlockType, string> = {
  paragraph: PARAGRAPH,
  heading_1: HEADING,
  heading_2: HEADING,
  heading_3: HEADING,
  heading_4: HEADING,
  bulleted_list_item: BULLETLISTITEM,
  numbered_list_item: NUMBEREDLISTITEM,
  todo: TODOLISTITEM,
  quote: QUOTE,
  code: CODEBLOCK,
  divider: DIVIDER,
  callout: CALLOUT,
  image: IMAGE,
};

const NODE_TYPE_TO_BLOCK_TYPE: ReadonlyMap<string, BlockType> = new Map<string, BlockType>([
  [PARAGRAPH, 'paragraph'],
  [BULLETLISTITEM, 'bulleted_list_item'],
  [NUMBEREDLISTITEM, 'numbered_list_item'],
  [TODOLISTITEM, 'todo'],
  [QUOTE, 'quote'],
  [CODEBLOCK, 'code'],
  [DIVIDER, 'divider'],
  [CALLOUT, 'callout'],
  [IMAGE, 'image'],
]);

// Converts a Tiptap content node into its database block type.
export function getBlockType(content: JSONContent): BlockType {
  const nodeType = content.type;

  if (!nodeType) {
    throw new Error('Block content node type is missing');
  }

  if (nodeType === HEADING) {
    switch (content.attrs?.level) {
      case 1:
        return 'heading_1';
      case 2:
        return 'heading_2';
      case 3:
        return 'heading_3';
      case 4:
        return 'heading_4';
      default:
        throw new Error(`Unsupported heading level: ${content.attrs?.level}`);
    }
  }

  const blockType = NODE_TYPE_TO_BLOCK_TYPE.get(nodeType);

  if (!blockType) {
    throw new Error(`Unsupported editor node type: ${nodeType}`);
  }

  return blockType;
}

// Converts a database block type into its Tiptap node type.
export function getEditorNodeType(blockType: BlockType): string {
  return BLOCK_TYPE_TO_NODE_TYPE[blockType];
}

// Retrieves the heading level associated with a database block type.
export function getHeadingLevel(blockType: BlockType): 1 | 2 | 3 | 4 | null {
  switch (blockType) {
    case 'heading_1':
      return 1;
    case 'heading_2':
      return 2;
    case 'heading_3':
      return 3;
    case 'heading_4':
      return 4;
    default:
      return null;
  }
}
