import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

import type { SlashCommandMenuProps, SlashCommandMenuRef } from '../../schema/slash-command.type';

export const SlashCommandMenu = forwardRef<SlashCommandMenuRef, SlashCommandMenuProps>(function SlashCommandMenu(
  { items, command },
  ref,
) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeIndex = items.length > 0 ? Math.min(selectedIndex, items.length - 1) : 0;

  const selectItem = (index: number) => {
    const item = items[index];

    if (item) {
      command(item);
    }
  };

  const moveUp = () => {
    if (items.length === 0) return;

    setSelectedIndex((index) => (Math.min(index, items.length - 1) + items.length - 1) % items.length);
  };

  const moveDown = () => {
    if (items.length === 0) return;

    setSelectedIndex((index) => (Math.min(index, items.length - 1) + 1) % items.length);
  };

  useEffect(() => {
    setSelectedIndex(0);
  }, [items]);

  useEffect(() => {
    itemRefs.current[activeIndex]?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
  }, [activeIndex, items]);

  useImperativeHandle(ref, () => ({
    onKeyDown: (event: KeyboardEvent) => {
      switch (event.key) {
        case 'ArrowUp':
          moveUp();
          return true;

        case 'ArrowDown':
          moveDown();
          return true;

        case 'Tab':
          if (event.shiftKey) {
            moveUp();
          } else {
            moveDown();
          }

          return true;

        case 'Enter':
          selectItem(activeIndex);
          return true;

        default:
          return false;
      }
    },
  }));

  return (
    <div className="slash-command-menu">
      <div className="slash-command-heading">Basic blocks</div>

      {items.length === 0 ? (
        <div className="slash-command-empty">No results found.</div>
      ) : (
        items.map((item, index) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              ref={(element) => {
                itemRefs.current[index] = element;
              }}
              type="button"
              className={`slash-command-item ${index === activeIndex ? 'is-selected' : ''}`}
              onMouseEnter={() => setSelectedIndex(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectItem(index)}
            >
              <div className="slash-command-icon">
                <Icon className="size-5" />
              </div>

              <div className="slash-command-details">
                <span className="slash-command-title">{item.title}</span>

                <span className="slash-command-description">{item.description}</span>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
});
