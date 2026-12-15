/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import express from 'express';
import { getProfile, updateProfile, getDashboard } from '../controllers/patients.controller';
import { authenticate } from '../middleware/auth';

const router = express.Router();

router.use(authenticate as any);

router.get('/profile', getProfile as any);
router.patch('/profile', updateProfile as any);
router.get('/dashboard', getDashboard as any);

export default router;
