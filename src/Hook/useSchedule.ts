import { useMutation, useQuery } from '@tanstack/react-query';
import { queryClient } from '@/library/provider/reactQuery';
import { QUERY_KEYS } from '@/constants/queryKeys';
import {
  cancelAppointment,
  getAvailability,
  getChangePolicy,
  rescheduleAppointment,
} from '@/services/schedule.service';

export const AVAILABILITY_KEY = 'doctor-availability';

/** Free slots for a doctor. Refreshes every minute so stale times disappear while the patient decides. */
export const useAvailability = (doctorId: string | undefined, enabled = true) =>
  useQuery({
    queryKey: [AVAILABILITY_KEY, doctorId],
    queryFn: () => getAvailability(doctorId!),
    enabled: Boolean(doctorId) && enabled,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });

export const useChangePolicy = (bookingId: string | undefined, enabled = true) =>
  useQuery({
    queryKey: ['booking-policy', bookingId],
    queryFn: () => getChangePolicy(bookingId!),
    enabled: Boolean(bookingId) && enabled,
    staleTime: 30_000,
  });

const refreshAfterChange = (doctorId?: string) => {
  queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.ME] });
  queryClient.invalidateQueries({ queryKey: ['booking-policy'] });
  if (doctorId) queryClient.invalidateQueries({ queryKey: [AVAILABILITY_KEY, doctorId] });
};

export const useReschedule = (doctorId?: string) =>
  useMutation({
    mutationFn: rescheduleAppointment,
    onSettled: () => refreshAfterChange(doctorId),
  });

/**
 * Cancel a booking. On success the lists are not refreshed straight away:
 * the dialog shows the refund first and calls `refresh` when it closes
 * (refreshing at once would unmount the card, and the dialog with it).
 */
export const useCancelAppointment = (doctorId?: string) => {
  const m = useMutation({
    mutationFn: cancelAppointment,
    onError: () => refreshAfterChange(doctorId),
  });
  return { ...m, refresh: () => refreshAfterChange(doctorId) };
};
