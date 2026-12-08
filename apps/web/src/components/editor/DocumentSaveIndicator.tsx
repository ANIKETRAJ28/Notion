import { AlertCircle, Check, Cloud, Loader2 } from 'lucide-react';

import type { DocumentSaveStatus } from '../../schema/document.type';

interface DocumentSaveIndicatorProps {
  status: DocumentSaveStatus;
}

export function DocumentSaveIndicator({ status }: DocumentSaveIndicatorProps) {
  switch (status) {
    case 'saved':
      return (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Check className="size-3.5" />
          <span>All changes saved</span>
        </div>
      );

    case 'unsaved':
      return (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Cloud className="size-3.5" />
          <span>Unsaved changes</span>
        </div>
      );

    case 'saving':
      return (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" />
          <span>Saving...</span>
        </div>
      );

    case 'error':
      return (
        <div className="flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle className="size-3.5" />
          <span>Failed to save</span>
        </div>
      );

    case 'conflict':
      return (
        <div className="flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle className="size-3.5" />
          <span>Version conflict</span>
        </div>
      );
  }
}
