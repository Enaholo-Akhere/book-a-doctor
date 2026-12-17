import { flutterwaveBookingHandler, getBookingBySessionStripe, getBookingPaymentsStatus, getBookingByTransactionFlutterwave, stripeBookingHandler } from "@/services/booking.service";
import { useMutation, useQuery } from "@tanstack/react-query";

export const useBookingsStripe = () => {
    return useMutation({
        mutationFn: stripeBookingHandler,
    });
};

export const useBookingSessionStripe = (sessionId: string | null) => {
    return useQuery({
        queryKey: ['booking-session', sessionId],
        queryFn: () => getBookingBySessionStripe(sessionId!),
        enabled: !!sessionId, // only fetch if sessionId exists
        retry: 1,
        staleTime: 1000 * 60 * 5, // 5 minutes
    });
};

export const useBookingTransactionFlutterwave = (transactionId: string, doctorId: string) => {
    return useQuery({
        queryKey: ['booking-transaction-flw', transactionId, doctorId],
        queryFn: () => getBookingByTransactionFlutterwave(transactionId, doctorId),
        enabled: !!transactionId, // only fetch if transactionId exists
        staleTime: 1000 * 60 * 5, // 5 minutes
    });
};


export const useBookingsFlutterwave = () => {
    return useMutation({
        mutationFn: flutterwaveBookingHandler,
    });
};
export const useBookingPaymentsStatus = () =>
    useQuery({
        queryKey: ['booking-payments-status'],
        queryFn: getBookingPaymentsStatus,
        staleTime: 1000 * 60,
    });
