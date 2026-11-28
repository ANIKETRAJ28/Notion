import type { BlockType } from '../types/block.type';

interface BlockTypeMenuProps {
  onSelect: (type: BlockType) => void;
}

const BLOCK_OPTIONS: { label: string; type: BlockType }[] = [
  { label: 'Paragraph', type: 'paragraph' },
  { label: 'Heading 1', type: 'heading_1' },
  { label: 'Heading 2', type: 'heading_2' },
  { label: 'Heading 3', type: 'heading_3' },
  { label: 'Bulleted list', type: 'bulleted_list_item' },
  { label: 'Numbered list', type: 'numbered_list_item' },
  { label: 'Quote', type: 'quote' },
  { label: 'Code', type: 'code' },
  { label: 'Divider', type: 'divider' },
  { label: 'To-do', type: 'todo' },
  { label: 'Image', type: 'image' },
  { label: 'Callout', type: 'callout' },
];

export function BlockTypeMenu({ onSelect }: BlockTypeMenuProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {BLOCK_OPTIONS.map((option) => (
        <button
          key={option.type}
          type="button"
          onClick={() => onSelect(option.type)}
          className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
