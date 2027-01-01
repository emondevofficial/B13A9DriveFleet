import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useAuth } from '@/src/context/AuthContext';
import { carsApi, getApiErrorMessage } from '@/src/services/api';
import { CAR_TYPES, type CarFormInput } from '@/src/types';

export function AddCarPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CarFormInput>({
    defaultValues: {
      carType: 'Sedan',
      seatCapacity: 5,
      availability: 'Available',
    },
  });

  const onSubmit = async (values: CarFormInput) => {
    try {
      const { message } = await carsApi.create({
        carName: values.carName.trim(),
        dailyRentPrice: Number(values.dailyRentPrice),
        carType: values.carType,
        imageURL: values.imageURL.trim(),
        seatCapacity: Number(values.seatCapacity),
        location: values.location.trim(),
        description: values.description.trim(),
        availability: values.availability,
      });
      toast.success(message || 'Vehicle listed successfully.');
      navigate('/cars');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not add vehicle.'));
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Add a Vehicle
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
          List your vehicle on DriveFleet. Your account email ({user?.email}) will be attached automatically as the verified owner.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-2xl border border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0e1525] p-6 sm:p-8 space-y-5"
        noValidate
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="carName" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Car Name
            </label>
            <input
              id="carName"
              type="text"
              placeholder="e.g., Audi e-tron GT"
              {...register('carName', {
                required: 'Car name is required.',
                minLength: { value: 2, message: 'At least 2 characters required.' },
              })}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {errors.carName && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.carName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="dailyRentPrice" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Daily Rent Price (USD)
            </label>
            <input
              id="dailyRentPrice"
              type="number"
              step="0.01"
              placeholder="e.g., 165"
              {...register('dailyRentPrice', {
                required: 'Daily rent price is required.',
                min: { value: 1, message: 'Minimum price is $1.' },
                max: { value: 50000, message: 'Maximum price is $50,000.' },
              })}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {errors.dailyRentPrice && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.dailyRentPrice.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label htmlFor="carType" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Car Type
            </label>
            <select
              id="carType"
              {...register('carType', { required: 'Please select a car type.' })}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            >
              {CAR_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="seatCapacity" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Seat Capacity
            </label>
            <input
              id="seatCapacity"
              type="number"
              {...register('seatCapacity', {
                required: 'Seat capacity is required.',
                min: { value: 1, message: 'At least 1 seat.' },
                max: { value: 15, message: 'Maximum 15 seats.' },
              })}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {errors.seatCapacity && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.seatCapacity.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="availability" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Availability
            </label>
            <select
              id="availability"
              {...register('availability')}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            >
              <option value="Available">Available</option>
              <option value="Unavailable">Unavailable</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="location" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Pickup Location
            </label>
            <input
              id="location"
              type="text"
              placeholder="e.g., Austin, TX"
              {...register('location', {
                required: 'Pickup location is required.',
                minLength: { value: 2, message: 'Enter a valid city or address.' },
              })}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {errors.location && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.location.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="imageURL" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Image URL
            </label>
            <input
              id="imageURL"
              type="url"
              placeholder="https://example.com/vehicle.jpg"
              {...register('imageURL', {
                required: 'Image URL is required.',
                pattern: {
                  value: /^https?:\/\/.+/i,
                  message: 'Must start with http:// or https://',
                },
              })}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {errors.imageURL && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.imageURL.message}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Description
          </label>
          <textarea
            id="description"
            rows={4}
            placeholder="Describe performance highlights, interior trim, luggage space, and included pickup amenities..."
            {...register('description', {
              required: 'Description is required.',
              minLength: { value: 10, message: 'Provide at least 10 characters.' },
            })}
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 resize-none"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.description.message}</p>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-[#1c273d] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2.5 text-sm font-medium rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? 'Publishing...' : 'Publish Listing'}
          </button>
        </div>
      </form>
    </div>
  );
}
