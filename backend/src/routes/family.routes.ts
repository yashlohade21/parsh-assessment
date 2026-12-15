/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import express from 'express';
import {
  listFamilyMembers,
  addFamilyMember,
  updateFamilyMember,
  deleteFamilyMember,
} from '../controllers/family.controller';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/roleGuard';

const router = express.Router();

// All family member routes require authentication and patient role
router.use(authenticate as any);
router.use(requireRole('patient') as any);

router.get('/', listFamilyMembers as any);
router.post('/', addFamilyMember as any);
router.patch('/:id', updateFamilyMember as any);
router.delete('/:id', deleteFamilyMember as any);

export default router;
