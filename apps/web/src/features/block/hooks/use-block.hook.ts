import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/stores/auth.store';

import { blockService } from '../services/block.service';

export function useBlock(pageId: string | undefined) {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: ['blocks', pageId],
    queryFn: () => {
      if (!accessToken) {
        throw new Error('Authentication required');
      }

      if (!pageId) {
        throw new Error('Page Id required');
      }
      return blockService.getBlocksForPage(pageId, accessToken);
    },
    enabled: Boolean(pageId && accessToken),
  });
}
