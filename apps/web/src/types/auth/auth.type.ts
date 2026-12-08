import { z } from 'zod';

import type { loginSchema, registerSchema } from '@/schema/auth/auth.schema';

export type ILoginForm = z.infer<typeof loginSchema>;
export type IRegisterForm = z.infer<typeof registerSchema>;

export interface ILoginCredentials {
  email: string;
  password: string;
}

export interface IRegisterCredentials {
  name: string;
  email: string;
  password: string;
}

export interface IAuthUser {
  id: string;
  name: string;
  email: string;
  created_at: Date;
  updated_at: Date;
}

export interface IAuthWorkspace {
  id: string;
  name: string;
}

export interface IAuthResponse {
  success: string;
  message: string;
  data: {
    user: IAuthUser;
    accessToken: string;
    workspace?: IAuthWorkspace;
  };
}

export interface IRefreshTokenResponse {
  success: string;
  message: string;
  data: {
    accessToken: string;
  };
}

export interface ILogoutResponse {
  success: string;
  message: string;
}

export interface ICurrentUserResponse {
  success: string;
  data: {
    user: IAuthUser;
  };
}
