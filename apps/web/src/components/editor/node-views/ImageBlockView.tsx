import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { ImageOff, ImagePlus, Pencil } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { isValidImageUrl } from '../../../util/is-valid-image-url';

export function ImageBlockView({ node, editor, updateAttributes, selected }: NodeViewProps) {
  const src: string | null = node.attrs.src;
  const alt: string = node.attrs.alt ?? '';
  const caption: string = node.attrs.caption ?? '';

  const [isEditing, setIsEditing] = useState(false);
  const [url, setUrl] = useState(src ?? '');
  const [error, setError] = useState('');
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const showForm = !src || isEditing;
  const imageFailed = Boolean(src && failedSrc === src);

  const handleEmbed = () => {
    const trimmedUrl = url.trim();

    if (!isValidImageUrl(trimmedUrl)) {
      setError('Please enter a valid image URL.');
      return;
    }

    updateAttributes({
      src: trimmedUrl,
    });

    setError('');
    setFailedSrc(null);
    setIsEditing(false);
  };

  const handleReplace = () => {
    setUrl(src ?? '');
    setError('');
    setIsEditing(true);
  };

  const handleCancel = () => {
    setUrl(src ?? '');
    setError('');
    setIsEditing(false);
  };

  return (
    <NodeViewWrapper className={`image-block-view ${selected ? 'image-block-selected' : ''}`} contentEditable={false}>
      {showForm && editor.isEditable ? (
        <div className="image-block-placeholder">
          <ImagePlus className="size-8 text-muted-foreground" />

          <span className="text-sm font-medium">{src ? 'Replace image' : 'Add an image'}</span>

          <div className="image-block-form">
            <Input
              value={url}
              placeholder="Paste an image URL"
              onChange={(event) => {
                setUrl(event.target.value);
                setError('');
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  event.stopPropagation();
                  handleEmbed();
                }

                if (event.key === 'Escape') {
                  event.stopPropagation();
                  handleCancel();
                }
              }}
            />

            {error && <p className="text-xs text-destructive">{error}</p>}

            <div className="flex gap-2">
              <Button type="button" className="flex-1" onClick={handleEmbed}>
                Embed image
              </Button>

              {src && (
                <Button type="button" variant="outline" onClick={handleCancel}>
                  Cancel
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : src ? (
        <div className="image-block-preview">
          {editor.isEditable && (
            <div className="image-block-toolbar">
              <Button type="button" variant="ghost" size="sm" onClick={handleReplace}>
                <Pencil className="size-3.5" />
                Replace
              </Button>
            </div>
          )}

          {imageFailed ? (
            <div className="image-block-placeholder">
              <ImageOff className="size-8 text-muted-foreground" />

              <span className="text-sm text-muted-foreground">Unable to load image</span>
            </div>
          ) : (
            <img
              src={src}
              alt={alt}
              draggable={false}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setFailedSrc(src)}
              className="image-block-image"
            />
          )}

          <input
            type="text"
            className="image-block-caption"
            aria-label="Image caption"
            placeholder="Write a caption..."
            value={caption}
            readOnly={!editor.isEditable}
            onChange={(event) =>
              updateAttributes({
                caption: event.target.value,
              })
            }
          />
        </div>
      ) : (
        <div className="image-block-placeholder">No image available</div>
      )}
    </NodeViewWrapper>
  );
}
