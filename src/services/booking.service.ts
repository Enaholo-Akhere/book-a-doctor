import { api } from "@/library/api/axios";

export const stripeBookingHandler = async ({ doctorId, start, timezone }: { doctorId: string; start: string; timezone: string }) => {
    const { data } = await api.post(`/bookings/checkout-session/${doctorId}`, { start, timezone });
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

export const flutterwaveBookingHandler = async ({ amount, name, email, doctorId, start, timezone }: { doctorId: string; amount: number, name: string, email: string, start: string, timezone: string }) => {
    const { data } = await api.post(`/bookings/flutterwave/${doctorId}`, { amount, email, name, start, timezone });
    return data.data;
};
