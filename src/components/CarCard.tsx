import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CarImage } from '@/src/components/CarImage';
import type { Car } from '@/src/types';
import { formatCurrency } from '@/src/utils/format';

interface CarCardProps {
  car: Car;
}

export function CarCard({ car }: CarCardProps) {
  const isAvailable = car.availability === 'Available';

  return (
    <article className="group flex flex-col rounded-xl overflow-hidden border border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0e1525] transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/40 dark:hover:border-blue-500/50">
      <Link to={`/cars/${car.id}`} className="block relative aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-[#0a101d]">
        <CarImage
          src={car.imageURL}
          alt={car.carName}
          className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
          <span>
            {car.carType}
            <span className="mx-1.5" aria-hidden="true">·</span>
            {car.seatCapacity} {car.seatCapacity === 1 ? 'Seat' : 'Seats'}
          </span>
          <span
            className={
              isAvailable
                ? 'font-medium text-emerald-600 dark:text-emerald-400'
                : 'font-medium text-rose-600 dark:text-rose-400'
            }
          >
            {car.availability}
          </span>
        </div>

        <h3 className="text-lg font-semibold text-slate-900 dark:text-white tracking-tight line-clamp-1">
          {car.carName}
        </h3>

        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 line-clamp-1">
          {car.location}
        </p>

        <div className="mt-auto pt-4 flex items-end justify-between gap-3 border-t border-slate-100 dark:border-[#182236] mt-4">
          <div className="leading-none">
            <span className="text-xl font-semibold text-slate-900 dark:text-white tabular-nums font-mono">
              {formatCurrency(car.dailyRentPrice)}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">/ day</span>
          </div>

          <Link
            to={`/cars/${car.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-blue-600 text-white hover:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
