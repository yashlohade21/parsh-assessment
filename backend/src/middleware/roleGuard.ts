/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { Response, NextFunction } from 'express';
import type { AuthRequest } from '../types';

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next({ status: 401, message: 'Authentication required' });
      return;
    }

    if (!roles.includes(req.user.role)) {
      next({ status: 403, message: 'Insufficient permissions' });
      return;
    }

    next();
  };
}
