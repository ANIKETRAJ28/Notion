import type { BlockType } from '@/features/block/types/block.type';

export interface SlashCommandItem {
  title: string;
  description: string;
  searchTerms: string[];
  type: BlockType;
}

export const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    title: 'Text',
    description: 'Start writing with plain text',
    searchTerms: ['text', 'paragraph', 'plain'],
    type: 'paragraph',
  },
  {
    title: 'Heading 1',
    description: 'Large section heading',
    searchTerms: ['h1', 'heading 1', 'heading1'],
    type: 'heading_1',
  },
  {
    title: 'Heading 2',
    description: 'Medium section heading',
    searchTerms: ['h2', 'heading 2', 'heading2'],
    type: 'heading_2',
  },
  {
    title: 'Heading 3',
    description: 'Small section heading',
    searchTerms: ['h3', 'heading 3', 'heading3'],
    type: 'heading_3',
  },
  {
    title: 'Bulleted list',
    description: 'Create a bulleted list',
    searchTerms: ['bullet', 'bulleted', 'unordered', 'ul'],
    type: 'bulleted_list_item',
  },
  {
    title: 'Numbered list',
    description: 'Create a numbered list',
    searchTerms: ['number', 'numbered', 'ordered', 'ol'],
    type: 'numbered_list_item',
  },
  {
    title: 'To-do',
    description: 'Create a checklist',
    searchTerms: ['todo', 'task', 'checklist'],
    type: 'todo',
  },
  {
    title: 'Code',
    description: 'Add a code block',
    searchTerms: ['code', 'programming'],
    type: 'code',
  },
  {
    title: 'Quote',
    description: 'Capture a quote',
    searchTerms: ['quote', 'blockquote'],
    type: 'quote',
  },
  {
    title: 'Divider',
    description: 'Add a horizontal divider',
    searchTerms: ['divider', 'separator', 'line'],
    type: 'divider',
  },
  {
    title: 'Image',
    description: 'Add an image',
    searchTerms: ['image', 'picture', 'photo'],
    type: 'image',
  },
  {
    title: 'Callout',
    description: 'Add a callout block',
    searchTerms: ['callout', 'note', 'info'],
    type: 'callout',
  },
];

export function filterSlashCommands(query: string): SlashCommandItem[] {
  const normalizedQuery = query.toLowerCase().trim();

  if (!normalizedQuery) return SLASH_COMMANDS;

  return SLASH_COMMANDS.filter((item) => {
    const searchableText = [item.title, item.description, ...item.searchTerms].join(' ').toLowerCase();

    return searchableText.includes(normalizedQuery);
  });
}
