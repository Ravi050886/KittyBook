import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dbService } from '../services/dbService';
import type { Member } from '../types';

export function useGetMembers() {
  return useQuery({
    queryKey: ['members'],
    queryFn: () => dbService.getMembers(),
  });
}

export function useCreateMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (member: Omit<Member, 'id' | 'organiser_id' | 'created_at' | 'updated_at' | 'deleted_at'>) =>
      dbService.createMember(member),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
    },
  });
}

export function useUpdateMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      member,
    }: {
      id: string;
      member: Partial<Omit<Member, 'id' | 'organiser_id' | 'created_at' | 'updated_at' | 'deleted_at'>>;
    }) => dbService.updateMember(id, member),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['group-members'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
    },
  });
}

export function useDeleteMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => dbService.deleteMember(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['group-members'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
    },
  });
}

export function useGetGroupMembers(groupId: string | undefined) {
  return useQuery({
    queryKey: ['group-members', groupId],
    queryFn: () => {
      if (!groupId) return Promise.resolve([]);
      return dbService.getGroupMembers(groupId);
    },
    enabled: !!groupId,
  });
}

export function useAddMemberToGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, memberId }: { groupId: string; memberId: string }) =>
      dbService.addMemberToGroup(groupId, memberId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['group-members', variables.groupId] });
    },
  });
}

export function useRemoveSlotFromGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slotId, groupId: _groupId }: { slotId: string; groupId: string }) =>
      dbService.removeSlotFromGroup(slotId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['group-members', variables.groupId] });
    },
  });
}
