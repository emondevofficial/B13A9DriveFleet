export const CAR_TYPES = ['SUV', 'Sedan', 'Hatchback', 'Luxury', 'Electric', 'Sports'] as const;
export type CarType = (typeof CAR_TYPES)[number];

export type AvailabilityStatus = 'Available' | 'Unavailable';
export type BookingStatus = 'Pending' | 'Confirmed' | 'Cancelled' | 'Completed';

export interface User {
  id: string;
  name: string;
  email: string;
  photoURL: string;
  authProvider: 'password' | 'google';
  createdAt: string;
}

export interface Car {
  id: string;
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
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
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
  createdAt: string;
  updatedAt: string;
}

export interface AuthConfig {
  googleEnabled: boolean;
  googleOAuthFlowEnabled: boolean;
  googleClientId: string;
  redirectUri: string;
  storageMode: 'mongodb' | 'local';
}

export interface CarFormInput {
  carName: string;
  dailyRentPrice: number;
  carType: CarType;
  imageURL: string;
  seatCapacity: number;
  location: string;
  description: string;
  availability: AvailabilityStatus;
}
