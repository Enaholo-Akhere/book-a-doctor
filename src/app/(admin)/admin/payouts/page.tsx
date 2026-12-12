import type { Metadata } from 'next';
import { NO_INDEX } from '@/constants/site';
import AdminPayouts from '@/views/admin/AdminPayouts';

export const metadata: Metadata = { title: 'Payouts', robots: NO_INDEX };

export default function Page() {
  return <AdminPayouts />;
}
