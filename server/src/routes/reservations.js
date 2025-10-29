import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateCreateReservation, create, read, readByCode, validateExtras, addExtrasController, validateCancel, cancelReservationController, listMine } from '../controllers/ReservationController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.post('/', requireAuth, validateCreateReservation, asyncHandler(create));
router.get('/', requireAuth, asyncHandler(listMine));
// Place code route BEFORE :id to avoid shadowing
router.get('/code/:code', requireAuth, asyncHandler(readByCode));
router.get('/:id', requireAuth, asyncHandler(read));
router.post('/:id/extras', requireAuth, validateExtras, asyncHandler(addExtrasController));
router.post('/:id/cancel', requireAuth, validateCancel, asyncHandler(cancelReservationController));
export default router;