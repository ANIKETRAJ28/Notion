import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/stores/auth.store';

import { blockService } from '../services/block.service';
import type { BlockForPageResponse } from '../types/block.type';

export function useDeleteBlock(pageId: string) {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);

  return useMutation({
    mutationFn: (blockId: string) => {
      if (!accessToken) throw new Error('You are not authorized');
      return blockService.deleteBlock(blockId, accessToken);
    },

    onSuccess: (_response, blockId) => {
      queryClient.setQueryData<BlockForPageResponse>(['blocks', pageId], (previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          data: {
            ...previous.data,
            blocks: previous.data.blocks.filter((block) => block.id !== blockId),
          },
        };
      });
    },
  });
}
