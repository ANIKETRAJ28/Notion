import { useQuery } from '@tanstack/react-query';

import { blockQueryKeys } from '@/constants/block-query-keys';
import { ApiError } from '@/lib/api-client';
import { blockService } from '@/services/block.service';
import { useAuthStore } from '@/store/auth/auth.store';

export function usePageDocument(pageId: string | undefined) {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: blockQueryKeys.pageDocument(pageId),

    queryFn: async () => {
      if (!accessToken) {
        throw new Error('Authentication required');
      }

      if (!pageId) {
        throw new Error('Page ID required');
      }

      const response = await blockService.getPageDocument(pageId, accessToken);

      return response.data;
    },

    enabled: Boolean(pageId && accessToken),

    staleTime: 30_000,

    refetchOnWindowFocus: false,

    refetchOnReconnect: false,

    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        return false;
      }

      return failureCount < 2;
    },
  });
}
