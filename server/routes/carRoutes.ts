import { Router } from 'express';
import {
  addCar,
  editCar,
  getCarById,
  getCars,
  getMyCars,
  removeCar,
} from '../controllers/carController.ts';
import { requireAuth } from '../middleware/auth.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';

export const carRouter = Router();

carRouter.get('/', asyncHandler(getCars));
carRouter.get('/my-cars', asyncHandler(requireAuth), asyncHandler(getMyCars));
carRouter.get('/:id', asyncHandler(getCarById));
carRouter.post('/', asyncHandler(requireAuth), asyncHandler(addCar));
carRouter.patch('/:id', asyncHandler(requireAuth), asyncHandler(editCar));
carRouter.delete('/:id', asyncHandler(requireAuth), asyncHandler(removeCar));
