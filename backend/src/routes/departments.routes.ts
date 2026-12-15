import express from 'express';
import { listDepartments, getDepartmentBySlug } from '../controllers/departments.controller';

const router = express.Router();

router.get('/', listDepartments as any);
router.get('/:slug', getDepartmentBySlug as any);

export default router;
