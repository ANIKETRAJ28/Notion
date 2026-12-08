import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/store/auth/auth.store';

import type { CreatePageInput } from '../../schema/page.types';
import { pageService } from '../../services/page.service';

export function useCreatePage() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreatePageInput) => {
      if (!accessToken) {
        throw new Error('Authentication required');
      }

      return pageService.createPage(input, accessToken);
    },

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['pages', 'workspace', variables.workspace_id, variables.parent_page_id],
      });
    },
  });
}
