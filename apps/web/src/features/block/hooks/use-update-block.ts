import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/stores/auth.store';

import { blockService } from '../services/block.service';
import type { BlockForPageResponse, UpdateBlock } from '../types/block.type';

interface UpdateBlockVariables {
  blockId: string;
  data: UpdateBlock;
}

export function useUpdateBlock(pageId: string) {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);

  return useMutation({
    mutationFn: ({ blockId, data }: UpdateBlockVariables) => {
      if (!accessToken) {
        throw new Error('You are not authorized');
      }
      return blockService.updateBlock(blockId, data, accessToken);
    },
    onSuccess: ({ data }) => {
      queryClient.setQueryData<BlockForPageResponse>(['blocks', pageId], (previous) => {
        if (!previous) return previous;
        return {
          ...previous,
          data: {
            ...previous.data,
            blocks: previous.data.blocks.map((block) => (block.id === data.block.id ? data.block : block)),
          },
        };
      });
    },
  });
}
