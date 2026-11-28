import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/stores/auth.store';

import { blockService } from '../services/block.service';
import type { BlockForPageResponse, CreateBlock } from '../types/block.type';

export function useCreateBlock() {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);

  return useMutation({
    mutationFn: (data: CreateBlock) => {
      if (!accessToken) {
        throw new Error('You are not authenticated');
      }

      return blockService.createBlock(data, accessToken);
    },

    onSuccess: ({ data }, variables) => {
      queryClient.setQueryData<BlockForPageResponse>(['blocks', variables.page_id], (previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          data: {
            ...previous.data,
            blocks: [...previous.data.blocks, data.block].sort((a, b) => Number(a.position) - Number(b.position)),
          },
        };
      });
    },
  });
}
