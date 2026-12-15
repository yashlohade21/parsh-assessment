/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import express from 'express';
import { listRecords, createRecord, getRecordById, updateRecord, getRecordVersions } from '../controllers/medical-records.controller';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/roleGuard';

const router = express.Router();

router.use(authenticate as any);

router.get('/', listRecords as any);
router.post('/', requireRole('doctor', 'admin') as any, createRecord as any);
router.get('/:id', getRecordById as any);
router.patch('/:id', requireRole('doctor', 'admin') as any, updateRecord as any);
router.get('/:id/versions', getRecordVersions as any);

export default router;
