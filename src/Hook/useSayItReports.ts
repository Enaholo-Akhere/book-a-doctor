import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { actOnSayItReport, getSayItPayments, getSayItReports } from '@/services/sayit.service';

export const useSayItReports = (p: { page: number; reviewed: boolean }) =>
  useQuery({ queryKey: ['sayit', 'reports', p], queryFn: () => getSayItReports(p), placeholderData: keepPreviousData, refetchInterval: 60_000 });

export const useActOnSayItReport = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: actOnSayItReport, onSuccess: () => qc.invalidateQueries({ queryKey: ['sayit'] }) });
};

export const useSayItPayments = (page: number, enabled = true) =>
  useQuery({ queryKey: ['sayit', 'payments', page], queryFn: () => getSayItPayments(page), placeholderData: keepPreviousData, enabled });
