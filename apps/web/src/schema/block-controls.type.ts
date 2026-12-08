import type { BlockTransformTarget } from './block-transform.type';

export interface HoveredBlock {
  id: string;
  position: number;
  element: HTMLElement;
}

export type BlockAction = 'delete' | 'duplicate' | 'move-up' | 'move-down';

export interface BlockActionMenuProps {
  blockId: string;
  onOpenChange: (open: boolean) => void;
  onAction: (blockId: string, action: BlockAction) => void;
  onTransform: (blockId: string, target: BlockTransformTarget) => void;
}
