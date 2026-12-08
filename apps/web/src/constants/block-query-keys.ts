export const blockQueryKeys = {
  all: ['blocks'] as const,

  pageDocument: (pageId: string | undefined) => [...blockQueryKeys.all, 'document', pageId] as const,
};
