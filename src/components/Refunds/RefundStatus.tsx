'use client';

import { CheckCircle2, CircleDashed, RotateCcw, XCircle, AlertTriangle } from 'lucide-react';
import type { AppointmentRefund } from '@/types/doctors.ds';
import { money, REFUND_STATUS_LABEL } from '@/services/refund.service';
import { Ripple } from '../ui/magic/Ripple';

const STYLE: Record<AppointmentRefund['status'], { cls: string; Icon: typeof CheckCircle2; ring: string }> = {
  pending: { cls: 'bg-sky-50 text-sky-700 ring-sky-200', Icon: CircleDashed, ring: 'rgb(14 165 233)' },
  processing: { cls: 'bg-sky-50 text-sky-700 ring-sky-200', Icon: RotateCcw, ring: 'rgb(14 165 233)' },
  succeeded: { cls: 'bg-primary-50 text-primary-700 ring-primary-200', Icon: CheckCircle2, ring: 'rgb(16 155 143)' },
  failed: { cls: 'bg-amber-50 text-amber-800 ring-amber-200', Icon: AlertTriangle, ring: 'rgb(245 158 11)' },
  cancelled: { cls: 'bg-slate-100 text-slate-600 ring-slate-200', Icon: XCircle, ring: 'rgb(100 116 139)' },
};

/**
 * A booking's refund as a small pill: "Refunded $55.00 · 100%". In-progress
 * refunds get a soft ripple (Magic UI "Ripple") behind the icon.
 * `forDoctor` hides the amount (doctors see the share, not what was paid).
 */
export function RefundPill({ refund, forDoctor = false }: { refund: AppointmentRefund; forDoctor?: boolean }) {
  if (!refund || refund.percent === 0) {
    return forDoctor ? null : <span className='inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600'>No refund</span>;
  }
  const s = STYLE[refund.status] ?? STYLE.pending;
  const moving = refund.status === 'pending' || refund.status === 'processing';
  const label = refund.status === 'failed' && !forDoctor ? 'Refund delayed' : REFUND_STATUS_LABEL[refund.status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${s.cls}`}>
      <span className='relative grid h-4 w-4 place-items-center'>
        {moving && <Ripple size={10} rings={2} color={s.ring} />}
        <s.Icon size={13} className={`relative ${moving ? 'motion-safe:animate-spin [animation-duration:2.5s]' : ''}`} aria-hidden />
      </span>
      {label}
      {!forDoctor && refund.amount !== undefined && refund.currency ? ` ${money(refund.amount, refund.currency)}` : ''}
      <span className='font-normal opacity-75'>· {refund.percent}%</span>
    </span>
  );
}

/** One line explaining the refund to the patient, for booking details. */
export const refundSentence = (r: AppointmentRefund) => {
  if (r.percent === 0) return 'This cancellation was not refunded.';
  const amount = r.amount !== undefined && r.currency ? money(r.amount, r.currency) : `${r.percent}%`;
  switch (r.status) {
    case 'succeeded':
      return `${amount} has been sent back to the card or account you paid with. Banks usually show it within 5–10 business days.`;
    case 'failed':
      return `Your refund of ${amount} is taking longer than usual. We're retrying it automatically, and our team has been told.`;
    case 'cancelled':
      return 'Our team has contacted you about this refund.';
    default:
      return `Your refund of ${amount} is on its way to the card or account you paid with.`;
  }
};
