import type { BlockContent } from '../types/block.type';

interface ImageBlockProps {
  content: BlockContent;
  onChange: (content: BlockContent) => void;
}

export function ImageBlock({ content, onChange }: ImageBlockProps) {
  const url = typeof content.url === 'string' ? content.url : '';
  const alt = typeof content.alt === 'string' ? content.alt : '';

  return (
    <div className="space-y-3">
      <input
        type="url"
        value={url}
        onChange={(event) =>
          onChange({
            ...content,
            url: event.target.value,
          })
        }
        placeholder="Paste image URL..."
        className="w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
      />

      {url && (
        <img
          src={url}
          alt={alt}
          className="max-h-125 max-w-full rounded-lg object-contain"
          onError={(event) => {
            event.currentTarget.style.display = 'none';
          }}
          onLoad={(event) => {
            event.currentTarget.style.display = 'block';
          }}
        />
      )}

      {url && (
        <input
          type="text"
          value={alt}
          onChange={(event) =>
            onChange({
              ...content,
              alt: event.target.value,
            })
          }
          placeholder="Image description (optional)"
          className="w-full bg-transparent text-sm text-muted-foreground outline-none"
        />
      )}
    </div>
  );
}
