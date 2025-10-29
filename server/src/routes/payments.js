import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { pay, validatePayment } from '../controllers/PaymentController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.post('/', requireAuth, validatePayment, asyncHandler(pay));
export default router;