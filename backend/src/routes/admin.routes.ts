/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import express from 'express';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/roleGuard';
import {
  getStats,
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  adminListDoctors,
  adminCreateDoctor,
  adminUpdateDoctor,
  adminDeleteDoctor,
  adminListDepartments,
  adminCreateDepartment,
  adminUpdateDepartment,
  adminDeleteDepartment,
  adminListBundles,
  adminCreateBundle,
  adminUpdateBundle,
  adminDeleteBundle,
  adminListAppointments,
  getReports,
} from '../controllers/admin.controller';

const router = express.Router();

// All admin routes require authentication + admin role
router.use(authenticate as any, requireRole('admin') as any);

// Dashboard stats
router.get('/stats', getStats as any);

// Users
router.get('/users', listUsers as any);
router.post('/users', createUser as any);
router.patch('/users/:id', updateUser as any);
router.delete('/users/:id', deleteUser as any);

// Doctors
router.get('/doctors', adminListDoctors as any);
router.post('/doctors', adminCreateDoctor as any);
router.patch('/doctors/:id', adminUpdateDoctor as any);
router.delete('/doctors/:id', adminDeleteDoctor as any);

// Departments
router.get('/departments', adminListDepartments as any);
router.post('/departments', adminCreateDepartment as any);
router.patch('/departments/:id', adminUpdateDepartment as any);
router.delete('/departments/:id', adminDeleteDepartment as any);

// Bundles
router.get('/bundles', adminListBundles as any);
router.post('/bundles', adminCreateBundle as any);
router.patch('/bundles/:id', adminUpdateBundle as any);
router.delete('/bundles/:id', adminDeleteBundle as any);

// Appointments
router.get('/appointments', adminListAppointments as any);

// Reports
router.get('/reports', getReports as any);

export default router;
