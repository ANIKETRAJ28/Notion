export const DOCUMENT = 'doc' as const;
export const BLOCKGROUP = 'blockGroup' as const;
export const BLOCKCONTAINER = 'blockContainer' as const;
export const BLOCKCONTENT = 'blockContent' as const;

export const PARAGRAPH = 'paragraph' as const;
export const HEADING = 'heading' as const;
export const BULLETLISTITEM = 'bulletListItem' as const;
export const NUMBEREDLISTITEM = 'numberedListItem' as const;
export const TODOLISTITEM = 'todoListItem' as const;
export const QUOTE = 'quote' as const;
export const CODEBLOCK = 'codeBlock' as const;
export const DIVIDER = 'divider' as const;
export const CALLOUT = 'callout' as const;
export const IMAGE = 'image' as const;

export const BLOCKKEYBOARD = 'blockKeyboard' as const;

export const MERGEABLE_BLOCK_TYPES: ReadonlySet<string> = new Set([
  PARAGRAPH,
  HEADING,
  BULLETLISTITEM,
  NUMBEREDLISTITEM,
  TODOLISTITEM,
  QUOTE,
  CALLOUT,
]);

export const RESETTABLE_BLOCK_TYPES: ReadonlySet<string> = new Set([
  HEADING,
  BULLETLISTITEM,
  NUMBEREDLISTITEM,
  TODOLISTITEM,
  QUOTE,
  CALLOUT,
]);

export const LIST_BLOCK_TYPES: ReadonlySet<string> = new Set([BULLETLISTITEM, NUMBEREDLISTITEM, TODOLISTITEM]);

export const ATOMIC_BLOCK_TYPES: ReadonlySet<string> = new Set([DIVIDER, IMAGE]);
