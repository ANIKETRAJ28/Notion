import type { Command } from '@tiptap/pm/state';
import { TextSelection } from '@tiptap/pm/state';

import { BLOCKCONTAINER, CODEBLOCK, PARAGRAPH } from '../constants/block-variable';
import { getCurrentBlock } from '../util/get-current-block';

export const exitCodeBlock: Command = (state, dispatch) => {
  const current = getCurrentBlock(state);

  if (!current) {
    return false;
  }

  const { block, blockEnd } = current;

  const contentNode = block.child(0);

  if (contentNode.type.name !== CODEBLOCK) {
    return false;
  }

  const { schema } = state;

  const paragraph = schema.nodes[PARAGRAPH].createChecked();

  const newContainer = schema.nodes[BLOCKCONTAINER].createChecked(null, [paragraph]);

  if (!dispatch) {
    return true;
  }

  const tr = state.tr;

  tr.insert(blockEnd, newContainer);

  tr.setSelection(TextSelection.create(tr.doc, blockEnd + 2));

  dispatch(tr.scrollIntoView());

  return true;
};
