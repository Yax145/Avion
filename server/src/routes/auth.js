import { Router } from 'express';
import { register, login, logout, me, validateLogin, validateRegister } from '../controllers/AuthController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.post('/register', validateRegister, asyncHandler(register));
router.post('/login', validateLogin, asyncHandler(login));
router.post('/logout', asyncHandler(logout));
router.get('/me', asyncHandler(me));
export default router;