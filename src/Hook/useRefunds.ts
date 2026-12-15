import { useMutation, useQuery } from '@tanstack/react-query';
import { queryClient } from '@/library/provider/reactQuery';
import {
  addFundEntry,
  cancelRefund,
  findRefundableBookings,
  getBookingPolicy,
  getCancellationPolicy,
  getDoctorPolicy,
  getFundSummary,
  getPricing,
  getRefundSummary,
  listFundEntries,
  listRefunds,
  refundBooking,
  retryRefund,
  updatePricing,
} from '@/services/refund.service';

export const POLICY_KEY = 'cancellation-policy';

/** The public cancellation policy (numbers come from the server). */
export const useCancellationPolicy = () =>
  useQuery({ queryKey: [POLICY_KEY], queryFn: getCancellationPolicy, staleTime: 5 * 60_000 });

/** How doctors are paid: only for signed-in doctors and admins. */
export const useDoctorPolicy = (enabled = true) =>
  useQuery({ queryKey: [POLICY_KEY, 'doctors'], queryFn: getDoctorPolicy, enabled, staleTime: 5 * 60_000 });

/** What can still change on a booking, and what cancelling now would refund. */
export const useBookingPolicy = (bookingId: string | undefined, enabled = true) =>
  useQuery({
    queryKey: ['booking-policy', bookingId],
    queryFn: () => getBookingPolicy(bookingId!),
    enabled: Boolean(bookingId) && enabled,
    staleTime: 15_000,
    refetchInterval: enabled ? 60_000 : false,
  });

// ── Admin ───────────────────────────────────────────────────────────────

const ADMIN = 'admin-refunds';
const refreshAdmin = () => queryClient.invalidateQueries({ queryKey: [ADMIN] });

export const useRefundSummary = () => useQuery({ queryKey: [ADMIN, 'summary'], queryFn: getRefundSummary, staleTime: 15_000 });
export const useRefundList = (status: string, page: number) =>
  useQuery({ queryKey: [ADMIN, 'list', status, page], queryFn: () => listRefunds({ status: status || undefined, page }), staleTime: 15_000, placeholderData: (p) => p });
export const useRefundableBookings = (q: string) =>
  useQuery({ queryKey: [ADMIN, 'bookings', q], queryFn: () => findRefundableBookings(q), enabled: q.trim().length >= 2, staleTime: 10_000 });
export const useFundSummary = () => useQuery({ queryKey: [ADMIN, 'fund'], queryFn: getFundSummary, staleTime: 15_000 });
export const useFundEntries = (type: string, page: number) =>
  useQuery({ queryKey: [ADMIN, 'fund-entries', type, page], queryFn: () => listFundEntries({ type: type || undefined, page }), staleTime: 15_000, placeholderData: (p) => p });
export const usePricing = () => useQuery({ queryKey: [ADMIN, 'pricing'], queryFn: getPricing, staleTime: 30_000 });

export const useRefundBooking = () => useMutation({ mutationFn: refundBooking, onSettled: refreshAdmin });
export const useRetryRefund = () => useMutation({ mutationFn: retryRefund, onSettled: refreshAdmin });
export const useCancelRefund = () => useMutation({ mutationFn: cancelRefund, onSettled: refreshAdmin });
export const useAddFundEntry = () => useMutation({ mutationFn: addFundEntry, onSettled: refreshAdmin });
export const useUpdatePricing = () =>
  useMutation({
    mutationFn: updatePricing,
    onSettled: () => {
      refreshAdmin();
      // Doctor prices shown on the site change with the fee.
      queryClient.invalidateQueries();
    },
  });
