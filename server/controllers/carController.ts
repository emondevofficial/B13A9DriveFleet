import type { Request, Response } from 'express';
import { CAR_TYPES, type AvailabilityStatus, type CarType } from '../models/Car.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import {
  createCar,
  deleteCarAndHandleBookings,
  findCarById,
  listCars,
  updateCar,
} from '../services/dataStore.ts';
import { sanitizeImageUrl } from '../utils/security.ts';

function isCarType(val: unknown): val is CarType {
  return typeof val === 'string' && (CAR_TYPES as readonly string[]).includes(val);
}

function isAvailability(val: unknown): val is AvailabilityStatus {
  return val === 'Available' || val === 'Unavailable';
}

export async function getCars(req: Request, res: Response): Promise<void> {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const type = typeof req.query.type === 'string' ? req.query.type : undefined;
  const availability = typeof req.query.availability === 'string' ? req.query.availability : undefined;
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
  const limitRaw = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
  const limit = Number.isFinite(limitRaw) ? limitRaw : undefined;

  const cars = await listCars({ search, type, availability, sort, limit });
  res.json({ cars, total: cars.length });
}

export async function getMyCars(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const cars = await listCars({ ownerEmail: req.user.email, sort: 'newest' });
  res.json({ cars, total: cars.length });
}

export async function getCarById(req: Request, res: Response): Promise<void> {
  const car = await findCarById(req.params.id);
  if (!car) {
    res.status(404).json({ error: 'Vehicle listing not found.' });
    return;
  }
  res.json({ car });
}

export async function addCar(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const {
    carName,
    dailyRentPrice,
    carType,
    imageURL,
    seatCapacity,
    location,
    description,
    availability,
  } = req.body ?? {};

  if (typeof carName !== 'string' || carName.trim().length < 2 || carName.trim().length > 100) {
    res.status(400).json({ error: 'Car name must be between 2 and 100 characters.', field: 'carName' });
    return;
  }
  const price = Number(dailyRentPrice);
  if (!Number.isFinite(price) || price < 1 || price > 50000) {
    res.status(400).json({ error: 'Daily rental price must be between $1 and $50,000.', field: 'dailyRentPrice' });
    return;
  }
  if (!isCarType(carType)) {
    res.status(400).json({ error: 'Please select a valid car type.', field: 'carType' });
    return;
  }
  const cleanImage = sanitizeImageUrl(imageURL);
  if (!cleanImage) {
    res.status(400).json({ error: 'Please provide a valid http(s) image URL.', field: 'imageURL' });
    return;
  }
  const seats = Number(seatCapacity);
  if (!Number.isInteger(seats) || seats < 1 || seats > 15) {
    res.status(400).json({ error: 'Seat capacity must be a whole number between 1 and 15.', field: 'seatCapacity' });
    return;
  }
  if (typeof location !== 'string' || location.trim().length < 2 || location.trim().length > 120) {
    res.status(400).json({ error: 'Pickup location is required.', field: 'location' });
    return;
  }
  if (typeof description !== 'string' || description.trim().length < 10 || description.trim().length > 2000) {
    res.status(400).json({ error: 'Description must be between 10 and 2,000 characters.', field: 'description' });
    return;
  }
  const status: AvailabilityStatus = isAvailability(availability) ? availability : 'Available';

  const car = await createCar({
    carName: carName.trim(),
    dailyRentPrice: Math.round(price * 100) / 100,
    carType,
    imageURL: cleanImage,
    seatCapacity: seats,
    location: location.trim(),
    description: description.trim(),
    availability: status,
    ownerEmail: req.user.email,
    ownerName: req.user.name,
  });

  res.status(201).json({ message: 'Vehicle listed successfully.', car });
}

export async function editCar(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const existing = await findCarById(req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Vehicle listing not found.' });
    return;
  }

  if (existing.ownerEmail.toLowerCase() !== req.user.email.toLowerCase()) {
    res.status(403).json({ error: 'You are not authorized to update this vehicle.' });
    return;
  }

  const {
    carName,
    dailyRentPrice,
    carType,
    imageURL,
    seatCapacity,
    location,
    description,
    availability,
  } = req.body ?? {};

  const updates: Parameters<typeof updateCar>[1] = {};

  if (carName !== undefined) {
    if (typeof carName !== 'string' || carName.trim().length < 2 || carName.trim().length > 100) {
      res.status(400).json({ error: 'Car name must be between 2 and 100 characters.' });
      return;
    }
    updates.carName = carName.trim();
  }
  if (dailyRentPrice !== undefined) {
    const price = Number(dailyRentPrice);
    if (!Number.isFinite(price) || price < 1 || price > 50000) {
      res.status(400).json({ error: 'Daily rental price must be between $1 and $50,000.' });
      return;
    }
    updates.dailyRentPrice = Math.round(price * 100) / 100;
  }
  if (carType !== undefined) {
    if (!isCarType(carType)) {
      res.status(400).json({ error: 'Invalid car type.' });
      return;
    }
    updates.carType = carType;
  }
  if (imageURL !== undefined) {
    const clean = sanitizeImageUrl(imageURL);
    if (!clean) {
      res.status(400).json({ error: 'Invalid image URL.' });
      return;
    }
    updates.imageURL = clean;
  }
  if (seatCapacity !== undefined) {
    const seats = Number(seatCapacity);
    if (!Number.isInteger(seats) || seats < 1 || seats > 15) {
      res.status(400).json({ error: 'Seat capacity must be between 1 and 15.' });
      return;
    }
    updates.seatCapacity = seats;
  }
  if (location !== undefined) {
    if (typeof location !== 'string' || location.trim().length < 2 || location.trim().length > 120) {
      res.status(400).json({ error: 'Pickup location is required.' });
      return;
    }
    updates.location = location.trim();
  }
  if (description !== undefined) {
    if (typeof description !== 'string' || description.trim().length < 10 || description.trim().length > 2000) {
      res.status(400).json({ error: 'Description must be between 10 and 2,000 characters.' });
      return;
    }
    updates.description = description.trim();
  }
  if (availability !== undefined) {
    if (!isAvailability(availability)) {
      res.status(400).json({ error: 'Invalid availability status.' });
      return;
    }
    updates.availability = availability;
  }

  const updated = await updateCar(req.params.id, updates);
  res.json({ message: 'Vehicle updated successfully.', car: updated });
}

export async function removeCar(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const existing = await findCarById(req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Vehicle listing not found.' });
    return;
  }

  if (existing.ownerEmail.toLowerCase() !== req.user.email.toLowerCase()) {
    res.status(403).json({ error: 'You are not authorized to delete this vehicle.' });
    return;
  }

  await deleteCarAndHandleBookings(req.params.id);
  res.json({ message: 'Vehicle deleted and active bookings cancelled.' });
}
