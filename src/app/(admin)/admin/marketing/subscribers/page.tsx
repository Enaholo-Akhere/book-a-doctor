import { Suspense } from 'react';
import type { Metadata } from 'next';
import { NO_INDEX } from '@/constants/site';
import Subscribers from '@/views/admin/marketing/Subscribers';

export const metadata: Metadata = { title: 'Subscribers', robots: NO_INDEX };

export default function Page() {
  return (
    <Suspense>
      <Subscribers />
    </Suspense>
  );
}
