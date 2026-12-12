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

export const useCancelAppointment = (doctorId?: string) =>
  useMutation({
    mutationFn: cancelAppointment,
    onSettled: () => refreshAfterChange(doctorId),
  });
