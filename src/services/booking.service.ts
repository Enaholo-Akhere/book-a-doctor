import { api } from "@/library/api/axios";

/** `policyVersion`: the cancellation policy the patient agreed to. The server works out the price. */
export const stripeBookingHandler = async ({ doctorId, start, timezone, policyVersion }: { doctorId: string; start: string; timezone: string; policyVersion: string }) => {
    const { data } = await api.post(`/bookings/checkout-session/${doctorId}`, { start, timezone, policyVersion });
    return data;
};

export const getBookingBySessionStripe = async (sessionId: string) => {
    const { data } = await api.get(
        `/bookings/session/${sessionId}`,
    );
    return data.booking;
};

export const getBookingByTransactionFlutterwave = async (transactionId: string, doctorId: string) => {
    if (transactionId) {
        const { data } = await api.get(
            `/bookings/flutterwave/verify/${doctorId}/?transactionId=${transactionId}`,
        );
        return data.data;
    }

};

export const flutterwaveBookingHandler = async ({ doctorId, start, timezone, policyVersion }: { doctorId: string; start: string; timezone: string; policyVersion: string }) => {
    const { data } = await api.post(`/bookings/flutterwave/${doctorId}`, { start, timezone, policyVersion });
    return data.data;
};

/** Whether CareConnect is taking booking payments right now. */
export const getBookingPaymentsStatus = async (): Promise<{ paused: boolean; message: string }> => {
    const { data } = await api.get('/bookings/payments-status');
    return data;
};
