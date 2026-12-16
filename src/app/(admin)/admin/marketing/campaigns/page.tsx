import type { Metadata } from 'next';
import { NO_INDEX } from '@/constants/site';
import Campaigns from '@/views/admin/marketing/Campaigns';

export const metadata: Metadata = { title: 'Campaigns', robots: NO_INDEX };

export default function Page() {
  return <Campaigns />;
}
