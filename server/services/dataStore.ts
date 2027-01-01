import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { isUsingMongo } from '../config/db.ts';
import { UserModel } from '../models/User.ts';
import { CarModel, type AvailabilityStatus, type CarType } from '../models/Car.ts';
import { BookingModel, type BookingStatus } from '../models/Booking.ts';
import { escapeRegex } from '../utils/security.ts';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  photoURL: string;
  authProvider: 'password' | 'google';
  createdAt: string;
}

interface StoredUser extends SafeUser {
  passwordHash?: string;
}

export interface CarRecord {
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

export interface BookingRecord {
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

interface LocalDbSchema {
  users: StoredUser[];
  cars: CarRecord[];
  bookings: BookingRecord[];
}

const IS_SERVERLESS = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
const BASE_DATA_DIR = IS_SERVERLESS
  ? path.resolve('/tmp', 'drivefleet-data')
  : path.resolve(process.cwd(), 'data');
const LOCAL_DB_PATH = path.resolve(BASE_DATA_DIR, 'drivefleet-store.json');

const SEED_CARS: Omit<CarRecord, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    carName: 'Lucid Air Touring',
    dailyRentPrice: 210,
    carType: 'Electric',
    imageURL: '/src/assets/images/car_electric_sedan_1798730350256.jpg',
    seatCapacity: 5,
    location: 'San Francisco, CA',
    description:
      'Dual-motor all-wheel drive electric grand tourer with 425 miles of EPA-estimated range, glass canopy roof, and ultra-quiet acoustic cabin crafted for coastal highways and executive travel.',
    availability: 'Available',
    ownerEmail: 'fleet@drivefleet.io',
    ownerName: 'DriveFleet Flagship',
    booking_count: 14,
  },
  {
    carName: 'BMW X5 M60i',
    dailyRentPrice: 185,
    carType: 'SUV',
    imageURL: '/src/assets/images/car_luxury_suv_1798730349803.jpg',
    seatCapacity: 5,
    location: 'Los Angeles, CA',
    description:
      'Twin-turbo V8 performance SUV finished in matte graphite. Features adaptive air suspension, panoramic sky lounge roof, Merino leather seating, and generous luggage volume for weekend escapes.',
    availability: 'Available',
    ownerEmail: 'fleet@drivefleet.io',
    ownerName: 'DriveFleet Flagship',
    booking_count: 19,
  },
  {
    carName: 'Mercedes-Benz S 580',
    dailyRentPrice: 295,
    carType: 'Luxury',
    imageURL: '/src/assets/images/car_executive_sedan_1798730349354.jpg',
    seatCapacity: 5,
    location: 'New York, NY',
    description:
      'Midnight navy flagship sedan with active ambient cabin refinement, rear executive seating package, Burmester 4D surround audio, and effortless air-ride isolation across city boulevards.',
    availability: 'Available',
    ownerEmail: 'fleet@drivefleet.io',
    ownerName: 'DriveFleet Flagship',
    booking_count: 23,
  },
  {
    carName: 'Porsche 911 Carrera',
    dailyRentPrice: 340,
    carType: 'Sports',
    imageURL: '/src/assets/images/car_sports_coupe_1798730350003.jpg',
    seatCapacity: 2,
    location: 'Miami, FL',
    description:
      'Rear-engine flat-six icon dressed in titanium gunmetal. Delivers razor-sharp steering balance, Sport Chrono package dynamics, and unmistakable grand touring comfort along coastal roads.',
    availability: 'Available',
    ownerEmail: 'fleet@drivefleet.io',
    ownerName: 'DriveFleet Flagship',
    booking_count: 11,
  },
  {
    carName: 'Aston Martin Vantage',
    dailyRentPrice: 420,
    carType: 'Luxury',
    imageURL: '/src/assets/images/hero_drivefleet_1798730349396.jpg',
    seatCapacity: 2,
    location: 'Beverly Hills, CA',
    description:
      'Hand-assembled obsidian grand tourer combining sculptural British bodywork with a thunderous twin-turbo V8, carbon-ceramic brakes, and bespoke dark bridge-of-weir leather interior.',
    availability: 'Available',
    ownerEmail: 'fleet@drivefleet.io',
    ownerName: 'DriveFleet Flagship',
    booking_count: 9,
  },
  {
    carName: 'Toyota GR Corolla',
    dailyRentPrice: 98,
    carType: 'Hatchback',
    imageURL: '/src/assets/images/car_performance_hatch_1798730350158.jpg',
    seatCapacity: 5,
    location: 'Seattle, WA',
    description:
      'Rally-bred compact hatchback with adjustable GR-Four all-wheel drive, turbocharged three-cylinder punch, crisp six-speed manual feel, and practical everyday hatchback versatility.',
    availability: 'Available',
    ownerEmail: 'fleet@drivefleet.io',
    ownerName: 'DriveFleet Flagship',
    booking_count: 16,
  },
];

function ensureLocalDb(): LocalDbSchema {
  if (!fs.existsSync(BASE_DATA_DIR)) {
    fs.mkdirSync(BASE_DATA_DIR, { recursive: true });
  }
  const safePath = path.resolve(LOCAL_DB_PATH);
  if (!safePath.startsWith(BASE_DATA_DIR + path.sep)) {
    throw new Error('Invalid local store path');
  }
  if (!fs.existsSync(safePath)) {
    const now = new Date().toISOString();
    const initial: LocalDbSchema = {
      users: [],
      cars: SEED_CARS.map((car, index) => ({
        ...car,
        id: `seed-${index + 1}`,
        createdAt: new Date(Date.now() - (SEED_CARS.length - index) * 86400000).toISOString(),
        updatedAt: now,
      })),
      bookings: [],
    };
    fs.writeFileSync(safePath, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(safePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      cars: Array.isArray(parsed.cars) ? parsed.cars : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
    };
  } catch {
    return { users: [], cars: [], bookings: [] };
  }
}

function saveLocalDb(data: LocalDbSchema): void {
  const safePath = path.resolve(LOCAL_DB_PATH);
  if (!safePath.startsWith(BASE_DATA_DIR + path.sep)) {
    throw new Error('Invalid local store path');
  }
  fs.writeFileSync(safePath, JSON.stringify(data, null, 2), 'utf-8');
}

function toSafeUser(doc: {
  _id?: unknown;
  id?: string;
  name: string;
  email: string;
  photoURL?: string;
  authProvider?: 'password' | 'google';
  createdAt?: Date | string;
}): SafeUser {
  return {
    id: doc.id ?? String(doc._id),
    name: doc.name,
    email: doc.email,
    photoURL: doc.photoURL || '',
    authProvider: doc.authProvider || 'password',
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt || new Date().toISOString(),
  };
}

function toCarRecord(doc: {
  _id?: unknown;
  id?: string;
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
  createdAt?: Date | string;
  updatedAt?: Date | string;
}): CarRecord {
  return {
    id: doc.id ?? String(doc._id),
    carName: doc.carName,
    dailyRentPrice: doc.dailyRentPrice,
    carType: doc.carType,
    imageURL: doc.imageURL,
    seatCapacity: doc.seatCapacity,
    location: doc.location,
    description: doc.description,
    availability: doc.availability,
    ownerEmail: doc.ownerEmail,
    ownerName: doc.ownerName,
    booking_count: doc.booking_count,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt || new Date().toISOString(),
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : doc.updatedAt || new Date().toISOString(),
  };
}

function toBookingRecord(doc: {
  _id?: unknown;
  id?: string;
  carId: string;
  carName: string;
  carImage?: string;
  carOwnerEmail: string;
  customerName: string;
  customerEmail: string;
  dailyRentPrice: number;
  driverNeeded: 'Yes' | 'No';
  specialNote?: string;
  bookingDate: string;
  status: BookingStatus;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}): BookingRecord {
  return {
    id: doc.id ?? String(doc._id),
    carId: doc.carId,
    carName: doc.carName,
    carImage: doc.carImage || '',
    carOwnerEmail: doc.carOwnerEmail,
    customerName: doc.customerName,
    customerEmail: doc.customerEmail,
    dailyRentPrice: doc.dailyRentPrice,
    driverNeeded: doc.driverNeeded,
    specialNote: doc.specialNote || '',
    bookingDate: doc.bookingDate,
    status: doc.status,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt || new Date().toISOString(),
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : doc.updatedAt || new Date().toISOString(),
  };
}

export async function seedInitialCarsIfEmpty(): Promise<void> {
  if (isUsingMongo()) {
    const count = await CarModel.countDocuments();
    if (count === 0) {
      await CarModel.insertMany(SEED_CARS);
    }
    return;
  }
  ensureLocalDb();
}

// Users
export async function findUserByEmailWithPassword(email: string): Promise<(SafeUser & { passwordHash?: string }) | null> {
  const normalized = email.toLowerCase().trim();
  if (isUsingMongo()) {
    const doc = await UserModel.findOne({ email: normalized }).select('+passwordHash').lean();
    if (!doc) return null;
    return { ...toSafeUser(doc as never), passwordHash: (doc as { passwordHash?: string }).passwordHash };
  }
  const db = ensureLocalDb();
  const user = db.users.find((u) => u.email.toLowerCase() === normalized);
  return user ? { ...user } : null;
}

export async function findUserById(id: string): Promise<SafeUser | null> {
  if (isUsingMongo()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await UserModel.findById(id).lean();
    return doc ? toSafeUser(doc as never) : null;
  }
  const db = ensureLocalDb();
  const user = db.users.find((u) => u.id === id);
  return user ? toSafeUser(user) : null;
}

export async function findUserByEmail(email: string): Promise<SafeUser | null> {
  const normalized = email.toLowerCase().trim();
  if (isUsingMongo()) {
    const doc = await UserModel.findOne({ email: normalized }).lean();
    return doc ? toSafeUser(doc as never) : null;
  }
  const db = ensureLocalDb();
  const user = db.users.find((u) => u.email.toLowerCase() === normalized);
  return user ? toSafeUser(user) : null;
}

export async function createUser(input: {
  name: string;
  email: string;
  photoURL: string;
  passwordHash?: string;
  authProvider: 'password' | 'google';
}): Promise<SafeUser> {
  const normalizedEmail = input.email.toLowerCase().trim();
  if (isUsingMongo()) {
    const created = await UserModel.create({
      name: input.name.trim(),
      email: normalizedEmail,
      photoURL: input.photoURL,
      passwordHash: input.passwordHash,
      authProvider: input.authProvider,
    });
    return toSafeUser(created.toObject());
  }
  const db = ensureLocalDb();
  const user: StoredUser = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email: normalizedEmail,
    photoURL: input.photoURL,
    passwordHash: input.passwordHash,
    authProvider: input.authProvider,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  saveLocalDb(db);
  return toSafeUser(user);
}

export async function updateUserProfile(
  id: string,
  updates: { name?: string; photoURL?: string },
): Promise<SafeUser | null> {
  if (isUsingMongo()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await UserModel.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true },
    ).lean();
    return doc ? toSafeUser(doc as never) : null;
  }
  const db = ensureLocalDb();
  const idx = db.users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  if (updates.name !== undefined) db.users[idx].name = updates.name;
  if (updates.photoURL !== undefined) db.users[idx].photoURL = updates.photoURL;
  saveLocalDb(db);
  return toSafeUser(db.users[idx]);
}

// Cars
export interface CarQueryOptions {
  search?: string;
  type?: string;
  availability?: string;
  sort?: string;
  ownerEmail?: string;
  limit?: number;
}

export async function listCars(opts: CarQueryOptions): Promise<CarRecord[]> {
  const safeSearch = opts.search ? opts.search.trim().slice(0, 80) : '';
  const typeFilter = opts.type && opts.type !== 'All' ? opts.type : undefined;
  const availFilter = opts.availability && opts.availability !== 'All' ? opts.availability : undefined;
  const maxLimit = opts.limit && opts.limit > 0 && opts.limit <= 100 ? opts.limit : undefined;

  if (isUsingMongo()) {
    const query: Record<string, unknown> = {};
    if (safeSearch) {
      const rx = new RegExp(escapeRegex(safeSearch), 'i');
      query.$or = [{ carName: { $regex: rx } }, { location: { $regex: rx } }, { carType: { $regex: rx } }];
    }
    if (typeFilter) query.carType = typeFilter;
    if (availFilter) query.availability = availFilter;
    if (opts.ownerEmail) query.ownerEmail = opts.ownerEmail.toLowerCase();

    let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
    if (opts.sort === 'price_asc') sortObj = { dailyRentPrice: 1 };
    else if (opts.sort === 'price_desc') sortObj = { dailyRentPrice: -1 };
    else if (opts.sort === 'popular') sortObj = { booking_count: -1 };

    let cursor = CarModel.find(query).sort(sortObj);
    if (maxLimit) cursor = cursor.limit(maxLimit);
    const docs = await cursor.lean();
    return docs.map((d) => toCarRecord(d as never));
  }

  const db = ensureLocalDb();
  let result = [...db.cars];

  if (safeSearch) {
    const rx = new RegExp(escapeRegex(safeSearch), 'i');
    result = result.filter((c) => rx.test(c.carName) || rx.test(c.location) || rx.test(c.carType));
  }
  if (typeFilter) {
    result = result.filter((c) => c.carType === typeFilter);
  }
  if (availFilter) {
    result = result.filter((c) => c.availability === availFilter);
  }
  if (opts.ownerEmail) {
    const target = opts.ownerEmail.toLowerCase();
    result = result.filter((c) => c.ownerEmail.toLowerCase() === target);
  }

  if (opts.sort === 'price_asc') {
    result.sort((a, b) => a.dailyRentPrice - b.dailyRentPrice);
  } else if (opts.sort === 'price_desc') {
    result.sort((a, b) => b.dailyRentPrice - a.dailyRentPrice);
  } else if (opts.sort === 'popular') {
    result.sort((a, b) => b.booking_count - a.booking_count);
  } else {
    result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  return maxLimit ? result.slice(0, maxLimit) : result;
}

export async function findCarById(id: string): Promise<CarRecord | null> {
  if (isUsingMongo()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await CarModel.findById(id).lean();
    return doc ? toCarRecord(doc as never) : null;
  }
  const db = ensureLocalDb();
  const car = db.cars.find((c) => c.id === id);
  return car ? { ...car } : null;
}

export async function createCar(input: Omit<CarRecord, 'id' | 'booking_count' | 'createdAt' | 'updatedAt'>): Promise<CarRecord> {
  if (isUsingMongo()) {
    const created = await CarModel.create({
      ...input,
      ownerEmail: input.ownerEmail.toLowerCase(),
      booking_count: 0,
    });
    return toCarRecord(created.toObject());
  }
  const db = ensureLocalDb();
  const now = new Date().toISOString();
  const car: CarRecord = {
    ...input,
    ownerEmail: input.ownerEmail.toLowerCase(),
    id: crypto.randomUUID(),
    booking_count: 0,
    createdAt: now,
    updatedAt: now,
  };
  db.cars.unshift(car);
  saveLocalDb(db);
  return { ...car };
}

export async function updateCar(
  id: string,
  updates: Partial<
    Pick<CarRecord, 'carName' | 'dailyRentPrice' | 'carType' | 'imageURL' | 'seatCapacity' | 'location' | 'description' | 'availability'>
  >,
): Promise<CarRecord | null> {
  if (isUsingMongo()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await CarModel.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true },
    ).lean();
    return doc ? toCarRecord(doc as never) : null;
  }
  const db = ensureLocalDb();
  const idx = db.cars.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  db.cars[idx] = {
    ...db.cars[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  saveLocalDb(db);
  return { ...db.cars[idx] };
}

export async function deleteCarAndHandleBookings(id: string): Promise<boolean> {
  if (isUsingMongo()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const deleted = await CarModel.findByIdAndDelete(id);
    if (!deleted) return false;
    await BookingModel.updateMany(
      { carId: id, status: { $in: ['Pending', 'Confirmed'] } },
      { $set: { status: 'Cancelled' } },
    );
    return true;
  }
  const db = ensureLocalDb();
  const idx = db.cars.findIndex((c) => c.id === id);
  if (idx === -1) return false;
  db.cars.splice(idx, 1);
  const now = new Date().toISOString();
  db.bookings = db.bookings.map((b) =>
    b.carId === id && (b.status === 'Pending' || b.status === 'Confirmed')
      ? { ...b, status: 'Cancelled', updatedAt: now }
      : b,
  );
  saveLocalDb(db);
  return true;
}

export async function incrementCarBookingCount(id: string): Promise<void> {
  if (isUsingMongo()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return;
    await CarModel.findByIdAndUpdate(id, { $inc: { booking_count: 1 } });
    return;
  }
  const db = ensureLocalDb();
  const idx = db.cars.findIndex((c) => c.id === id);
  if (idx !== -1) {
    db.cars[idx].booking_count += 1;
    db.cars[idx].updatedAt = new Date().toISOString();
    saveLocalDb(db);
  }
}

// Bookings
export async function listBookingsByCustomer(customerEmail: string): Promise<BookingRecord[]> {
  const normalized = customerEmail.toLowerCase();
  if (isUsingMongo()) {
    const docs = await BookingModel.find({ customerEmail: normalized }).sort({ createdAt: -1 }).lean();
    return docs.map((d) => toBookingRecord(d as never));
  }
  const db = ensureLocalDb();
  return db.bookings
    .filter((b) => b.customerEmail.toLowerCase() === normalized)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function findActiveBookingConflict(
  carId: string,
  customerEmail: string,
  bookingDate: string,
): Promise<BookingRecord | null> {
  const normalized = customerEmail.toLowerCase();
  if (isUsingMongo()) {
    const doc = await BookingModel.findOne({
      carId,
      customerEmail: normalized,
      bookingDate,
      status: { $in: ['Pending', 'Confirmed'] },
    }).lean();
    return doc ? toBookingRecord(doc as never) : null;
  }
  const db = ensureLocalDb();
  const match = db.bookings.find(
    (b) =>
      b.carId === carId &&
      b.customerEmail.toLowerCase() === normalized &&
      b.bookingDate === bookingDate &&
      (b.status === 'Pending' || b.status === 'Confirmed'),
  );
  return match ? { ...match } : null;
}

export async function createBooking(input: Omit<BookingRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<BookingRecord> {
  if (isUsingMongo()) {
    const created = await BookingModel.create({
      ...input,
      carOwnerEmail: input.carOwnerEmail.toLowerCase(),
      customerEmail: input.customerEmail.toLowerCase(),
    });
    return toBookingRecord(created.toObject());
  }
  const db = ensureLocalDb();
  const now = new Date().toISOString();
  const booking: BookingRecord = {
    ...input,
    carOwnerEmail: input.carOwnerEmail.toLowerCase(),
    customerEmail: input.customerEmail.toLowerCase(),
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  db.bookings.unshift(booking);
  saveLocalDb(db);
  return { ...booking };
}

export async function findBookingById(id: string): Promise<BookingRecord | null> {
  if (isUsingMongo()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await BookingModel.findById(id).lean();
    return doc ? toBookingRecord(doc as never) : null;
  }
  const db = ensureLocalDb();
  const match = db.bookings.find((b) => b.id === id);
  return match ? { ...match } : null;
}

export async function updateBookingStatus(
  id: string,
  status: BookingStatus,
): Promise<BookingRecord | null> {
  if (isUsingMongo()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await BookingModel.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true, runValidators: true },
    ).lean();
    return doc ? toBookingRecord(doc as never) : null;
  }
  const db = ensureLocalDb();
  const idx = db.bookings.findIndex((b) => b.id === id);
  if (idx === -1) return null;
  db.bookings[idx].status = status;
  db.bookings[idx].updatedAt = new Date().toISOString();
  saveLocalDb(db);
  return { ...db.bookings[idx] };
}

export async function deleteBooking(id: string): Promise<boolean> {
  if (isUsingMongo()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const deleted = await BookingModel.findByIdAndDelete(id);
    return Boolean(deleted);
  }
  const db = ensureLocalDb();
  const idx = db.bookings.findIndex((b) => b.id === id);
  if (idx === -1) return false;
  db.bookings.splice(idx, 1);
  saveLocalDb(db);
  return true;
}
