/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import express from 'express';
import {
  createPaymentIntent,
  confirmPayment,
  handleWebhook,
} from '../controllers/payments.controller';
import { authenticate } from '../middleware/auth';

const router = express.Router();

// Authenticated routes
router.post('/create-intent', authenticate as any, createPaymentIntent as any);
router.post('/confirm', authenticate as any, confirmPayment as any);

// Webhook route — no auth, raw body is handled at the server level
router.post('/webhook', handleWebhook as any);

export default router;
