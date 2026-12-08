import type { BlockContent, BlockType } from '../schema/block.type';

interface RichTextNode {
  type?: string;
  text?: string;
  content?: RichTextNode[];
  attrs?: Record<string, unknown>;
  marks?: unknown[];
}

function isRichTextNode(value: unknown): value is RichTextNode {
  return typeof value === 'object' && value !== null;
}

/**
 * Finds the first paragraph/heading and returns its inline nodes.
 * This handles nested structures such as:
 * bulletList -> listItem -> paragraph -> text
 */
function findInlineContent(nodes: RichTextNode[]): RichTextNode[] {
  for (const node of nodes) {
    if (node.type === 'paragraph' || node.type === 'heading') {
      return node.content ?? [];
    }

    if (node.content) {
      const result = findInlineContent(node.content);

      if (result.length > 0) {
        return result;
      }
    }
  }

  return [];
}

function getInlineContent(content: BlockContent): RichTextNode[] {
  console.log('getInlineContent: ', content);
  if (!Array.isArray(content.content)) {
    return [];
  }

  const nodes = content.content.filter(isRichTextNode);
  return findInlineContent(nodes);
}

function getText(nodes: RichTextNode[]): string {
  return nodes
    .map((node) => {
      if (typeof node.text === 'string') {
        return node.text;
      }

      return node.content ? getText(node.content) : '';
    })
    .join('');
}

export function transformBlockContent(type: BlockType, content: BlockContent): BlockContent {
  const inlineContent = getInlineContent(content);
  const text = getText(inlineContent);

  switch (type) {
    case 'paragraph':
      return {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: inlineContent,
          },
        ],
      };

    case 'heading_1':
    case 'heading_2':
    case 'heading_3':
      return {
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: {
              level: type === 'heading_1' ? 1 : type === 'heading_2' ? 2 : 3,
            },
            content: inlineContent,
          },
        ],
      };

    case 'bulleted_list_item':
      return {
        type: 'doc',
        content: [
          {
            type: 'bulletList',
            content: [
              {
                type: 'listItem',
                content: [
                  {
                    type: 'paragraph',
                    content: inlineContent,
                  },
                ],
              },
            ],
          },
        ],
      };

    case 'numbered_list_item':
      return {
        type: 'doc',
        content: [
          {
            type: 'orderedList',
            content: [
              {
                type: 'listItem',
                content: [
                  {
                    type: 'paragraph',
                    content: inlineContent,
                  },
                ],
              },
            ],
          },
        ],
      };

    case 'quote':
      return {
        type: 'doc',
        content: [
          {
            type: 'blockquote',
            content: [
              {
                type: 'paragraph',
                content: inlineContent,
              },
            ],
          },
        ],
      };

    case 'code':
      return {
        type: 'doc',
        content: [
          {
            type: 'codeBlock',
            content: text ? [{ type: 'text', text }] : [],
          },
        ],
      };

    case 'divider':
      return {
        type: 'doc',
        content: [{ type: 'horizontalRule' }],
      };

    case 'todo':
      return {
        text,
        checked: false,
      };

    case 'callout':
      return {
        icon: '💡',
        text,
      };

    case 'image':
      return {
        url: '',
        alt: '',
      };

    default:
      return content;
  }
}
