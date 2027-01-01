import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarCheck, MapPin, Users } from 'lucide-react';
import { BookingModal } from '@/src/components/BookingModal';
import { CarImage } from '@/src/components/CarImage';
import { EmptyState } from '@/src/components/EmptyState';
import { LoadingSpinner } from '@/src/components/LoadingSpinner';
import { useAuth } from '@/src/context/AuthContext';
import { carsApi } from '@/src/services/api';
import type { Car } from '@/src/types';
import { formatCurrency } from '@/src/utils/format';

export function CarDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) {
        setError('Invalid vehicle identifier.');
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError(null);
        const { car: data } = await carsApi.getById(id);
        if (active) setCar(data);
      } catch {
        if (active) setError('Vehicle listing not found.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleBookClick = () => {
    if (!car || car.availability !== 'Available') return;
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    setBookingOpen(true);
  };

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading vehicle details..." />;
  }

  if (error || !car) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20">
        <EmptyState
          title="Vehicle not found"
          description={error || 'This listing may have been removed by its owner.'}
          action={
            <Link
              to="/cars"
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              Back to Explore Cars
            </Link>
          }
        />
      </div>
    );
  }

  const isAvailable = car.availability === 'Available';
  const isOwner = Boolean(user && user.email.toLowerCase() === car.ownerEmail.toLowerCase());

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/cars"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Explore Cars</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Large Vehicle Image */}
        <div className="lg:col-span-7">
          <div className="aspect-[16/11] rounded-2xl overflow-hidden border border-slate-200 dark:border-[#1c273d] bg-slate-100 dark:bg-[#0e1525]">
            <CarImage src={car.imageURL} alt={car.carName} className="w-full h-full" />
          </div>

          <div className="mt-8">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-3">
              Overview
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {car.description}
            </p>
          </div>
        </div>

        {/* Contiguous Booking & Specs Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl border border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0e1525] p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>{car.carType}</span>
            <span
              className={
                isAvailable
                  ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                  : 'font-semibold text-rose-600 dark:text-rose-400'
              }
            >
              {car.availability}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {car.carName}
          </h1>

          <div className="mt-5 pb-6 border-b border-slate-200 dark:border-[#1c273d] flex items-baseline gap-1.5">
            <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {formatCurrency(car.dailyRentPrice)}
            </span>
            <span className="text-sm text-slate-500 dark:text-slate-400">/ day</span>
          </div>

          <dl className="py-6 space-y-4 text-sm border-b border-slate-200 dark:border-[#1c273d]">
            <div className="flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <MapPin className="w-4 h-4 shrink-0" />
                <span>Pickup Location</span>
              </dt>
              <dd className="font-medium text-slate-900 dark:text-white text-right">{car.location}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <Users className="w-4 h-4 shrink-0" />
                <span>Seat Capacity</span>
              </dt>
              <dd className="font-medium text-slate-900 dark:text-white tabular-nums">
                {car.seatCapacity} {car.seatCapacity === 1 ? 'Passenger' : 'Passengers'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <CalendarCheck className="w-4 h-4 shrink-0" />
                <span>Total Bookings</span>
              </dt>
              <dd className="font-medium text-slate-900 dark:text-white font-mono tabular-nums">
                {car.booking_count}
              </dd>
            </div>
          </dl>

          <div className="py-5 text-xs text-slate-500 dark:text-slate-400">
            <span className="block text-slate-500 dark:text-slate-400">Listed by</span>
            <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">{car.ownerName}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{car.ownerEmail}</p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={!isAvailable}
              onClick={handleBookClick}
              className="w-full py-3.5 px-5 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-500 dark:disabled:text-slate-400 disabled:cursor-not-allowed"
            >
              {!isAvailable ? 'Currently Unavailable' : user ? 'Book Now' : 'Sign in to Book'}
            </button>

            {isOwner && (
              <Link
                to="/my-cars"
                className="block w-full text-center py-2.5 px-4 rounded-lg text-sm font-medium border border-slate-300 dark:border-[#24324d] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#131d33] transition-colors"
              >
                Manage in My Added Cars
              </Link>
            )}
          </div>
        </div>
      </div>

      {user && (
        <BookingModal
          open={bookingOpen}
          car={car}
          user={user}
          onClose={() => setBookingOpen(false)}
          onBooked={() => {
            setCar((prev) => (prev ? { ...prev, booking_count: prev.booking_count + 1 } : prev));
          }}
        />
      )}
    </div>
  );
}
