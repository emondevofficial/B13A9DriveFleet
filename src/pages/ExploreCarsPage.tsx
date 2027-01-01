import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { CarCard } from '@/src/components/CarCard';
import { EmptyState } from '@/src/components/EmptyState';
import { LoadingSpinner } from '@/src/components/LoadingSpinner';
import { carsApi } from '@/src/services/api';
import { CAR_TYPES, type Car } from '@/src/types';

export function ExploreCarsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [selectedType, setSelectedType] = useState(searchParams.get('type') || 'All');
  const [availability, setAvailability] = useState(searchParams.get('availability') || 'All');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');

  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedSearch) next.set('search', debouncedSearch);
    if (selectedType !== 'All') next.set('type', selectedType);
    if (availability !== 'All') next.set('availability', availability);
    if (sort !== 'newest') next.set('sort', sort);
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, selectedType, availability, sort, setSearchParams]);

  useEffect(() => {
    let active = true;
    async function loadCars() {
      try {
        setLoading(true);
        setError(null);
        const { cars: data } = await carsApi.list({
          search: debouncedSearch || undefined,
          type: selectedType !== 'All' ? selectedType : undefined,
          availability: availability !== 'All' ? availability : undefined,
          sort,
        });
        if (active) setCars(data);
      } catch {
        if (active) setError('Could not load vehicles. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCars();
    return () => {
      active = false;
    };
  }, [debouncedSearch, selectedType, availability, sort]);

  const hasActiveFilters =
    Boolean(searchInput) || selectedType !== 'All' || availability !== 'All' || sort !== 'newest';

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedType('All');
    setAvailability('All');
    setSort('newest');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Explore Cars
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Search by vehicle name or city, filter by body style, and sort by daily rental rate.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0e1525] p-4 sm:p-5 mb-8 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by car name or city..."
              aria-label="Search cars"
              className="w-full pl-10 pr-9 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Availability */}
          <div className="md:col-span-3">
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              aria-label="Filter by availability"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              <option value="All">All Statuses</option>
              <option value="Available">Available Only</option>
              <option value="Unavailable">Unavailable Only</option>
            </select>
          </div>

          {/* Sort */}
          <div className="md:col-span-4">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort vehicles"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              <option value="newest">Newest Listed</option>
              <option value="popular">Most Booked</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-[#182236]">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by car type">
            {(['All', ...CAR_TYPES] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  selectedType === type
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-[#131d33] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1b2947]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums font-medium">
              {loading ? 'Searching...' : `${cars.length} ${cars.length === 1 ? 'vehicle' : 'vehicles'}`}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingSpinner label="Loading vehicles..." />
      ) : error ? (
        <EmptyState title="Unable to fetch cars" description={error} />
      ) : cars.length === 0 ? (
        <EmptyState
          icon={<SlidersHorizontal className="w-6 h-6" />}
          title="No vehicles match your search"
          description="Try broadening your search terms or clearing the selected filters to view all available cars."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Show All Cars
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cars.map((car) => (
            <CarCard key={car.id} car={car} />
          ))}
        </div>
      )}
    </div>
  );
}
