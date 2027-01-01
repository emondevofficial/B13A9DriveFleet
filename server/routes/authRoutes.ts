import { Router } from 'express';
import {
  getAuthConfig,
  getGoogleAuthUrl,
  getMe,
  googleLogin,
  login,
  logout,
  register,
} from '../controllers/authController.ts';
import { requireAuth } from '../middleware/auth.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';

export const authRouter = Router();

authRouter.get('/config', asyncHandler(getAuthConfig));
authRouter.get('/url', asyncHandler(getGoogleAuthUrl));
authRouter.post('/register', asyncHandler(register));
authRouter.post('/login', asyncHandler(login));
authRouter.post('/google', asyncHandler(googleLogin));
authRouter.post('/logout', asyncHandler(logout));
authRouter.get('/me', asyncHandler(requireAuth), asyncHandler(getMe));
