import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dbService } from '../services/dbService';
import type { GroupCycle } from '../types';

export function useGetGroupCycles(groupId: string | undefined) {
  return useQuery({
    queryKey: ['group-cycles', groupId],
    queryFn: () => {
      if (!groupId) return Promise.resolve([]);
      return dbService.getGroupCycles(groupId);
    },
    enabled: !!groupId,
  });
}

export function useRecordAuction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (cycle: Omit<GroupCycle, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>) =>
      dbService.createOrUpdateGroupCycle(cycle),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['group-cycles', variables.group_id] });
      queryClient.invalidateQueries({ queryKey: ['recent-activity'] });
    },
  });
}

export function useDeleteAuction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: string; groupId: string }) =>
      dbService.deleteGroupCycle(variables.id),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['group-cycles', variables.groupId] });
      queryClient.invalidateQueries({ queryKey: ['recent-activity'] });
    },
  });
}
