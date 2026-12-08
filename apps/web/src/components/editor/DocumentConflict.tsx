interface DocumentConflictProps {
  isReloading: boolean;
  onReload: () => void;
}

export function DocumentConflict({ isReloading, onReload }: DocumentConflictProps) {
  return (
    <div className="mb-4 rounded-md border border-destructive/30 p-3">
      <p className="text-sm font-medium">Document version conflict</p>

      <p className="mt-1 text-sm text-muted-foreground">
        This document has changed on the server. Your local changes have not been saved.
      </p>

      <button
        type="button"
        disabled={isReloading}
        className="mt-3 rounded-md border px-3 py-1.5 text-sm disabled:opacity-50"
        onClick={onReload}
      >
        {isReloading ? 'Reloading...' : 'Reload latest version'}
      </button>
    </div>
  );
}
