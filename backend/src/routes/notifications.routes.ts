/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import express from 'express';
import { listNotifications, markAsRead, markAllAsRead } from '../controllers/notifications.controller';
import { authenticate } from '../middleware/auth';

const router = express.Router();

router.use(authenticate as any);

router.get('/', listNotifications as any);
router.patch('/:id/read', markAsRead as any);
router.post('/mark-all-read', markAllAsRead as any);

export default router;
