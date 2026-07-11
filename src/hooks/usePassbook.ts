import { useQuery } from '@tanstack/react-query';
import { dbService } from '../services/dbService';

export function useGetMemberPassbook(token: string | undefined) {
  return useQuery({
    queryKey: ['member-passbook', token],
    queryFn: () => {
      if (!token) return Promise.resolve(null);
      return dbService.getMemberPassbook(token);
    },
    enabled: !!token,
  });
}
