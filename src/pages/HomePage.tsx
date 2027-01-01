import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CarCard } from '@/src/components/CarCard';
import { EmptyState } from '@/src/components/EmptyState';
import { carsApi } from '@/src/services/api';
import type { Car } from '@/src/types';

const HERO_IMAGE = '/src/assets/images/hero_drivefleet_1798730349396.jpg';

const BENEFITS = [
  {
    num: '01',
    title: 'Wide Selection',
    description:
      'Choose from electric tourers, executive sedans, performance coupes, spacious SUVs, and agile city hatchbacks.',
  },
  {
    num: '02',
    title: 'Affordable Pricing',
    description:
      'Clear daily rates displayed upfront with zero hidden booking markups across every vehicle class.',
  },
  {
    num: '03',
    title: 'Secure Booking',
    description:
      'Protected accounts, verified vehicle ownership, and instant server-side conflict checks on every reservation.',
  },
  {
    num: '04',
    title: 'Flexible Rental',
    description:
      'Pick self-drive freedom or request a professional chauffeur, and adjust or cancel pending bookings anytime.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Explore Cars',
    description: 'Search the live fleet by model name, city, category, or daily budget.',
  },
  {
    step: '02',
    title: 'Choose Your Vehicle',
    description: 'Compare seating capacity, location, availability, and booking demand.',
  },
  {
    step: '03',
    title: 'Submit Booking',
    description: 'Pick your rental date, choose chauffeur service if needed, and confirm.',
  },
  {
    step: '04',
    title: 'Enjoy Your Journey',
    description: 'Track reservations inside your dashboard and hit the road with confidence.',
  },
];

export function HomePage() {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const { cars: data } = await carsApi.list({ limit: 6, sort: 'popular' });
        if (active) setCars(data);
      } catch {
        if (active) setError('Unable to load available vehicles right now.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative min-h-[560px] lg:min-h-[640px] flex items-center overflow-hidden bg-[#070b14]">
        <img
          src={HERO_IMAGE}
          alt="Obsidian grand tourer parked outside a modern architectural pavilion at twilight"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060a12]/95 via-[#070b14]/75 to-[#070b14]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070b14]/85 via-transparent to-transparent" />

        <div className="relative max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-24">
          <div className="max-w-2xl">
            <h1
              className="font-bold tracking-tight text-white leading-[1.08]"
              style={{
                fontSize: 'clamp(2.5rem, 4.5vw, 4rem)',
                textWrap: 'balance',
              }}
            >
              Find Your Perfect Ride
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
              Discover, compare and rent premium vehicles for every journey.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/cars"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
              >
                <span>Explore Cars</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/cars?availability=Available"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium rounded-lg border border-white/25 text-white hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Book Your Ride
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Available Cars Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Available Cars
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Handpicked vehicles ready for immediate pickup across our fleet locations.
            </p>
          </div>
          <Link
            to="/cars"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
          >
            <span>View all vehicles</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl overflow-hidden border border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0e1525] animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200 dark:bg-[#141f36]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-slate-200 dark:bg-[#1a2742] rounded" />
                  <div className="h-5 w-44 bg-slate-200 dark:bg-[#1a2742] rounded" />
                  <div className="h-4 w-32 bg-slate-200 dark:bg-[#1a2742] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <EmptyState title="Could not load vehicles" description={error} />
        ) : cars.length === 0 ? (
          <EmptyState
            title="No vehicles listed yet"
            description="Be the first to list a vehicle in the DriveFleet marketplace."
            action={
              <Link
                to="/add-car"
                className="px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                Add a Vehicle
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cars.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        )}
      </section>

      {/* Why Choose DriveFleet */}
      <section className="border-y border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0a101d] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Why Choose DriveFleet?
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Built for drivers who value dependable vehicles, clear pricing, and direct booking.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {BENEFITS.map((item) => (
              <div
                key={item.num}
                className="pt-5 border-t border-slate-200 dark:border-[#1c273d]"
              >
                <span className="text-xs font-mono tabular-nums text-blue-600 dark:text-blue-400 font-medium">
                  {item.num}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-xl mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            How It Works
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Four direct steps from browsing the fleet to picking up your keys.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0e1525] p-6"
            >
              <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 font-medium">
                Step {item.step}
              </span>
              <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Call To Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="rounded-2xl border border-slate-200 dark:border-[#1c273d] bg-slate-900 dark:bg-[#0e1525] px-8 py-14 sm:px-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white" style={{ textWrap: 'balance' }}>
              Ready for your next drive?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Browse available sedans, SUVs, electric vehicles, and sports coupes — or list your own vehicle to earn daily rentals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/cars"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
            >
              <span>Explore Fleet</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/add-car"
              className="px-6 py-3 text-sm font-medium rounded-lg border border-white/20 text-white hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              List Your Car
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
