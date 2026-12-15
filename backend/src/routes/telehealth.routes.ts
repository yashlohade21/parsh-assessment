/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import express from 'express';
import { createRoom, getSession, updateSession } from '../controllers/telehealth.controller';
import { authenticate } from '../middleware/auth';

const router = express.Router();

router.use(authenticate as any);

router.post('/room', createRoom as any);
router.get('/:appointmentId', getSession as any);
router.patch('/:appointmentId', updateSession as any);

export default router;
