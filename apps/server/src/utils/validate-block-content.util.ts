import { z } from 'zod';

import type { IBlockType, ISyncBlock } from '../schema/block.schema.js';
import { AppError } from './app-error.util.js';

// Supported formatting marks from Tiptap StarterKit.
const markSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('bold'),
  }),

  z.strictObject({
    type: z.literal('italic'),
  }),

  z.strictObject({
    type: z.literal('strike'),
  }),

  z.strictObject({
    type: z.literal('underline'),
  }),

  z.strictObject({
    type: z.literal('code'),
  }),

  z.strictObject({
    type: z.literal('link'),
    attrs: z.strictObject({
      href: z.string(),
      target: z.string().nullable().optional(),
      rel: z.string().nullable().optional(),
      class: z.string().nullable().optional(),
      title: z.string().nullable().optional(),
    }),
  }),
]);

// A text node must contain non-empty text.
const textNodeSchema = z.strictObject({
  type: z.literal('text'),
  text: z.string().min(1),
  marks: z.array(markSchema).optional(),
});

// Represents a line break inside a text block.
const hardBreakNodeSchema = z.strictObject({
  type: z.literal('hardBreak'),
  marks: z.array(markSchema).optional(),
});

// Supported inline nodes.
const inlineNodeSchema = z.discriminatedUnion('type', [textNodeSchema, hardBreakNodeSchema]);

const inlineContentSchema = z.array(inlineNodeSchema).optional();

// Paragraph
const paragraphContentSchema = z.strictObject({
  type: z.literal('paragraph'),
  content: inlineContentSchema,
});

// Heading
const headingContentSchema = z.strictObject({
  type: z.literal('heading'),

  attrs: z.strictObject({
    level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  }),

  content: inlineContentSchema,
});

// Bulleted list item
const bulletListItemContentSchema = z.strictObject({
  type: z.literal('bulletListItem'),
  content: inlineContentSchema,
});

// Numbered list item
const numberedListItemContentSchema = z.strictObject({
  type: z.literal('numberedListItem'),
  content: inlineContentSchema,
});

// Todo list item
const todoListItemContentSchema = z.strictObject({
  type: z.literal('todoListItem'),

  attrs: z.strictObject({
    checked: z.boolean(),
  }),

  content: inlineContentSchema,
});

// Quote
const quoteContentSchema = z.strictObject({
  type: z.literal('quote'),
  content: inlineContentSchema,
});

// Code blocks allow plain text without formatting marks.
const codeTextNodeSchema = z.strictObject({
  type: z.literal('text'),
  text: z.string().min(1),
});

// Code block
const codeBlockContentSchema = z.strictObject({
  type: z.literal('codeBlock'),

  attrs: z.strictObject({
    language: z.string().nullable(),
  }),

  content: z.array(codeTextNodeSchema).optional(),
});

// Divider is an atomic node without inline content.
const dividerContentSchema = z.strictObject({
  type: z.literal('divider'),
});

// Callout
const calloutContentSchema = z.strictObject({
  type: z.literal('callout'),

  attrs: z.strictObject({
    icon: z.string(),
  }),

  content: inlineContentSchema,
});

// Image is an atomic node with attributes.
const imageContentSchema = z.strictObject({
  type: z.literal('image'),

  attrs: z.strictObject({
    src: z.string().nullable(),
    alt: z.string(),
    caption: z.string(),
  }),
});

// Maps database block types to their corresponding
// Tiptap content node schemas.
const blockContentSchemas: Record<IBlockType, z.ZodType> = {
  paragraph: paragraphContentSchema,

  heading_1: headingContentSchema,
  heading_2: headingContentSchema,
  heading_3: headingContentSchema,
  heading_4: headingContentSchema,

  bulleted_list_item: bulletListItemContentSchema,
  numbered_list_item: numberedListItemContentSchema,

  todo: todoListItemContentSchema,
  quote: quoteContentSchema,
  code: codeBlockContentSchema,
  divider: dividerContentSchema,
  callout: calloutContentSchema,
  image: imageContentSchema,
};

// Maps database heading types to their expected Tiptap levels.
const headingLevels: Partial<Record<IBlockType, number>> = {
  heading_1: 1,
  heading_2: 2,
  heading_3: 3,
  heading_4: 4,
};

export function validateBlockContent(block: ISyncBlock): void {
  const schema = blockContentSchemas[block.type];

  if (!schema) {
    throw new AppError(`Unsupported block type: ${block.type}`, 400);
  }

  const validation = schema.safeParse(block.content);

  if (!validation.success) {
    const issue = validation.error.issues[0];

    const path = issue?.path.join('.') || 'content';

    throw new AppError(
      `Invalid content for block ${block.id} at ${path}: ${issue?.message ?? 'Invalid block content'}`,
      400,
    );
  }

  const expectedHeadingLevel = headingLevels[block.type];

  // Ensure the database heading type matches the actual node level.
  if (expectedHeadingLevel !== undefined) {
    const heading = headingContentSchema.parse(block.content);

    if (heading.attrs.level !== expectedHeadingLevel) {
      throw new AppError(`Invalid heading level for block ${block.id}. Expected level ${expectedHeadingLevel}`, 400);
    }
  }
}

// Validates the content of every block in the incoming snapshot.
export function validateBlocksContent(blocks: ISyncBlock[]): void {
  for (const block of blocks) {
    validateBlockContent(block);
  }
}
