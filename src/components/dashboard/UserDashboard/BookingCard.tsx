import { Calendar, ShieldCheck, CheckCircle, ArrowRight, Clock, AlertCircle } from 'lucide-react';
import AppointmentActions from '@/components/Scheduling/AppointmentActions';
import { appointmentPhase, clock, relativeTime, shortDay } from '@/utils/appointmentTime';
import { appointments } from '@/types/doctors.ds';
import { formatDate } from '@/utils/formatDate';
import { useAmount } from '@/Hook/useAmount';
import { formatCurrency } from '@/utils/formartCurrency';
import { statusLabel } from '../shared/status';

interface BookingCardProps {
  appointment: appointments;
  onViewDetails: (str: string) => void;
  setBookingDetails: (appointment: appointments) => void;
}

const STATUS_STYLES: Record<string, string> = {
  approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border border-amber-200',
  cancelled: 'bg-red-50 text-red-700 border border-red-200',
};

function AvatarImage({
  src,
  alt,
  size = 44,
  initials,
}: {
  src: string;
  alt: string;
  size?: number;
  initials: string;
}) {
  return (
    <div
      className='relative flex-shrink-0 rounded-full overflow-hidden bg-blue-50 flex items-center justify-center'
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt={alt}
        className='w-full h-full object-cover'
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = 'none';
          (
            (e.target as HTMLImageElement).nextElementSibling as HTMLElement
          ).style.display = 'flex';
        }}
      />
      <span className='absolute inset-0 hidden items-center justify-center text-blue-600 font-medium text-sm'>
        {initials}
      </span>
    </div>
  );
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function BookingCard({
  appointment,
  onViewDetails,
  setBookingDetails,
}: BookingCardProps) {
  const { doctor, isPaid, paymentDetail, createdAt, status } = appointment;

  const handleBookingDetails = () => {
    onViewDetails('details');
    setBookingDetails(appointment);
  };

  // useAmount converts a USD amount into the viewer's currency, so give it the
  // USD base price (amountPaid is already in the payer's currency, and Stripe
  // bookings made before this change have no paymentDetail at all).
  const { price } = useAmount(paymentDetail?.baseAmount ?? Number(appointment.ticketPrice));
  const phase = appointmentPhase(appointment);
  const start = appointment.appointmentStart;

  return (
    <div className='bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all duration-200 p-5'>
      {/* Doctor row */}
      <div className='flex items-center gap-3 mb-4'>
        <AvatarImage
          src={doctor.photo.imageUrl}
          alt={doctor.name}
          size={48}
          initials={getInitials(doctor.name)}
        />
        <div className='flex-1 min-w-0'>
          <p className='font-semibold text-slate-900 text-[15px] truncate'>
            {doctor.name}
          </p>
          <p className='text-xs text-slate-500 capitalize mt-0.5'>
            {doctor.specialization}
          </p>
        </div>
        <div className='flex flex-col items-end gap-1.5'>
          <span
            className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_STYLES[status]}`}
          >
            {status === 'approved' && <CheckCircle size={11} />}
            {statusLabel(status)}
          </span>
          {isPaid && (
            <span className='inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200'>
              <ShieldCheck size={11} />
              Paid
            </span>
          )}
        </div>
      </div>

      <div className='h-px bg-slate-100 mb-4' />

      {/* When */}
      {start && phase !== 'unscheduled' ? (
        <div className={`mb-4 flex items-center gap-3 rounded-xl px-3 py-2.5 ${phase === 'cancelled' || phase === 'past' ? 'bg-slate-50' : 'bg-primaryColor/5'}`}>
          <div className='grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-white text-center shadow-sm'>
            <span className='text-[10px] font-semibold uppercase text-primaryColor'>{new Date(start).toLocaleDateString(undefined, { month: 'short' })}</span>
            <span className='-mt-1 text-base font-bold text-headingColor'>{new Date(start).getDate()}</span>
          </div>
          <div className='min-w-0'>
            <p className={`text-sm font-semibold ${phase === 'cancelled' ? 'text-slate-400 line-through' : 'text-headingColor'}`}>
              {shortDay(start)}, {clock(start)}
            </p>
            <p className='flex items-center gap-1 text-xs text-slate-500'>
              <Clock size={12} />
              {phase === 'cancelled' ? 'Cancelled' : phase === 'past' ? 'Completed' : phase === 'live' ? 'Happening now' : relativeTime(start)}
            </p>
          </div>
        </div>
      ) : phase === 'unscheduled' ? (
        <div className='mb-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-800'>
          <AlertCircle size={16} className='mt-0.5 shrink-0' />
          <span>
            <strong className='font-semibold'>No time chosen yet.</strong> Pick a time for this paid consultation.
          </span>
        </div>
      ) : null}

      {/* Price + booked on */}
      <div className='flex items-center justify-between mb-4'>
        <div>
          <p className='text-[11px] font-medium text-slate-400 uppercase tracking-widest mb-0.5'>
            Fee
          </p>
          <p className='text-xl font-semibold text-slate-900'>
            {formatCurrency(price, paymentDetail?.customerCurrency ?? 'USD')}
          </p>
        </div>
        <div className='text-right'>
          <p className='text-[11px] font-medium text-slate-400 uppercase tracking-widest mb-0.5'>
            Booked on
          </p>
          <div className='flex items-center gap-1.5 text-slate-500 text-sm justify-end'>
            <Calendar size={13} />
            <span>{formatDate({ date: createdAt })}</span>
          </div>
        </div>
      </div>

      <div className='mb-3'>
        <AppointmentActions appointment={appointment} />
      </div>

      {/* CTA */}
      <button
        onClick={handleBookingDetails}
        className='w-full cursor-pointer flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98] transition-all duration-150'
      >
        View booking details
        <ArrowRight size={15} />
      </button>
    </div>
  );
}
