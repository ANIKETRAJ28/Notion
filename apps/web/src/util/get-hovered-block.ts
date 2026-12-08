import type { EditorView } from '@tiptap/pm/view';

import { BLOCKCONTAINER } from '../constants/block-variable';
import type { HoveredBlock } from '../schema/block-controls.type';

export function getHoveredBlock(view: EditorView, target: EventTarget | null): HoveredBlock | null {
  if (!(target instanceof Element)) {
    return null;
  }

  const element = target.closest<HTMLElement>(`[data-type="${BLOCKCONTAINER}"]`);

  if (!element || !view.dom.contains(element)) {
    return null;
  }

  const position = view.posAtDOM(element, 0) - 1;

  if (position < 0) {
    return null;
  }

  const node = view.state.doc.nodeAt(position);

  if (!node || node.type.name !== BLOCKCONTAINER) {
    return null;
  }

  const id = node.attrs.id;

  if (typeof id !== 'string' || !id) {
    return null;
  }

  return {
    id,
    position,
    element,
  };
}
