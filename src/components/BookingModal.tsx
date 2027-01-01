import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { bookingsApi, getApiErrorMessage } from '@/src/services/api';
import type { Booking, Car, User } from '@/src/types';
import { formatCurrency } from '@/src/utils/format';

interface BookingModalProps {
  open: boolean;
  car: Car;
  user: User;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}

interface BookingFormValues {
  bookingDate: string;
  driverNeeded: 'Yes' | 'No';
  specialNote: string;
}

export function BookingModal({ open, car, user, onClose, onBooked }: BookingModalProps) {
  const today = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    defaultValues: {
      bookingDate: today,
      driverNeeded: 'No',
      specialNote: '',
    },
  });

  const onSubmit = async (values: BookingFormValues) => {
    try {
      const { booking, message } = await bookingsApi.create({
        carId: car.id,
        bookingDate: values.bookingDate,
        driverNeeded: values.driverNeeded,
        specialNote: values.specialNote,
      });
      toast.success(message || 'Booking confirmed.');
      reset({ bookingDate: today, driverNeeded: 'No', specialNote: '' });
      onBooked(booking);
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not complete booking.'));
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-lg rounded-xl border border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0e1525] p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#1c273d]">
              <div>
                <h2 id="booking-modal-title" className="text-lg font-semibold text-slate-900 dark:text-white">
                  Book {car.carName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {car.carType} · {car.location} ·{' '}
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                    {formatCurrency(car.dailyRentPrice)}/day
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close booking dialog"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
              {/* Auto-captured Summary */}
              <div className="grid grid-cols-2 gap-3 text-xs rounded-lg bg-slate-50 dark:bg-[#090f1b] border border-slate-200 dark:border-[#1a253b] p-3.5">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Customer</span>
                  <span className="font-medium text-slate-900 dark:text-white truncate block mt-0.5">{user.name}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Email</span>
                  <span className="font-medium text-slate-900 dark:text-white truncate block mt-0.5">{user.email}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Vehicle Owner</span>
                  <span className="font-medium text-slate-900 dark:text-white truncate block mt-0.5">{car.ownerEmail}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Initial Status</span>
                  <span className="font-medium text-amber-600 dark:text-amber-400 block mt-0.5">Pending</span>
                </div>
              </div>

              {/* Pickup Date */}
              <div>
                <label htmlFor="bookingDate" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                  Booking Date
                </label>
                <input
                  id="bookingDate"
                  type="date"
                  min={today}
                  {...register('bookingDate', { required: 'Please select a pickup date.' })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-white dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
                />
                {errors.bookingDate && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.bookingDate.message}</p>
                )}
              </div>

              {/* Driver Needed */}
              <div>
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
                  Driver Needed?
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-[#24324d] bg-white dark:bg-[#090f1b] cursor-pointer text-sm text-slate-800 dark:text-slate-200 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-600/5">
                    <input type="radio" value="No" {...register('driverNeeded')} className="accent-blue-600" />
                    <span>No, self-drive</span>
                  </label>
                  <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-[#24324d] bg-white dark:bg-[#090f1b] cursor-pointer text-sm text-slate-800 dark:text-slate-200 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-600/5">
                    <input type="radio" value="Yes" {...register('driverNeeded')} className="accent-blue-600" />
                    <span>Yes, with chauffeur</span>
                  </label>
                </div>
              </div>

              {/* Special Note */}
              <div>
                <label htmlFor="specialNote" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                  Special Note (Optional)
                </label>
                <textarea
                  id="specialNote"
                  rows={3}
                  placeholder="Flight arrival time, pickup instructions, or seating requests..."
                  {...register('specialNote', {
                    maxLength: { value: 500, message: 'Keep notes under 500 characters.' },
                  })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-white dark:bg-[#090f1b] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 resize-none"
                />
                {errors.specialNote && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.specialNote.message}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-[#1c273d]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-sm font-medium rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? 'Submitting...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
