import { Router } from 'express';
import { getCurrentUser, updateCurrentUser } from '../controllers/userController.ts';
import { requireAuth } from '../middleware/auth.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';

export const userRouter = Router();

userRouter.get('/me', asyncHandler(requireAuth), asyncHandler(getCurrentUser));
userRouter.patch('/me', asyncHandler(requireAuth), asyncHandler(updateCurrentUser));
