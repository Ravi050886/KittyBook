import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dbService } from '../services/dbService';
import type { Group } from '../types';

export function useGetGroups() {
  return useQuery({
    queryKey: ['groups'],
    queryFn: () => dbService.getGroups(),
  });
}

export function useGetGroup(id: string | undefined) {
  return useQuery({
    queryKey: ['group', id],
    queryFn: () => {
      if (!id) return Promise.resolve(null);
      return dbService.getGroup(id);
    },
    enabled: !!id,
  });
}

export function useCreateGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (group: Omit<Group, 'id' | 'organiser_id' | 'created_at' | 'updated_at' | 'deleted_at'>) =>
      dbService.createGroup(group),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
    },
  });
}

export function useUpdateGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, group }: { id: string; group: Partial<Omit<Group, 'id' | 'organiser_id' | 'created_at' | 'updated_at' | 'deleted_at'>> }) =>
      dbService.updateGroup(id, group),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['group', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
    },
  });
}

export function useDeleteGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => dbService.deleteGroup(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['group', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
    },
  });
}

export function useGetDashboardMetrics() {
  return useQuery({
    queryKey: ['dashboard-metrics'],
    queryFn: () => dbService.getDashboardMetrics(),
  });
}

export function useGetRecentActivity() {
  return useQuery({
    queryKey: ['recent-activity'],
    queryFn: () => dbService.getRecentActivity(),
  });
}
