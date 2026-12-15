/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import express from 'express';
import { listBundles, purchaseBundle, getMyBundles } from '../controllers/bundles.controller';
import { authenticate } from '../middleware/auth';

const router = express.Router();

router.get('/', listBundles as any);
router.post('/purchase', authenticate as any, purchaseBundle as any);
router.get('/my-bundles', authenticate as any, getMyBundles as any);

export default router;
