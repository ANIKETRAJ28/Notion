import { NodeViewContent, type NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { useState } from 'react';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

import { CALLOUT_ICONS, DEFAULT_CALLOUT_ICON } from '../../../constants/callout-icons';

export function CalloutBlockView({ node, editor, updateAttributes }: NodeViewProps) {
  const [open, setOpen] = useState(false);

  const icon = node.attrs.icon ?? DEFAULT_CALLOUT_ICON;

  const handleIconChange = (icon: string) => {
    updateAttributes({ icon });
    setOpen(false);
  };

  return (
    <NodeViewWrapper className="callout-block-view">
      <div className="callout-icon-wrapper" contentEditable={false}>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            type="button"
            className="callout-icon-button"
            disabled={!editor.isEditable}
            aria-label="Change callout icon"
          >
            {icon}
          </PopoverTrigger>

          <PopoverContent className="w-auto p-2" align="start">
            <div className="grid grid-cols-4 gap-1">
              {CALLOUT_ICONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="flex size-9 items-center justify-center rounded-md text-xl hover:bg-accent"
                  onClick={() => handleIconChange(item)}
                  aria-label={`Select ${item} icon`}
                  aria-pressed={icon === item}
                >
                  {item}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <NodeViewContent className="callout-content" />
    </NodeViewWrapper>
  );
}
