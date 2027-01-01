import { Router } from 'express';
import {
  addBooking,
  getMyBookings,
  removeBooking,
  updateBooking,
} from '../controllers/bookingController.ts';
import { requireAuth } from '../middleware/auth.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';

export const bookingRouter = Router();

bookingRouter.get('/my-bookings', asyncHandler(requireAuth), asyncHandler(getMyBookings));
bookingRouter.post('/', asyncHandler(requireAuth), asyncHandler(addBooking));
bookingRouter.patch('/:id', asyncHandler(requireAuth), asyncHandler(updateBooking));
bookingRouter.delete('/:id', asyncHandler(requireAuth), asyncHandler(removeBooking));
