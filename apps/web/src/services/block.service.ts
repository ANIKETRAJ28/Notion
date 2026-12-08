import { apiRequest } from '@/lib/api-client';
import type { PageDocumentResponse, SyncBlocksInput } from '@/schema/block.type';

export const blockService = {
  async getPageDocument(pageId: string, accessToken: string): Promise<PageDocumentResponse> {
    return apiRequest<PageDocumentResponse>(`/blocks/page/${pageId}`, {
      method: 'GET',
      accessToken,
    });
  },

  async syncBlocks(pageId: string, data: SyncBlocksInput, accessToken: string): Promise<PageDocumentResponse> {
    return apiRequest<PageDocumentResponse>(`/blocks/page/${pageId}/sync`, {
      method: 'PUT',
      body: JSON.stringify(data),
      accessToken,
    });
  },
};
