'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2, MailX, MailCheck } from 'lucide-react';
import { BlurFade } from '@/components/ui/magic/BlurFade';
import { DotPattern } from '@/components/ui/magic/DotPattern';
import { primaryBtn, secondaryBtn } from '@/components/dashboard/shared/ui';
import { getUnsubscribeInfo, resubscribe, unsubscribe } from '@/services/marketing.service';
import { handleAxiosError } from '@/utils/axiosError';

const REASONS = ['Too many emails', 'Not relevant to me', "I never signed up", 'Other'];
const TOKEN = /^[a-f\d]{32,96}$/i;

/** Where the unsubscribe link in every marketing email lands. No sign-in needed: the link's token is the proof. */
const Unsubscribe = () => {
  const params = useSearchParams();
  const token = params?.get('t') ?? '';
  const sendId = params?.get('c') ?? '';
  const valid = TOKEN.test(token);
  const [reason, setReason] = useState('');

  const info = useQuery({ queryKey: ['unsubscribe', token], queryFn: () => getUnsubscribeInfo(token), enabled: valid, retry: false });
  const leave = useMutation({ mutationFn: () => unsubscribe({ token, reason: reason || undefined, c: sendId }) });
  const back = useMutation({ mutationFn: () => resubscribe(token) });

  const status = back.data?.status ?? leave.data?.status ?? info.data?.status;
  const email = info.data?.email;
  const out = status === 'unsubscribed' || status === 'bounced' || status === 'complained';
  const error = !valid ? 'This link is incomplete. Use the unsubscribe link from the bottom of the email.' : info.isError ? handleAxiosError(info.error) : null;

  return (
    <section className='relative flex min-h-[70vh] items-center justify-center overflow-hidden px-4 py-16'>
      <DotPattern className='absolute inset-0 -z-10 text-primary-200 [mask-image:radial-gradient(420px_circle_at_center,white,transparent)]' />
      <BlurFade className='w-full max-w-md'>
        <div className='rounded-[28px] bg-white p-7 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04),0_16px_40px_rgba(16,24,40,0.08)] sm:p-9'>
          {error ? (
            <>
              <MailX className='mx-auto mb-4 text-slate-400' size={40} />
              <h1 className='text-2xl font-semibold text-headingColor'>We couldn&apos;t open your preferences</h1>
              <p className='mt-2 text-slate-600'>{error}</p>
            </>
          ) : info.isLoading ? (
            <div className='space-y-3' aria-busy='true'>
              <div className='mx-auto h-10 w-10 animate-pulse rounded-full bg-slate-100' />
              <div className='mx-auto h-6 w-48 animate-pulse rounded bg-slate-100' />
              <div className='mx-auto h-4 w-64 animate-pulse rounded bg-slate-100' />
            </div>
          ) : out ? (
            <>
              <CheckCircle2 className='mx-auto mb-4 text-primaryColor' size={44} />
              <h1 className='text-2xl font-semibold text-headingColor'>You&apos;re unsubscribed</h1>
              <p className='mt-2 text-slate-600'>
                <strong className='text-headingColor'>{email}</strong> won&apos;t get CareConnect marketing emails any more. You&apos;ll still get emails about your
                account and appointments.
              </p>
              {status === 'unsubscribed' && (
                <button type='button' onClick={() => back.mutate()} disabled={back.isPending} className={`${secondaryBtn} mt-6`}>
                  <MailCheck size={16} /> {back.isPending ? 'One moment…' : 'Unsubscribed by mistake? Resubscribe'}
                </button>
              )}
              {back.isError && <p className='mt-3 text-sm text-red-700'>{handleAxiosError(back.error)}</p>}
            </>
          ) : (
            <>
              <MailX className='mx-auto mb-4 text-primaryColor' size={40} />
              <h1 className='text-2xl font-semibold text-headingColor'>{back.isSuccess ? 'Welcome back' : 'Unsubscribe from CareConnect emails?'}</h1>
              <p className='mt-2 text-slate-600'>
                {back.isSuccess ? (
                  <>
                    <strong className='text-headingColor'>{email}</strong> is subscribed again.
                  </>
                ) : (
                  <>
                    <strong className='text-headingColor'>{email}</strong> will stop getting health tips, game challenges and news.
                  </>
                )}
              </p>
              {!back.isSuccess && (
                <>
                  <fieldset className='mt-6 text-left'>
                    <legend className='mb-2 text-sm font-medium text-slate-700'>Mind telling us why? (optional)</legend>
                    <div className='flex flex-wrap gap-2'>
                      {REASONS.map((r) => (
                        <button
                          key={r}
                          type='button'
                          aria-pressed={reason === r}
                          onClick={() => setReason(reason === r ? '' : r)}
                          className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm transition ${reason === r ? 'border-primaryColor bg-primary-50 text-primary-800' : 'border-slate-200 text-slate-600 hover:border-slate-300'}`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <button type='button' onClick={() => leave.mutate()} disabled={leave.isPending} className={`${primaryBtn} mt-6 w-full`}>
                    {leave.isPending ? 'Unsubscribing…' : 'Unsubscribe'}
                  </button>
                  {leave.isError && <p className='mt-3 text-sm text-red-700'>{handleAxiosError(leave.error)}</p>}
                </>
              )}
            </>
          )}
          <Link href='/' className='mt-6 inline-block text-sm font-medium text-primaryColor hover:underline'>
            Go to CareConnect
          </Link>
        </div>
      </BlurFade>
    </section>
  );
};

export default Unsubscribe;
