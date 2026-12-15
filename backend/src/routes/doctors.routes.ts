/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import express from 'express';
import { listDoctors, getDoctorById, getAvailableSlots } from '../controllers/doctors.controller';

const router = express.Router();

router.get('/', listDoctors as any);
router.get('/:id', getDoctorById as any);
router.get('/:id/slots', getAvailableSlots as any);

export default router;
