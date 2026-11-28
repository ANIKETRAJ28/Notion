import { useLayoutEffect, useRef } from 'react';

import type { BlockContent } from '../types/block.type';

interface CalloutBlockProps {
  content: BlockContent;
  onChange: (content: BlockContent) => void;
  autoFocus?: boolean;
}

export function CalloutBlock({ content, onChange, autoFocus = false }: CalloutBlockProps) {
  const text = typeof content.text === 'string' ? content.text : '';
  const icon = typeof content.icon === 'string' ? content.icon : '💡';

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function resizeTextarea() {
    const textarea = textareaRef.current;

    if (!textarea) return;

    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;
  }

  useLayoutEffect(() => {
    resizeTextarea();
  }, [text]);

  return (
    <div className="flex items-start gap-3 rounded-lg bg-muted p-4">
      <input
        type="text"
        value={icon}
        onChange={(event) =>
          onChange({
            ...content,
            icon: event.target.value,
          })
        }
        aria-label="Callout icon"
        className="w-9 shrink-0 bg-transparent text-xl outline-none"
      />

      <textarea
        ref={textareaRef}
        autoFocus={autoFocus}
        value={text}
        onChange={(event) =>
          onChange({
            ...content,
            text: event.target.value,
          })
        }
        placeholder="Write something important..."
        rows={1}
        className="min-h-7 w-full resize-none overflow-hidden bg-transparent text-sm leading-6 outline-none"
      />
    </div>
  );
}
