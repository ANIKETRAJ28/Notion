import type { LucideIcon } from 'lucide-react';

import type { BlockTransformTarget } from './block-transform.type';

export interface SlashCommandItem {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  keywords: string[];
  target: BlockTransformTarget;
}

export interface SlashCommandMenuProps {
  items: SlashCommandItem[];
  command: (item: SlashCommandItem) => void;
}

export interface SlashCommandMenuRef {
  onKeyDown: (event: KeyboardEvent) => boolean;
}
