import { ArrowDown, ArrowLeftRight, ArrowUp, Copy, GripVertical, Trash2 } from 'lucide-react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { SLASH_COMMAND_ITEMS } from '../../constants/slash-command-items';
import type { BlockActionMenuProps } from '../../schema/block-controls.type';

export function BlockActionMenu({ blockId, onOpenChange, onAction, onTransform }: BlockActionMenuProps) {
  return (
    <DropdownMenu onOpenChange={onOpenChange}>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="block-control-button block-drag-handle"
            aria-label="Block actions"
            title="Block actions"
          />
        }
      >
        <GripVertical className="size-5" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" side="bottom" sideOffset={4} className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Block actions</DropdownMenuLabel>

          <DropdownMenuItem variant="destructive" onClick={() => onAction(blockId, 'delete')}>
            <Trash2 className="size-4" />
            Delete
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => onAction(blockId, 'duplicate')}>
            <Copy className="size-4" />
            Duplicate
          </DropdownMenuItem>

          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <ArrowLeftRight className="size-4" />
              Turn into
            </DropdownMenuSubTrigger>

            <DropdownMenuSubContent className="max-h-80 w-56 overflow-y-auto">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Turn into</DropdownMenuLabel>

                {SLASH_COMMAND_ITEMS.map((item) => {
                  const Icon = item.icon;

                  return (
                    <DropdownMenuItem key={item.id} onClick={() => onTransform(blockId, item.target)}>
                      <Icon className="size-4" />

                      {item.title}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => onAction(blockId, 'move-up')}>
            <ArrowUp className="size-4" />
            Move up
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => onAction(blockId, 'move-down')}>
            <ArrowDown className="size-4" />
            Move down
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
