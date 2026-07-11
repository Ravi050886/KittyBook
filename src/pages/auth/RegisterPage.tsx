import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '../../hooks/useAuth';
import { KeyRound, Phone, User, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { normalizePhoneNumber, isValidPhoneNumber } from '../../utils/phone';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long').max(50),
  phone: z.string().min(10, 'Enter a valid Indian phone number'),
  pin: z.string().length(6, 'PIN must be exactly 6 digits').regex(/^\d{6}$/, 'PIN must contain only numbers'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: signup } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPin, setShowPin] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormValues) => {
    setLoading(true);
    setError(null);
    try {
      const normalised = normalizePhoneNumber(data.phone);
      if (!isValidPhoneNumber(normalised)) {
        setError('Invalid phone number format. Please check and try again.');
        setLoading(false);
        return;
      }
      await signup(data.name, normalised, data.pin);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed. The phone number might already be registered.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-8 max-w-md mx-auto shadow-xl relative border-x border-slate-100">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-brand-indigo text-brand-gold text-3xl font-extrabold shadow-lg mb-3">
          K
        </div>
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Create Account</h2>
        <p className="mt-2 text-sm text-slate-500 font-medium">
          Start managing your kitty groups digitally
        </p>
      </div>

      <div className="bg-white py-8 px-6 shadow-md rounded-2xl border border-slate-100">
        {error && (
          <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-100 text-red-700 flex items-start gap-2.5 text-sm animate-pulse">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label htmlFor="name" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Full Name
            </label>
            <div className="relative rounded-xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <User size={18} />
              </div>
              <input
                id="name"
                type="text"
                placeholder="e.g. Rajesh Kumar"
                className={`block w-full pl-11 pr-4 py-3 border rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition touch-target text-base ${
                  errors.name ? 'border-red-300 ring-2 ring-red-50 focus:ring-red-500' : 'border-slate-200'
                }`}
                {...register('name')}
                disabled={loading}
              />
            </div>
            {errors.name && (
              <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Phone Number
            </label>
            <div className="relative rounded-xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Phone size={18} />
              </div>
              <input
                id="phone"
                type="tel"
                placeholder="e.g. 9876543210"
                className={`block w-full pl-11 pr-4 py-3 border rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition touch-target text-base ${
                  errors.phone ? 'border-red-300 ring-2 ring-red-50 focus:ring-red-500' : 'border-slate-200'
                }`}
                {...register('phone')}
                disabled={loading}
              />
            </div>
            {errors.phone && (
              <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.phone.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="pin" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Choose 6-Digit PIN
            </label>
            <div className="relative rounded-xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <KeyRound size={18} />
              </div>
              <input
                id="pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                placeholder="••••••"
                className={`block w-full pl-11 pr-11 py-3 border rounded-xl text-slate-900 tracking-widest placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition touch-target text-lg font-bold ${
                  errors.pin ? 'border-red-300 ring-2 ring-red-50 focus:ring-red-500' : 'border-slate-200'
                }`}
                {...register('pin')}
                disabled={loading}
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 touch-target"
                onClick={() => setShowPin(!showPin)}
              >
                {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.pin && (
              <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.pin.message}
              </p>
            )}
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-base font-bold text-white bg-brand-indigo hover:bg-brand-indigo-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-indigo transition active:scale-98 disabled:opacity-50 disabled:pointer-events-none touch-target"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Register & Setup'
              )}
            </button>
          </div>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-brand-indigo hover:text-brand-indigo-light transition">
              Log In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
