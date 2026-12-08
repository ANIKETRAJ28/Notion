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

export type BlockTransformTarget =
  | {
      type: typeof HEADING;
      attrs: {
        level: 1 | 2 | 3 | 4;
      };
    }
  | {
      type:
        | typeof PARAGRAPH
        | typeof BULLETLISTITEM
        | typeof NUMBEREDLISTITEM
        | typeof TODOLISTITEM
        | typeof QUOTE
        | typeof CALLOUT
        | typeof CODEBLOCK
        | typeof DIVIDER
        | typeof IMAGE;

      attrs?: Record<string, unknown>;
    };
