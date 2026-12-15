/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import express from 'express';
import {
  bookAppointment,
  listAppointments,
  getAppointmentById,
  updateAppointment,
  updateAppointmentStatus,
} from '../controllers/appointments.controller';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/roleGuard';

const router = express.Router();

// All appointment routes require authentication
router.use(authenticate as any);

router.post('/', bookAppointment as any);
router.get('/', listAppointments as any);
router.get('/:id', getAppointmentById as any);
router.patch('/:id', updateAppointment as any);
router.patch('/:id/status', requireRole('doctor', 'admin') as any, updateAppointmentStatus as any);

export default router;
