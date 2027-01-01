import axios from 'axios';
import type { AuthConfig, Booking, BookingStatus, Car, CarFormInput, User } from '@/src/types';

function resolveApiBaseUrl(): string | undefined {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return undefined;
  // Preserve Netlify Functions base path verbatim; otherwise strip trailing /api because route helpers already start with /api
  const isNetlifyFunctionPath = /\/\.netlify\/functions\/api$/i.test(raw);
  const configured = isNetlifyFunctionPath ? raw : raw.replace(/\/api$/i, '');
  if (!configured) return undefined;
  // Prevent a local dev .env value from breaking HTTPS cloud/preview environments
  if (
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured)
  ) {
    return undefined;
  }
  return configured;
}

export const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'DriveFleet',
  },
});

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const serverError = err.response?.data?.error;
    if (typeof serverError === 'string' && serverError.trim()) {
      return serverError;
    }
    if (err.response?.status === 404) {
      return 'API endpoint not found (404). Verify VITE_API_URL points to your deployed DriveFleet backend server.';
    }
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

// Auth API
export const authApi = {
  getConfig: async () => (await api.get<AuthConfig>('/api/auth/config')).data,
  getGoogleUrl: async () => (await api.get<{ url: string }>('/api/auth/url')).data,
  me: async () => (await api.get<{ user: User }>('/api/auth/me')).data,
  register: async (payload: { name: string; email: string; photoURL?: string; password: string }) =>
    (await api.post<{ message: string; user: User }>('/api/auth/register', payload)).data,
  login: async (payload: { email: string; password: string }) =>
    (await api.post<{ user: User }>('/api/auth/login', payload)).data,
  google: async (credential: string) =>
    (await api.post<{ user: User }>('/api/auth/google', { credential })).data,
  logout: async () => (await api.post<{ message: string }>('/api/auth/logout')).data,
};

// Cars API
export const carsApi = {
  list: async (params?: { search?: string; type?: string; availability?: string; sort?: string; limit?: number }) =>
    (await api.get<{ cars: Car[]; total: number }>('/api/cars', { params })).data,
  myCars: async () => (await api.get<{ cars: Car[]; total: number }>('/api/cars/my-cars')).data,
  getById: async (id: string) => (await api.get<{ car: Car }>(`/api/cars/${encodeURIComponent(id)}`)).data,
  create: async (payload: CarFormInput) =>
    (await api.post<{ message: string; car: Car }>('/api/cars', payload)).data,
  update: async (id: string, payload: Partial<CarFormInput>) =>
    (await api.patch<{ message: string; car: Car }>(`/api/cars/${encodeURIComponent(id)}`, payload)).data,
  remove: async (id: string) =>
    (await api.delete<{ message: string }>(`/api/cars/${encodeURIComponent(id)}`)).data,
};

// Bookings API
export const bookingsApi = {
  myBookings: async () =>
    (await api.get<{ bookings: Booking[]; total: number }>('/api/bookings/my-bookings')).data,
  create: async (payload: { carId: string; driverNeeded: 'Yes' | 'No'; specialNote: string; bookingDate: string }) =>
    (await api.post<{ message: string; booking: Booking }>('/api/bookings', payload)).data,
  updateStatus: async (id: string, status: BookingStatus) =>
    (await api.patch<{ message: string; booking: Booking }>(`/api/bookings/${encodeURIComponent(id)}`, { status })).data,
  remove: async (id: string) =>
    (await api.delete<{ message: string }>(`/api/bookings/${encodeURIComponent(id)}`)).data,
};

// Users API
export const usersApi = {
  me: async () => (await api.get<{ user: User }>('/api/users/me')).data,
  updateMe: async (payload: { name?: string; photoURL?: string }) =>
    (await api.patch<{ message: string; user: User }>('/api/users/me', payload)).data,
};
