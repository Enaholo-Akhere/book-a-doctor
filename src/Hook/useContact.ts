import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getContactMessages, sendContactMessage, updateContactMessage, type ContactStatus } from '@/services/contact.service';

export const useSendContactMessage = () => useMutation({ mutationFn: sendContactMessage });

const INBOX_KEY = 'admin-contact-messages';

export const useContactMessages = (params: { status?: ContactStatus | ''; q?: string; page?: number }) =>
  useQuery({ queryKey: [INBOX_KEY, params], queryFn: () => getContactMessages(params), placeholderData: keepPreviousData, refetchInterval: 60_000 });

export const useUpdateContactMessage = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: updateContactMessage, onSettled: () => qc.invalidateQueries({ queryKey: [INBOX_KEY] }) });
};
