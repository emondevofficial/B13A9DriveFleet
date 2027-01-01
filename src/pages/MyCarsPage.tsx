import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { CarImage } from '@/src/components/CarImage';
import { ConfirmModal } from '@/src/components/ConfirmModal';
import { EditCarModal } from '@/src/components/EditCarModal';
import { EmptyState } from '@/src/components/EmptyState';
import { LoadingSpinner } from '@/src/components/LoadingSpinner';
import { carsApi, getApiErrorMessage } from '@/src/services/api';
import type { Car } from '@/src/types';
import { formatCurrency } from '@/src/utils/format';

export function MyCarsPage() {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [editTarget, setEditTarget] = useState<Car | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Car | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const { cars: data } = await carsApi.myCars();
        if (active) setCars(data);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Could not load your listings.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { message } = await carsApi.remove(deleteTarget.id);
      setCars((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      toast.success(message || 'Vehicle deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete vehicle.'));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading your vehicles..." />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            My Added Cars
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Update pricing, availability, or remove listings you own.
          </p>
        </div>
        <Link
          to="/add-car"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Car</span>
        </Link>
      </div>

      {cars.length === 0 ? (
        <EmptyState
          title="No vehicles added yet"
          description="List your first car on DriveFleet to manage availability, pricing, and bookings."
          action={
            <Link
              to="/add-car"
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              Add Your First Car
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cars.map((car) => (
            <article
              key={car.id}
              className="flex flex-col rounded-xl overflow-hidden border border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0e1525]"
            >
              <div className="aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-[#0a101d]">
                <CarImage src={car.imageURL} alt={car.carName} className="w-full h-full" />
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  <span>{car.carType}</span>
                  <span
                    className={
                      car.availability === 'Available'
                        ? 'font-medium text-emerald-600 dark:text-emerald-400'
                        : 'font-medium text-rose-600 dark:text-rose-400'
                    }
                  >
                    {car.availability}
                  </span>
                </div>

                <h2 className="text-lg font-semibold text-slate-900 dark:text-white truncate">
                  {car.carName}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5 truncate">{car.location}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#182236] flex items-center justify-between text-sm">
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatCurrency(car.dailyRentPrice)}/day
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {car.booking_count} {car.booking_count === 1 ? 'booking' : 'bookings'}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditTarget(car)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-[#24324d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#131d33] transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Update</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(car)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <EditCarModal
        car={editTarget}
        onClose={() => setEditTarget(null)}
        onUpdated={(updated) => {
          setCars((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete vehicle listing?"
        description={
          deleteTarget
            ? `Permanently delete ${deleteTarget.carName}? Any active pending or confirmed bookings for this vehicle will be marked Cancelled.`
            : ''
        }
        confirmLabel="Delete Vehicle"
        danger
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
