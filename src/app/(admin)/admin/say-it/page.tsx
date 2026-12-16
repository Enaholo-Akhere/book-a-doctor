import type { Metadata } from 'next';
import { NO_INDEX } from '@/constants/site';
import SayItReports from '@/views/admin/SayItReports';

export const metadata: Metadata = { title: 'Say It reports', robots: NO_INDEX };

export default function Page() {
  return <SayItReports />;
}
