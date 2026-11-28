import type { KeyboardEvent } from 'react';
import { useEffect, useRef } from 'react';

import type { BlockContent, BlockType, SplitBlockContent } from '../types/block.type';

interface TodoBlockProps {
  content: BlockContent;
  onChange: (content: BlockContent) => void;
  onEnter: (data: SplitBlockContent) => void;
  onSlashCommand: (type: BlockType, content: BlockContent) => void;
  onDelete: () => void;
  onNavigate: (direction: 'up' | 'down') => void;
  autoFocus?: boolean;
  focusPosition?: 'start' | 'end';
}

export function TodoBlock({
  content,
  onChange,
  onEnter,
  onSlashCommand,
  onDelete,
  onNavigate,
  autoFocus = false,
  focusPosition = 'end',
}: TodoBlockProps) {
  const textInputRef = useRef<HTMLInputElement>(null);

  const text = typeof content.text === 'string' ? content.text : '';
  const checked = content.checked === true;

  useEffect(() => {
    if (!autoFocus) return;

    const input = textInputRef.current;
    if (!input) return;

    input.focus();

    const position = focusPosition === 'start' ? 0 : input.value.length;
    input.setSelectionRange(position, position);
  }, [autoFocus, focusPosition]);

  function handleTextChange(value: string) {
    onChange({ text: value, checked });
  }

  function handleCheckedChange(value: boolean) {
    onChange({ text, checked: value });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const start = input.selectionStart ?? text.length;
    const end = input.selectionEnd ?? start;

    const isEmpty = text.trim().length === 0;

    // Backspace at the beginning.
    if (event.key === 'Backspace' && start === 0 && end === 0) {
      event.preventDefault();

      if (isEmpty) {
        onDelete();
      } else {
        onSlashCommand('paragraph', { text, checked });
      }

      return;
    }

    // Navigate to the previous block.
    if (event.key === 'ArrowUp' && start === 0 && end === 0) {
      event.preventDefault();
      onNavigate('up');
      return;
    }

    // Navigate to the next block.
    if (event.key === 'ArrowDown' && start === text.length && end === text.length) {
      event.preventDefault();
      onNavigate('down');
      return;
    }

    if (event.key !== 'Enter') return;

    event.preventDefault();

    // Empty todo becomes a paragraph.
    if (isEmpty) {
      onSlashCommand('paragraph', { text: '', checked: false });
      return;
    }

    const beforeText = text.slice(0, start);
    const afterText = text.slice(end);

    onEnter({
      before_content: { text: beforeText, checked },
      after_content: { text: afterText, checked: false },
      new_block_type: 'todo',
    });
  }

  return (
    <div className="flex items-center gap-3 py-1">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => handleCheckedChange(event.target.checked)}
        className="size-4 cursor-pointer accent-primary"
      />

      <input
        ref={textInputRef}
        type="text"
        value={text}
        onChange={(event) => handleTextChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="To-do"
        className={`w-full bg-transparent text-base outline-none ${
          checked ? 'text-muted-foreground line-through' : ''
        }`}
      />
    </div>
  );
}
