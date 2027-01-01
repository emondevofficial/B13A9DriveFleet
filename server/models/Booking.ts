import mongoose, { Schema, type Document } from 'mongoose';

export type BookingStatus = 'Pending' | 'Confirmed' | 'Cancelled' | 'Completed';

export interface IBooking extends Document {
  carId: string;
  carName: string;
  carImage: string;
  carOwnerEmail: string;
  customerName: string;
  customerEmail: string;
  dailyRentPrice: number;
  driverNeeded: 'Yes' | 'No';
  specialNote: string;
  bookingDate: string;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    carId: {
      type: String,
      required: true,
      index: true,
    },
    carName: {
      type: String,
      required: true,
      trim: true,
    },
    carImage: {
      type: String,
      default: '',
      trim: true,
    },
    carOwnerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    dailyRentPrice: {
      type: Number,
      required: true,
      min: 1,
    },
    driverNeeded: {
      type: String,
      enum: ['Yes', 'No'],
      default: 'No',
    },
    specialNote: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    bookingDate: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Cancelled', 'Completed'],
      default: 'Pending',
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'bookings',
  },
);

bookingSchema.index({ carId: 1, customerEmail: 1, status: 1 });

export const BookingModel = mongoose.models.Booking || mongoose.model<IBooking>('Booking', bookingSchema);
