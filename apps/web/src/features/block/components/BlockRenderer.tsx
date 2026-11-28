import type { Block, BlockContent, BlockType, SplitBlockContent } from '../types/block.type';
import { CalloutBlock } from './CalloutBlock';
import { ImageBlock } from './ImageBlock';
import { RichTextBlock } from './RichTextBlock';
import { TodoBlock } from './TodoBlock';

interface BlockRendererProps {
  block: Block;
  onContentChange: (blockId: string, content: BlockContent) => void;
  onEnter: (blockId: string, data: SplitBlockContent) => void;
  onSlashCommand: (blockId: string, type: BlockType, content: BlockContent) => void;
  onDelete: (blockId: string) => void;
  onNavigate: (blockId: string, direction: 'up' | 'down') => void;
  orderedListStart?: number;
  focusPosition?: 'start' | 'end';
  autoFocus?: boolean;
}

export function BlockRenderer({
  block,
  onContentChange,
  onEnter,
  onSlashCommand,
  autoFocus = false,
  orderedListStart,
  focusPosition = 'end',
  onDelete,
  onNavigate,
}: BlockRendererProps) {
  switch (block.type) {
    case 'paragraph':
    case 'heading_1':
    case 'heading_2':
    case 'heading_3':
    case 'bulleted_list_item':
    case 'numbered_list_item':
    case 'quote':
    case 'code':
      return (
        <RichTextBlock
          type={block.type}
          content={block.content}
          onChange={(content) => onContentChange(block.id, content)}
          onEnter={(data) => onEnter(block.id, data)}
          onSlashCommand={(type, content) => onSlashCommand(block.id, type, content)}
          autoFocus={autoFocus}
          orderedListStart={orderedListStart}
          focusPosition={focusPosition}
          onDelete={() => onDelete(block.id)}
          onNavigate={(direction) => onNavigate(block.id, direction)}
        />
      );
    case 'todo':
      return (
        <TodoBlock
          content={block.content}
          onChange={(content) => onContentChange(block.id, content)}
          onEnter={(data) => onEnter(block.id, data)}
          onSlashCommand={(type, content) => onSlashCommand(block.id, type, content)}
          autoFocus={autoFocus}
          focusPosition={focusPosition}
          onDelete={() => onDelete(block.id)}
          onNavigate={(direction) => onNavigate(block.id, direction)}
        />
      );
    case 'callout':
      return (
        <CalloutBlock
          content={block.content}
          onChange={(content) => onContentChange(block.id, content)}
          autoFocus={autoFocus}
        />
      );
    case 'image':
      return <ImageBlock content={block.content} onChange={(content) => onContentChange(block.id, content)} />;

    case 'divider':
      return <hr className="my-5 border-t border-border" />;

    default:
      return <div className="py-1 text-sm text-muted-foreground">The {block.type} block is not supported yet.</div>;
  }
}
