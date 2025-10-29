import { Router } from 'express';
import { validateSearch, search, info, seatmap, airports, airlines, validateDestinations, destinations } from '../controllers/FlightController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.get('/airports', asyncHandler(airports));
router.get('/airlines', asyncHandler(airlines));
router.get('/destinations', validateDestinations, asyncHandler(destinations));
router.get('/search', validateSearch, asyncHandler(search));
router.get('/:id', asyncHandler(info));
router.get('/:id/seatmap', asyncHandler(seatmap));
export default router;