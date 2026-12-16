import type { Metadata } from 'next';
import { NO_INDEX } from '@/constants/site';
import MarketingOverview from '@/views/admin/marketing/MarketingOverview';

export const metadata: Metadata = { title: 'Email marketing', robots: NO_INDEX };

export default function Page() {
  return <MarketingOverview />;
}
