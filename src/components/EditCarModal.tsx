import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { carsApi, getApiErrorMessage } from '@/src/services/api';
import { CAR_TYPES, type AvailabilityStatus, type Car, type CarType } from '@/src/types';

interface EditCarModalProps {
  car: Car | null;
  onClose: () => void;
  onUpdated: (updated: Car) => void;
}

interface EditCarValues {
  dailyRentPrice: number;
  carType: CarType;
  imageURL: string;
  location: string;
  description: string;
  availability: AvailabilityStatus;
}

export function EditCarModal({ car, onClose, onUpdated }: EditCarModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EditCarValues>();

  useEffect(() => {
    if (car) {
      reset({
        dailyRentPrice: car.dailyRentPrice,
        carType: car.carType,
        imageURL: car.imageURL,
        location: car.location,
        description: car.description,
        availability: car.availability,
      });
    }
  }, [car, reset]);

  const onSubmit = async (values: EditCarValues) => {
    if (!car) return;
    try {
      const { car: updated, message } = await carsApi.update(car.id, {
        dailyRentPrice: Number(values.dailyRentPrice),
        carType: values.carType,
        imageURL: values.imageURL.trim(),
        location: values.location.trim(),
        description: values.description.trim(),
        availability: values.availability,
      });
      toast.success(message || 'Vehicle updated.');
      onUpdated(updated);
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update vehicle.'));
    }
  };

  return (
    <AnimatePresence>
      {car && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-car-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-xl rounded-xl border border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0e1525] p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#1c273d]">
              <div>
                <h2 id="edit-car-title" className="text-lg font-semibold text-slate-900 dark:text-white">
                  Update {car.carName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Changes apply immediately across Explore Cars and vehicle details.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close edit dialog"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-price" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                    Daily Rent Price (USD)
                  </label>
                  <input
                    id="edit-price"
                    type="number"
                    step="0.01"
                    {...register('dailyRentPrice', {
                      required: 'Price is required.',
                      min: { value: 1, message: 'Must be at least $1.' },
                    })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-white dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                  {errors.dailyRentPrice && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.dailyRentPrice.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="edit-type" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                    Car Type
                  </label>
                  <select
                    id="edit-type"
                    {...register('carType', { required: true })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-white dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  >
                    {CAR_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-location" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                    Pickup Location
                  </label>
                  <input
                    id="edit-location"
                    type="text"
                    {...register('location', { required: 'Pickup location is required.' })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-white dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                  {errors.location && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.location.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="edit-availability" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                    Availability
                  </label>
                  <select
                    id="edit-availability"
                    {...register('availability', { required: true })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-white dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  >
                    <option value="Available">Available</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="edit-image" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                  Image URL
                </label>
                <input
                  id="edit-image"
                  type="text"
                  {...register('imageURL', { required: 'Image URL is required.' })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-white dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
                {errors.imageURL && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.imageURL.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="edit-description" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                  Description
                </label>
                <textarea
                  id="edit-description"
                  rows={4}
                  {...register('description', {
                    required: 'Description is required.',
                    minLength: { value: 10, message: 'Write at least 10 characters.' },
                  })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-white dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-none"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.description.message}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-[#1c273d]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-sm font-medium rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
