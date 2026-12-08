import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/store/auth/auth.store';

import { blockQueryKeys } from '../../constants/block-query-keys';
import type { PageDocument, SyncBlocksInput } from '../../schema/block.type';
import { blockService } from '../../services/block.service';

export function useSyncBlocks(pageId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: [...blockQueryKeys.pageDocument(pageId), 'sync'],

    mutationFn: async (data: SyncBlocksInput): Promise<PageDocument> => {
      const accessToken = useAuthStore.getState().accessToken;

      if (!accessToken) {
        throw new Error('Authentication required');
      }

      if (!pageId) {
        throw new Error('Page ID required');
      }

      const response = await blockService.syncBlocks(pageId, data, accessToken);

      return response.data;
    },

    onMutate: async () => {
      await queryClient.cancelQueries({
        queryKey: blockQueryKeys.pageDocument(pageId),
        exact: true,
      });
    },

    onSuccess: (document) => {
      queryClient.setQueryData<PageDocument>(blockQueryKeys.pageDocument(pageId), document);
    },

    retry: false,
  });
}
