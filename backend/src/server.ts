/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { errorHandler } from './middleware/errorHandler';

// Route imports
import authRoutes from './routes/auth.routes';
import departmentRoutes from './routes/departments.routes';
import doctorRoutes from './routes/doctors.routes';
import appointmentRoutes from './routes/appointments.routes';
import patientRoutes from './routes/patients.routes';
import medicalRecordRoutes from './routes/medical-records.routes';
import prescriptionRoutes from './routes/prescriptions.routes';
import bundleRoutes from './routes/bundles.routes';
import telehealthRoutes from './routes/telehealth.routes';
import adminRoutes from './routes/admin.routes';
import notificationRoutes from './routes/notifications.routes';
import paymentRoutes from './routes/payments.routes';
import familyRoutes from './routes/family.routes';

const app = express();
const PORT = parseInt(process.env.PORT || '4000', 10);

// Global middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true,
}));
app.use(helmet());

// Stripe webhook needs raw body — must be before express.json()
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/medical-records', medicalRecordRoutes);
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/bundles', bundleRoutes);
app.use('/api/telehealth', telehealthRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/family-members', familyRoutes);

// Global error handler (must be last)
app.use(errorHandler as any);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});

export default app;
