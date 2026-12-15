import type { Metadata } from 'next';
import { NO_INDEX } from '@/constants/site';
import AdminInbox from '@/views/admin/AdminInbox';

export const metadata: Metadata = { title: 'Inbox', robots: NO_INDEX };

export default function Page() {
  return <AdminInbox />;
}
