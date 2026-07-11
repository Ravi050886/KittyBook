import React, { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useGetGroup, useCreateGroup, useUpdateGroup } from '../../hooks/useGroups';
import { ChevronLeft, AlertCircle, Calendar, IndianRupee, Percent } from 'lucide-react';

const groupSchema = z.object({
  name: z.string().min(3, 'Group name must be at least 3 characters').max(100),
  monthly_amount: z.coerce.number().positive('Monthly amount must be a positive number'),
  duration: z.coerce.number().int().positive('Duration must be a positive number of months'),
  commission_rate: z.coerce
    .number()
    .min(0, 'Commission cannot be negative')
    .max(100, 'Commission cannot exceed 100%'),
  start_date: z.string().min(1, 'Start date is required'),
  status: z.enum(['active', 'completed', 'archived'] as const).optional(),
});

type GroupFormValues = z.infer<typeof groupSchema>;

export const GroupFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const { data: group, isLoading: isGroupLoading } = useGetGroup(id);
  const createGroupMutation = useCreateGroup();
  const updateGroupMutation = useUpdateGroup();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<GroupFormValues>({
    resolver: zodResolver(groupSchema) as any,
    defaultValues: {
      commission_rate: 5,
      start_date: new Date().toISOString().split('T')[0],
      status: 'active',
    },
  });

  const watchedAmount = watch('monthly_amount') || 0;
  const watchedDuration = watch('duration') || 0;
  const watchedRate = watch('commission_rate') || 0;

  const totalPoolValue = watchedAmount * watchedDuration;
  const monthlyCommission = Math.round(totalPoolValue * (watchedRate / 100));

  useEffect(() => {
    if (isEditMode && group) {
      reset({
        name: group.name,
        monthly_amount: group.monthly_amount,
        duration: group.duration,
        commission_rate: group.commission_rate,
        start_date: group.start_date,
        status: group.status,
      });
    }
  }, [isEditMode, group, reset]);

  const onSubmit = async (data: GroupFormValues) => {
    try {
      if (isEditMode && id) {
        await updateGroupMutation.mutateAsync({
          id,
          group: {
            name: data.name,
            monthly_amount: data.monthly_amount,
            duration: data.duration,
            commission_rate: data.commission_rate,
            start_date: data.start_date,
            status: data.status || 'active',
          },
        });
        navigate(`/groups/${id}`);
      } else {
        const newGroup = await createGroupMutation.mutateAsync({
          name: data.name,
          monthly_amount: data.monthly_amount,
          duration: data.duration,
          commission_rate: data.commission_rate,
          start_date: data.start_date,
          status: 'active',
        });
        navigate(`/groups/${newGroup.id}`);
      }
    } catch (err) {
      console.error('Failed to submit group form:', err);
    }
  };

  const isSubmitting = createGroupMutation.isPending || updateGroupMutation.isPending;

  const formatINR = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  if (isEditMode && isGroupLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-9 h-9 border-3 border-brand-indigo border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-xs font-medium">Loading group details...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate(-1)}
          className="p-1 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition touch-target"
        >
          <ChevronLeft size={22} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">
            {isEditMode ? 'Edit Group' : 'Create New Group'}
          </h2>
          <p className="text-sm text-slate-500">
            {isEditMode ? 'Update savings circle details' : 'Set up a new savings circle'}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

          {/* Group Name */}
          <div>
            <label htmlFor="name" className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Group Name
            </label>
            <input
              id="name"
              type="text"
              placeholder="e.g. Gold Friends Chit Circle"
              className={`block w-full px-4 py-3 border rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target ${
                errors.name ? 'border-red-300 ring-2 ring-red-50' : 'border-slate-200'
              }`}
              {...register('name')}
              disabled={isSubmitting}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.name.message}
              </p>
            )}
          </div>

          {/* Monthly Contribution */}
          <div>
            <label htmlFor="monthly_amount" className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Monthly Contribution (per slot)
            </label>
            <div className="relative rounded-xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <IndianRupee size={16} />
              </div>
              <input
                id="monthly_amount"
                type="number"
                inputMode="numeric"
                placeholder="e.g. 5000"
                className={`block w-full pl-10 pr-4 py-3 border rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target ${
                  errors.monthly_amount ? 'border-red-300 ring-2 ring-red-50' : 'border-slate-200'
                }`}
                {...register('monthly_amount')}
                disabled={isSubmitting}
              />
            </div>
            {errors.monthly_amount && (
              <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.monthly_amount.message}
              </p>
            )}
          </div>

          {/* Duration */}
          <div>
            <label htmlFor="duration" className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Duration (months / total slots)
            </label>
            <input
              id="duration"
              type="number"
              inputMode="numeric"
              placeholder="e.g. 20"
              className={`block w-full px-4 py-3 border rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target ${
                errors.duration ? 'border-red-300 ring-2 ring-red-50' : 'border-slate-200'
              }`}
              {...register('duration')}
              disabled={isSubmitting}
            />
            {errors.duration && (
              <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.duration.message}
              </p>
            )}
          </div>

          {/* Commission Rate */}
          <div>
            <label htmlFor="commission_rate" className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Organiser Commission
            </label>
            <div className="relative rounded-xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Percent size={16} />
              </div>
              <input
                id="commission_rate"
                type="number"
                inputMode="decimal"
                step="0.5"
                placeholder="e.g. 5"
                className={`block w-full pl-10 pr-4 py-3 border rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target ${
                  errors.commission_rate ? 'border-red-300 ring-2 ring-red-50' : 'border-slate-200'
                }`}
                {...register('commission_rate')}
                disabled={isSubmitting}
              />
            </div>
            {errors.commission_rate && (
              <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.commission_rate.message}
              </p>
            )}
            {/* Live commission preview */}
            {watchedAmount > 0 && watchedDuration > 0 && watchedRate > 0 && (
              <div className="mt-2 p-3 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">
                  Monthly pool: <strong className="text-slate-700">{formatINR(totalPoolValue)}</strong>
                </span>
                <span className="text-xs font-bold text-brand-indigo">
                  You earn: {formatINR(monthlyCommission)}/mo
                </span>
              </div>
            )}
          </div>

          {/* Start Date */}
          <div>
            <label htmlFor="start_date" className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Start Date
            </label>
            <div className="relative rounded-xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Calendar size={16} />
              </div>
              <input
                id="start_date"
                type="date"
                className={`block w-full pl-10 pr-4 py-3 border rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target ${
                  errors.start_date ? 'border-red-300 ring-2 ring-red-50' : 'border-slate-200'
                }`}
                {...register('start_date')}
                disabled={isSubmitting}
              />
            </div>
            {errors.start_date && (
              <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.start_date.message}
              </p>
            )}
          </div>

          {/* Status (edit mode only) */}
          {isEditMode && (
            <div>
              <label htmlFor="status" className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Group Status
              </label>
              <select
                id="status"
                className="block w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target"
                {...register('status')}
                disabled={isSubmitting}
              >
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex-1 py-3.5 px-4 border border-slate-200 rounded-xl text-slate-500 font-bold hover:bg-slate-50 transition touch-target text-base"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-3.5 px-4 bg-brand-indigo hover:bg-brand-indigo-light text-white font-bold rounded-xl shadow-md transition active:scale-98 disabled:opacity-50 touch-target flex justify-center items-center text-base"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : isEditMode ? (
                'Update Group'
              ) : (
                'Create Group'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
