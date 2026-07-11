import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dbService } from '../services/dbService';
import type { CyclePayment, PaymentStatus } from '../types';

export function useGetGroupPayments(groupId: string | undefined) {
  return useQuery({
    queryKey: ['group-payments', groupId],
    queryFn: () => {
      if (!groupId) return Promise.resolve([]);
      return dbService.getGroupPayments(groupId);
    },
    enabled: !!groupId,
  });
}

export function useUpdatePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payment: Omit<CyclePayment, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>) =>
      dbService.updatePayment(payment),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['group-payments', variables.group_id] });
      queryClient.invalidateQueries({ queryKey: ['recent-activity'] });
    },
  });
}

export function useBulkMarkPayments() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: {
      groupId: string;
      cycleNumber: number;
      slotIds: string[];
      amount: number;
      status: PaymentStatus;
    }) =>
      dbService.bulkMarkPayments(
        variables.groupId,
        variables.cycleNumber,
        variables.slotIds,
        variables.amount,
        variables.status
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['group-payments', variables.groupId] });
      queryClient.invalidateQueries({ queryKey: ['recent-activity'] });
    },
  });
}
