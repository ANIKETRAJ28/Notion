import type { Editor } from '@tiptap/core';
import type { Command } from '@tiptap/pm/state';
import { Plus } from 'lucide-react';

import { deleteBlock } from '../../commands/delete-block.command';
import { duplicateBlock } from '../../commands/duplicate-block.command';
import { insertBlockAfter } from '../../commands/insert-block-after.command';
import { transformBlockById } from '../../commands/transform-block.command';
import type { BlockAction } from '../../schema/block-controls.type';
import type { BlockTransformTarget } from '../../schema/block-transform.type';
import { BlockActionMenu } from './BlockActionMenu';

interface BlockControlsProps {
  editor: Editor;
  blockId: string;
  onMenuOpenChange: (open: boolean) => void;
}

export function BlockControls({ editor, blockId, onMenuOpenChange }: BlockControlsProps) {
  const executeBlockCommand = (command: Command) => {
    requestAnimationFrame(() => {
      if (editor.isDestroyed || !editor.isEditable) {
        return;
      }

      const { state, view } = editor;

      const executed = command(state, view.dispatch);

      if (executed) {
        view.focus();
      }
    });
  };

  const handleAddBlock = () => {
    if (editor.isDestroyed || !editor.isEditable) {
      return;
    }

    const { view } = editor;

    view.focus();

    insertBlockAfter(blockId, {
      openSlashMenu: true,
    })(view.state, view.dispatch);
  };

  const handleBlockAction = (targetBlockId: string, action: BlockAction) => {
    if (editor.isDestroyed || !editor.isEditable) {
      return;
    }

    switch (action) {
      case 'delete': {
        executeBlockCommand(deleteBlock(targetBlockId));

        break;
      }

      case 'duplicate': {
        executeBlockCommand(duplicateBlock(targetBlockId));

        break;
      }

      case 'move-up':
      case 'move-down': {
        console.log({
          blockId: targetBlockId,
          action,
        });

        break;
      }
    }
  };

  const handleTransformBlock = (targetBlockId: string, target: BlockTransformTarget) => {
    executeBlockCommand(transformBlockById(targetBlockId, target));
  };

  return (
    <div className="block-controls">
      <button
        type="button"
        className="block-control-button"
        aria-label="Add block"
        title="Add block"
        onMouseDown={(event) => event.preventDefault()}
        onClick={handleAddBlock}
      >
        <Plus className="size-5" />
      </button>

      <BlockActionMenu
        blockId={blockId}
        onOpenChange={onMenuOpenChange}
        onAction={handleBlockAction}
        onTransform={handleTransformBlock}
      />
    </div>
  );
}
