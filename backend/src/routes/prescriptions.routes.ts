import express from 'express';
import { listPrescriptions, createPrescription, releasePrescription } from '../controllers/prescriptions.controller';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/roleGuard';

const router = express.Router();

router.use(authenticate as any);

router.get('/', listPrescriptions as any);
router.post('/', requireRole('doctor', 'admin') as any, createPrescription as any);
router.patch('/:id/release', requireRole('doctor', 'admin') as any, releasePrescription as any);

export default router;
