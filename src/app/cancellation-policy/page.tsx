import { Suspense } from 'react';
import { pageMetadata } from '@/constants/site';
import CancellationPolicy from '@/views/CancellationPolicy';

export const metadata = pageMetadata({
  title: 'Cancellation and Refund Policy',
  description:
    'Cancel 24 hours or more before your appointment for a full refund; later cancellations get part of the payment back. If your doctor cancels, you always get 100% back.',
  path: '/cancellation-policy',
});

export default function Page() {
  return (
    <Suspense>
      <CancellationPolicy />
    </Suspense>
  );
}
