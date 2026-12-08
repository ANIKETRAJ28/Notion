import type { Command } from '@tiptap/pm/state';
import { TextSelection } from '@tiptap/pm/state';

import { BLOCKCONTAINER, PARAGRAPH } from '../constants/block-variable';
import { getBlockById } from '../util/get-block-by-id';

interface InsertBlockAfterOptions {
  openSlashMenu?: boolean;
}

export function insertBlockAfter(blockId: string, options: InsertBlockAfterOptions = {}): Command {
  return (state, dispatch) => {
    const { schema, doc } = state;

    const current = getBlockById(doc, blockId);

    if (!current) {
      return false;
    }

    const { blockEnd } = current;

    const { openSlashMenu = false } = options;

    const paragraph = schema.nodes[PARAGRAPH].createChecked(null, openSlashMenu ? schema.text('/') : undefined);

    const newContainer = schema.nodes[BLOCKCONTAINER].createChecked(null, [paragraph]);

    if (!dispatch) {
      return true;
    }

    const tr = state.tr;

    tr.insert(blockEnd, newContainer);

    const cursorPosition = blockEnd + 2 + paragraph.content.size;

    tr.setSelection(TextSelection.create(tr.doc, cursorPosition));

    dispatch(tr.scrollIntoView());

    return true;
  };
}
