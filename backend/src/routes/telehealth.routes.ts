import express from 'express';
import { createRoom, getSession } from '../controllers/telehealth.controller';
import { authenticate } from '../middleware/auth';

const router = express.Router();

router.use(authenticate as any);

router.post('/room', createRoom as any);
router.get('/:appointmentId', getSession as any);

export default router;
