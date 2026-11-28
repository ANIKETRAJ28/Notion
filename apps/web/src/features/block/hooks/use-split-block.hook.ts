import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/stores/auth.store';

import { blockService } from '../services/block.service';
import type { BlockForPageResponse, SplitBlock } from '../types/block.type';

export function useSplitBlock(pageId: string) {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);

  return useMutation({
    mutationFn: (data: SplitBlock) => {
      if (!accessToken) {
        throw new Error('You are not authenticated');
      }

      return blockService.splitBlock(data, accessToken);
    },

    onSuccess: ({ data }, variables) => {
      queryClient.setQueryData<BlockForPageResponse>(['blocks', pageId], (previous) => {
        if (!previous) return previous;

        const updatedBlocks = [...previous.data.blocks];

        const currentBlockIndex = updatedBlocks.findIndex((block) => block.id === variables.block_id);

        if (currentBlockIndex === -1) return previous;

        // Update the existing block's content.
        updatedBlocks[currentBlockIndex] = {
          ...updatedBlocks[currentBlockIndex],
          content: variables.before_content,
        };

        // Insert the newly created block immediately after the current block.
        updatedBlocks.splice(currentBlockIndex + 1, 0, data.block);

        return {
          ...previous,
          data: {
            ...previous.data,
            blocks: updatedBlocks,
          },
        };
      });
    },
  });
}
