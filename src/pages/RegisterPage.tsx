import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { GoogleAuthButton } from '@/src/components/GoogleAuthButton';
import { useAuth } from '@/src/context/AuthContext';
import { getApiErrorMessage } from '@/src/services/api';

interface RegisterFormValues {
  name: string;
  email: string;
  photoURL: string;
  password: string;
}

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    defaultValues: { name: '', email: '', photoURL: '', password: '' },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      await registerUser({
        name: values.name.trim(),
        email: values.email.trim(),
        photoURL: values.photoURL.trim() || undefined,
        password: values.password,
      });
      toast.success('Account created. Please log in to continue.');
      navigate('/login');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed.'));
    }
  };

  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#1c273d] bg-white dark:bg-[#0e1525] p-7 sm:p-9">
        <div className="mb-7">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Book vehicles instantly or list your own cars on DriveFleet.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              placeholder="Alex Morgan"
              {...register('name', {
                required: 'Full name is required.',
                minLength: { value: 2, message: 'Enter at least 2 characters.' },
              })}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register('email', {
                required: 'Email is required.',
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address.' },
              })}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-photo" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Photo URL <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              id="reg-photo"
              type="url"
              placeholder="https://example.com/avatar.jpg"
              {...register('photoURL', {
                validate: (val) =>
                  !val.trim() || /^https?:\/\/.+/i.test(val.trim()) || 'Must start with http:// or https://',
              })}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {errors.photoURL && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.photoURL.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              placeholder="Min 6 chars, uppercase & lowercase"
              {...register('password', {
                required: 'Password is required.',
                minLength: { value: 6, message: 'Password must be at least 6 characters.' },
                validate: {
                  uppercase: (v) => /[A-Z]/.test(v) || 'Include at least one uppercase letter.',
                  lowercase: (v) => /[a-z]/.test(v) || 'Include at least one lowercase letter.',
                },
              })}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#24324d] bg-slate-50 dark:bg-[#090f1b] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="flex-1 h-px bg-slate-200 dark:bg-[#1c273d]" />
          <span>or</span>
          <div className="flex-1 h-px bg-slate-200 dark:bg-[#1c273d]" />
        </div>

        <GoogleAuthButton
          label="Continue with Google"
          onSuccess={() => navigate('/my-bookings', { replace: true })}
        />

        <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
