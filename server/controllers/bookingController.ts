import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth.ts';
import type { BookingStatus } from '../models/Booking.ts';
import {
  createBooking,
  deleteBooking,
  findActiveBookingConflict,
  findBookingById,
  findCarById,
  incrementCarBookingCount,
  listBookingsByCustomer,
  updateBookingStatus,
} from '../services/dataStore.ts';

export async function getMyBookings(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const bookings = await listBookingsByCustomer(req.user.email);
  res.json({ bookings, total: bookings.length });
}

export async function addBooking(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { carId, driverNeeded, specialNote, bookingDate } = req.body ?? {};
  if (typeof carId !== 'string' || !carId.trim()) {
    res.status(400).json({ error: 'Vehicle ID is required.' });
    return;
  }

  const car = await findCarById(carId.trim());
  if (!car) {
    res.status(404).json({ error: 'Selected vehicle was not found.' });
    return;
  }

  if (car.availability !== 'Available') {
    res.status(409).json({ error: 'This vehicle is currently unavailable for booking.' });
    return;
  }

  const driver: 'Yes' | 'No' = driverNeeded === 'Yes' ? 'Yes' : 'No';
  const note = typeof specialNote === 'string' ? specialNote.trim().slice(0, 500) : '';
  const targetDate =
    typeof bookingDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(bookingDate.trim())
      ? bookingDate.trim()
      : new Date().toISOString().slice(0, 10);

  const conflict = await findActiveBookingConflict(car.id, req.user.email, targetDate);
  if (conflict) {
    res.status(409).json({
      error: `You already have an active booking for ${car.carName} on ${targetDate}.`,
    });
    return;
  }

  const booking = await createBooking({
    carId: car.id,
    carName: car.carName,
    carImage: car.imageURL,
    carOwnerEmail: car.ownerEmail,
    customerName: req.user.name,
    customerEmail: req.user.email,
    dailyRentPrice: car.dailyRentPrice,
    driverNeeded: driver,
    specialNote: note,
    bookingDate: targetDate,
    status: 'Pending',
  });

  await incrementCarBookingCount(car.id);

  res.status(201).json({
    message: `Booking submitted for ${car.carName}.`,
    booking,
  });
}

export async function updateBooking(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const existing = await findBookingById(req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }

  const isCustomer = existing.customerEmail.toLowerCase() === req.user.email.toLowerCase();
  const isOwner = existing.carOwnerEmail.toLowerCase() === req.user.email.toLowerCase();

  if (!isCustomer && !isOwner) {
    res.status(403).json({ error: 'You are not authorized to modify this booking.' });
    return;
  }

  const { status } = req.body ?? {};
  const allowedStatuses: BookingStatus[] = ['Pending', 'Confirmed', 'Cancelled', 'Completed'];
  if (!allowedStatuses.includes(status)) {
    res.status(400).json({ error: 'Invalid booking status.' });
    return;
  }

  if (isCustomer && !isOwner && status !== 'Cancelled') {
    res.status(403).json({ error: 'Customers may only cancel their own bookings.' });
    return;
  }

  const updated = await updateBookingStatus(req.params.id, status);
  res.json({ message: `Booking status updated to ${status}.`, booking: updated });
}

export async function removeBooking(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const existing = await findBookingById(req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }

  if (existing.customerEmail.toLowerCase() !== req.user.email.toLowerCase()) {
    res.status(403).json({ error: 'You are not authorized to remove this booking.' });
    return;
  }

  await deleteBooking(req.params.id);
  res.json({ message: 'Booking removed.' });
}
