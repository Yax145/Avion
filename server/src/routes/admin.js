import { Router } from 'express';
import { stats } from '../controllers/AdminController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAdmin } from '../middleware/admin.js';

const router = Router();

router.get('/stats', requireAdmin, asyncHandler(stats));

export default router;
