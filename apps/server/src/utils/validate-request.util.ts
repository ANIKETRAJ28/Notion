import { Request } from 'express';

import { AppError } from './app-error.util.js';

export function getAuthenticatedUserId(req: Request): string {
  const userId = req.user?.id;
  if (!userId) {
    throw new AppError('Authentication required', 401);
  }

  return userId;
}
