import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getProfile, validateProfileUpdate, updateProfileController } from '../controllers/ProfileController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.get('/', requireAuth, asyncHandler(getProfile));
router.put('/', requireAuth, validateProfileUpdate, asyncHandler(updateProfileController));
export default router;
