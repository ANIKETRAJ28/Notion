import { apiRequest } from '@/lib/api-client';
import type {
  IAuthResponse,
  ICurrentUserResponse,
  ILoginCredentials,
  ILogoutResponse,
  IRefreshTokenResponse,
  IRegisterCredentials,
} from '@/types/auth/auth.type';

export const authService = {
  async register(credentials: IRegisterCredentials) {
    return apiRequest<IAuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  async login(credentials: ILoginCredentials) {
    return apiRequest<IAuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  async refreshToken() {
    return apiRequest<IRefreshTokenResponse>('/auth/refresh', {
      method: 'POST',
    });
  },

  async logout() {
    return apiRequest<ILogoutResponse>('/auth/logout', {
      method: 'GET',
    });
  },

  async getCurrentUser(accessToken: string) {
    return apiRequest<ICurrentUserResponse>('/auth/me', {
      method: 'GET',
      accessToken,
    });
  },
};
