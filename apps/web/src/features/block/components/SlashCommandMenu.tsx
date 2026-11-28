import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

import type { SlashCommandItem } from '@/features/block/utils/slash-command-data';

interface SlashCommandMenuProps {
  items: SlashCommandItem[];
  command: (item: SlashCommandItem) => void;
}

export interface SlashCommandMenuRef {
  onKeyDown: (event: KeyboardEvent) => boolean;
}

export const SlashCommandMenu = forwardRef<SlashCommandMenuRef, SlashCommandMenuProps>(({ items, command }, ref) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({
      block: 'nearest',
      behavior: 'smooth',
    });
  }, [selectedIndex]);

  function selectItem(index: number) {
    const item = items[index];

    if (item) {
      command(item);
    }
  }

  useImperativeHandle(ref, () => ({
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();

        setSelectedIndex((previous) => (items.length === 0 ? 0 : (previous + 1) % items.length));

        return true;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();

        setSelectedIndex((previous) => (items.length === 0 ? 0 : (previous - 1 + items.length) % items.length));

        return true;
      }

      if (event.key === 'Enter') {
        event.preventDefault();
        selectItem(selectedIndex);
        return true;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        return true;
      }

      return false;
    },
  }));

  // Keep the selected index valid when filtering changes the results.
  const activeIndex = Math.min(selectedIndex, Math.max(items.length - 1, 0));

  return (
    <div className="z-50 w-72 overflow-hidden rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg">
      <div className="max-h-80 overflow-y-auto">
        {items.length === 0 ? (
          <div className="px-3 py-5 text-center text-sm text-muted-foreground">No matching commands</div>
        ) : (
          items.map((item, index) => (
            <button
              key={item.type}
              type="button"
              ref={index === selectedIndex ? activeItemRef : null}
              className={`flex w-full flex-col rounded-md px-3 py-2 text-left ${
                index === activeIndex ? 'bg-accent text-accent-foreground' : ''
              }`}
              onMouseDown={(event) => {
                // Keep focus in the editor until the command is selected.
                event.preventDefault();
                selectItem(index);
              }}
              onMouseEnter={() => setSelectedIndex(index)}
            >
              <span className="text-sm font-medium">{item.title}</span>
              <span className="text-xs text-muted-foreground">{item.description}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
});

SlashCommandMenu.displayName = 'SlashCommandMenu';
