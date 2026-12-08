import { NodeViewContent, type NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { CODE_LANGUAGES } from '../../../constants/code-languages';

export function CodeBlockView({ node, editor, updateAttributes }: NodeViewProps) {
  const language = node.attrs.language ?? 'auto';

  const [copied, setCopied] = useState(false);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleLanguageChange = (value: string) => {
    updateAttributes({
      language: value === 'auto' ? null : value,
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(node.textContent);

      setCopied(true);

      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }

      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch (error) {
      console.error('Failed to copy code:', error);
    }
  };

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  return (
    <NodeViewWrapper className="code-block-view">
      <div className="code-block-toolbar" contentEditable={false}>
        <Select value={language} onValueChange={handleLanguageChange} disabled={!editor.isEditable}>
          <SelectTrigger className="h-7 w-fit gap-2 border-none bg-transparent text-xs shadow-none">
            <SelectValue placeholder="Select language" />
          </SelectTrigger>

          <SelectContent className="max-h-72">
            <SelectItem value="auto">Auto detect</SelectItem>

            <SelectItem value="plaintext">Plain text</SelectItem>

            {CODE_LANGUAGES.map((language) => (
              <SelectItem key={language.value} value={language.value}>
                {language.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 px-2 text-xs"
          onMouseDown={(event) => event.preventDefault()}
          onClick={handleCopy}
          aria-label={copied ? 'Code copied' : 'Copy code'}
        >
          {copied ? <Check className="size-3.5 text-green-600" /> : <Copy className="size-3.5" />}

          <span aria-live="polite">{copied ? 'Copied!' : 'Copy'}</span>
        </Button>
      </div>

      <pre>
        <NodeViewContent className={node.attrs.language ? `language-${node.attrs.language}` : undefined} />
      </pre>
    </NodeViewWrapper>
  );
}
