import { useMutation, useQuery } from '@tanstack/react-query';
import { queryClient } from '@/library/provider/reactQuery';
import {
  getAdminPayout,
  getAdminPayouts,
  getAdminPayoutSummary,
  getEarnings,
  getEarningsRange,
  getEarningsSummary,
  type EarningsRange,
  getMyPayoutAccount,
  getMyPayouts,
  markPayoutPaid,
  runPayoutCycle,
  saveMyPayoutAccount,
} from '@/services/payout.service';

const KEY = {
  summary: ['earnings-summary'],
  earnings: (page: number) => ['earnings', page],
  payouts: ['my-payouts'],
  account: ['payout-account'],
  admin: ['admin-payouts'],
};

// ── Doctor ──
export const useEarningsRange = (range: EarningsRange) =>
  useQuery({ queryKey: ['payouts', 'range', range], queryFn: () => getEarningsRange(range), staleTime: 30_000, placeholderData: (prev) => prev });

export const useEarningsSummary = () => useQuery({ queryKey: KEY.summary, queryFn: getEarningsSummary, staleTime: 30_000, refetchOnWindowFocus: true });
export const useEarnings = (page: number) => useQuery({ queryKey: KEY.earnings(page), queryFn: () => getEarnings(page), staleTime: 30_000, placeholderData: (prev) => prev });
export const useMyPayouts = () => useQuery({ queryKey: KEY.payouts, queryFn: getMyPayouts, staleTime: 60_000 });
export const useMyPayoutAccount = () => useQuery({ queryKey: KEY.account, queryFn: getMyPayoutAccount, staleTime: 60_000 });
export const useSavePayoutAccount = () =>
  useMutation({
    mutationFn: saveMyPayoutAccount,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY.account }),
  });

// ── Admin ──
export const useAdminPayoutSummary = () => useQuery({ queryKey: [...KEY.admin, 'summary'], queryFn: getAdminPayoutSummary, staleTime: 15_000 });
export const useAdminPayouts = (params: { period?: string; status?: string }, enabled = true) =>
  useQuery({ queryKey: [...KEY.admin, 'list', params], queryFn: () => getAdminPayouts(params), enabled, staleTime: 15_000 });
export const useAdminPayout = (id: string | null) =>
  useQuery({ queryKey: [...KEY.admin, 'detail', id], queryFn: () => getAdminPayout(id!), enabled: Boolean(id) });
export const useMarkPayoutPaid = () =>
  useMutation({ mutationFn: markPayoutPaid, onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY.admin }) });
export const useRunPayoutCycle = () =>
  useMutation({ mutationFn: runPayoutCycle, onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY.admin }) });
