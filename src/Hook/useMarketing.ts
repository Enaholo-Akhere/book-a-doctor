import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as m from '@/services/marketing.service';

const K = {
  stats: ['marketing', 'stats'],
  tags: ['marketing', 'tags'],
  subs: ['marketing', 'subscribers'],
  campaigns: ['marketing', 'campaigns'],
  campaign: (id: string) => ['marketing', 'campaign', id],
  recipients: (id: string) => ['marketing', 'recipients', id],
};

/** Anything that changes the list refreshes every marketing view. */
const useInvalidate = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['marketing'] });
};

export const useMarketingStats = () => useQuery({ queryKey: K.stats, queryFn: m.getMarketingStats, refetchInterval: 60_000 });
export const useMarketingTags = () => useQuery({ queryKey: K.tags, queryFn: m.getTags, staleTime: 30_000 });

export const useSubscribers = (f: m.SubscriberFilter & { page?: number }) =>
  useQuery({ queryKey: [...K.subs, f], queryFn: () => m.getSubscribers(f), placeholderData: keepPreviousData });

const useMarketingMutation = <A, R>(fn: (a: A) => Promise<R>) => {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: fn, onSuccess: () => invalidate() });
};

export const useAddSubscriber = () => useMarketingMutation(m.addSubscriber);
export const useImportSubscribers = () => useMarketingMutation(m.importSubscribers);
export const useUpdateSubscriber = () => useMarketingMutation(m.updateSubscriber);
export const useDeleteSubscriber = () => useMarketingMutation(m.deleteSubscriber);
export const useBulkSubscribers = () => useMarketingMutation(m.bulkSubscribers);

export const useCampaigns = (p: { status?: m.CampaignStatus | ''; page?: number }) =>
  useQuery({ queryKey: [...K.campaigns, p], queryFn: () => m.getCampaigns(p), placeholderData: keepPreviousData, refetchInterval: 30_000 });

/** While a campaign is sending, its numbers refresh every 10 seconds. */
export const useCampaign = (id: string) =>
  useQuery({
    queryKey: K.campaign(id),
    queryFn: () => m.getCampaign(id),
    refetchInterval: (q) => (q.state.data?.status === 'sending' || q.state.data?.status === 'scheduled' ? 10_000 : false),
  });

export const useRecipients = (p: { id: string; filter?: m.RecipientFilter; q?: string; page?: number }) =>
  useQuery({ queryKey: [...K.recipients(p.id), p], queryFn: () => m.getRecipients(p), placeholderData: keepPreviousData });

export const useCreateCampaign = () => useMarketingMutation(m.createCampaign);
export const useUpdateCampaign = () => useMarketingMutation(m.updateCampaign);
export const useDeleteCampaign = () => useMarketingMutation(m.deleteCampaign);
export const useDuplicateCampaign = () => useMarketingMutation(m.duplicateCampaign);
export const useScheduleCampaign = () => useMarketingMutation(m.scheduleCampaign);
export const useCancelCampaign = () => useMarketingMutation(m.cancelCampaign);
export const useTestCampaign = () => useMutation({ mutationFn: m.testCampaign });
export const usePreviewCampaign = () => useMutation({ mutationFn: m.previewCampaign });

export const useAudienceCount = (segment: m.Segment, enabled = true) =>
  useQuery({ queryKey: ['marketing', 'audience', segment], queryFn: () => m.getAudienceCount(segment), enabled, placeholderData: keepPreviousData });
