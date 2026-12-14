import type { Metadata } from 'next';
import { NO_INDEX } from '@/constants/site';
import AdminRefunds from '@/views/admin/AdminRefunds';

export const metadata: Metadata = { title: 'Refunds', robots: NO_INDEX };

export default function Page() {
  return <AdminRefunds />;
}
