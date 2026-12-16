import type { Metadata } from 'next';
import { NO_INDEX } from '@/constants/site';
import CampaignDetail from '@/views/admin/marketing/CampaignDetail';

export const metadata: Metadata = { title: 'Campaign', robots: NO_INDEX };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CampaignDetail id={id} />;
}
