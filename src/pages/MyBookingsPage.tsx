import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CalendarX } from 'lucide-react';
import { CarImage } from '@/src/components/CarImage';
import { ConfirmModal } from '@/src/components/ConfirmModal';
import { EmptyState } from '@/src/components/EmptyState';
import { LoadingSpinner } from '@/src/components/LoadingSpinner';
import { bookingsApi, getApiErrorMessage } from '@/src/services/api';
import type { Booking } from '@/src/types';
import { formatCurrency, formatDate } from '@/src/utils/format';

function statusColorClass(status: Booking['status']): string {
  switch (status) {
    case 'Confirmed':
      return 'text-emerald-600 dark:text-emerald-400';
    case 'Completed':
      return 'text-blue-600 dark:text-blue-400';
    case 'Cancelled':
      return 'text-rose-600 dark:text-rose-400';
    default:
      return 'text-amber-600 dark:text-amber-400';
  }
}

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const { bookings: data } = await bookingsApi.myBookings();
        if (active) setBookings(data);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Could not load your bookings.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setBusy(true);
    try {
      const { booking: updated } = await bookingsApi.updateStatus(cancelTarget.id, 'Cancelled');
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      toast.success('Booking cancelled.');
      setCancelTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not cancel booking.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading your bookings..." />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            My Bookings
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Track upcoming reservations, chauffeur requests, and rental statuses.
          </p>
        </div>
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400 tabular-nums">
          {bookings.length} {bookings.length === 1 ? 'reservation' : 'reservations'}
        </span>
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          icon={<CalendarX className="w-6 h-6" />}
          title="No bookings yet"
          description="When you reserve a vehicle on DriveFleet, your bookings will appear here."
          action={
            <Link
              to="/cars"
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              Explore Cars
            </Link>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl border border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0e1525] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#1c273d] text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#0a101d]">
                    <th className="py-3.5 px-5">Vehicle</th>
                    <th className="py-3.5 px-4">Daily Rate</th>
                    <th className="py-3.5 px-4">Booking Date</th>
                    <th className="py-3.5 px-4">Driver</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Special Note</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#182236] text-sm">
                  {bookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-slate-50/60 dark:hover:bg-[#111a2e]/50 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0 bg-slate-100 dark:bg-[#090f1b]">
                            <CarImage src={booking.carImage} alt={booking.carName} className="w-full h-full" />
                          </div>
                          <Link
                            to={`/cars/${booking.carId}`}
                            className="font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap"
                          >
                            {booking.carName}
                          </Link>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                        {formatCurrency(booking.dailyRentPrice)}
                      </td>
                      <td className="py-4 px-4 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatDate(booking.bookingDate)}
                      </td>
                      <td className="py-4 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {booking.driverNeeded}
                      </td>
                      <td className={`py-4 px-4 font-medium whitespace-nowrap ${statusColorClass(booking.status)}`}>
                        {booking.status}
                      </td>
                      <td className="py-4 px-4 text-slate-600 dark:text-slate-400 max-w-[200px] truncate">
                        {booking.specialNote || '—'}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        {booking.status === 'Pending' || booking.status === 'Confirmed' ? (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(booking)}
                            className="px-3 py-1.5 text-xs font-medium rounded-md text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-4">
            {bookings.map((booking) => (
              <div
                key={booking.id}
                className="rounded-xl border border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0e1525] overflow-hidden"
              >
                <div className="flex items-center gap-3 p-4 border-b border-slate-100 dark:border-[#182236]">
                  <div className="w-20 h-14 rounded-lg overflow-hidden shrink-0">
                    <CarImage src={booking.carImage} alt={booking.carName} className="w-full h-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/cars/${booking.carId}`}
                      className="font-semibold text-slate-900 dark:text-white truncate block"
                    >
                      {booking.carName}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {formatCurrency(booking.dailyRentPrice)}/day · {formatDate(booking.bookingDate)}
                    </p>
                  </div>
                </div>
                <div className="p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Status</span>
                    <span className={`font-semibold ${statusColorClass(booking.status)}`}>{booking.status}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Driver Needed</span>
                    <span className="text-slate-900 dark:text-white font-medium">{booking.driverNeeded}</span>
                  </div>
                  {booking.specialNote && (
                    <div className="pt-1 text-slate-600 dark:text-slate-400">
                      <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Note</span>
                      {booking.specialNote}
                    </div>
                  )}
                  {(booking.status === 'Pending' || booking.status === 'Confirmed') && (
                    <div className="pt-3">
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="w-full py-2 text-xs font-medium rounded-lg text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                      >
                        Cancel Booking
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel booking?"
        description={
          cancelTarget
            ? `Are you sure you want to cancel your reservation for ${cancelTarget.carName} on ${formatDate(cancelTarget.bookingDate)}?`
            : ''
        }
        confirmLabel="Cancel Booking"
        cancelLabel="Keep Booking"
        danger
        loading={busy}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelBooking}
      />
    </div>
  );
}
