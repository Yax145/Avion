import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendTicketEmail } from '../controllers/EmailController.js';

const router = Router();

// POST /api/emails/send
router.post('/send', asyncHandler(sendTicketEmail));

export default router;
