import { useAuthStore } from '@/store/authStore';
import { useAmount } from '@/Hook/useAmount';
import type { appointments } from '@/types/doctors.ds';

/**
 * The price a patient paid for a booking, in the currency they paid in
 * (e.g. ₦82,500 for a Flutterwave payment). Older bookings without payment
 * details fall back to the price converted into the viewer's currency.
 */
export const usePaidPrice = (appointment: appointments) => {
  const geolocation = useAuthStore((s) => s.geolocation);
  const detail = appointment.paymentDetail;
  const { price } = useAmount(detail?.baseAmount ?? Number(appointment.ticketPrice));
  if (detail?.amountPaid && detail.customerCurrency) return { amount: detail.amountPaid, currency: detail.customerCurrency };
  return { amount: price, currency: geolocation?.currency ?? 'USD' };
};
