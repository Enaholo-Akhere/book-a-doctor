import { Suspense } from 'react';
import type { Metadata } from 'next';
import { NO_INDEX } from '@/constants/site';
import Unsubscribe from '@/views/Unsubscribe';

export const metadata: Metadata = { title: 'Email preferences', robots: NO_INDEX };

export default function Page() {
  return (
    <Suspense>
      <Unsubscribe />
    </Suspense>
  );
}
