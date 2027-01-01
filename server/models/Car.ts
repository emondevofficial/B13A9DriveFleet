import mongoose, { Schema, type Document } from 'mongoose';

export const CAR_TYPES = ['SUV', 'Sedan', 'Hatchback', 'Luxury', 'Electric', 'Sports'] as const;
export type CarType = (typeof CAR_TYPES)[number];

export type AvailabilityStatus = 'Available' | 'Unavailable';

export interface ICar extends Document {
  carName: string;
  dailyRentPrice: number;
  carType: CarType;
  imageURL: string;
  seatCapacity: number;
  location: string;
  description: string;
  availability: AvailabilityStatus;
  ownerEmail: string;
  ownerName: string;
  booking_count: number;
  createdAt: Date;
  updatedAt: Date;
}

const carSchema = new Schema<ICar>(
  {
    carName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
      index: true,
    },
    dailyRentPrice: {
      type: Number,
      required: true,
      min: 1,
      max: 50000,
    },
    carType: {
      type: String,
      enum: CAR_TYPES,
      required: true,
      index: true,
    },
    imageURL: {
      type: String,
      required: true,
      trim: true,
    },
    seatCapacity: {
      type: Number,
      required: true,
      min: 1,
      max: 15,
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    availability: {
      type: String,
      enum: ['Available', 'Unavailable'],
      default: 'Available',
      index: true,
    },
    ownerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    ownerName: {
      type: String,
      required: true,
      trim: true,
    },
    booking_count: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'cars',
  },
);

carSchema.index({ carName: 'text', location: 'text' });

export const CarModel = mongoose.models.Car || mongoose.model<ICar>('Car', carSchema);
