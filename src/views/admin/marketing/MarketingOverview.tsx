'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { AlertTriangle, Download, Gamepad2, MailPlus, Send, Users } from 'lucide-react';
import Loading from '@/components/Loader';
import { NumberTicker } from '@/components/ui/magic/NumberTicker';
import { MagicCard } from '@/components/ui/magic/MagicCard';
import { BorderBeam } from '@/components/ui/magic/BorderBeam';
import { BlurFade } from '@/components/ui/magic/BlurFade';
import { ShimmerButton } from '@/components/ui/magic/ShimmerButton';
import { CircularProgress } from '@/components/ui/magic/CircularProgress';
import { useCampaigns, useCreateCampaign, useMarketingStats } from '@/Hook/useMarketing';
import { downloadSubscribersCsv, SOURCE_LABEL, type SubscriberSource } from '@/services/marketing.service';
import { handleAxiosError } from '@/utils/axiosError';
import LineChart, { LineLegend } from '../LineChart';
import { CampaignBadge, MarketingFrame, SectionTitle, date, num, panel, pct, pill, rate } from './shared';

const shortDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });

const TONES = {
  mint: 'bg-[#dcf1ed] border-[#0c8075]',
  cream: 'bg-[#fbf0d9] border-[#d9a441]',
  rose: 'bg-[#f9e1e6] border-[#d97a8e]',
  lilac: 'bg-[#ebe6ff] border-[#7f52f5]',
};

const Stat = ({ tone, label, value, suffix, note, delay }: { tone: keyof typeof TONES; label: string; value: number; suffix?: string; note: string; delay: number }) => (
  <BlurFade delay={delay}>
    <div className={`h-full rounded-[22px] border-l-[6px] px-5 py-4 ${TONES[tone]}`}>
      <p className='text-[13px] font-medium text-slate-600'>{label}</p>
      <p className='mt-1.5 text-[26px] font-semibold leading-tight tracking-tight text-headingColor'>
        <NumberTicker value={value} decimalPlaces={suffix === '%' && value < 10 ? 1 : 0} className='tabular-nums' />
        {suffix}
      </p>
      <p className='mt-1 text-xs text-slate-600'>{note}</p>
    </div>
  </BlurFade>
);

/** The marketing dashboard: list health, growth, the game's lead magnet, and recent campaigns. */
const MarketingOverview = () => {
  const router = useRouter();
  const { data: s, isLoading, isError, error } = useMarketingStats();
  const { data: recent } = useCampaigns({ page: 1 });
  const create = useCreateCampaign();
  const [showTable, setShowTable] = useState(false);
  const [exporting, setExporting] = useState(false);

  const newCampaign = () =>
    create.mutate(
      { name: `Campaign ${new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` },
      { onSuccess: (c) => router.push(`/admin/marketing/campaigns/${c._id}`), onError: (e) => toast.error(handleAxiosError(e)) },
    );

  const exportAll = async () => {
    setExporting(true);
    try {
      await downloadSubscribersCsv({});
    } catch (e) {
      toast.error(handleAxiosError(e));
    } finally {
      setExporting(false);
    }
  };

  const actions = (
    <>
      <button type='button' className={pill} onClick={exportAll} disabled={exporting}>
        <Download size={16} /> {exporting ? 'Exporting…' : 'Export CSV'}
      </button>
      <ShimmerButton onClick={newCampaign} disabled={create.isPending}>
        <MailPlus size={16} /> New campaign
      </ShimmerButton>
    </>
  );

  if (isLoading)
    return (
      <MarketingFrame title='Overview' actions={actions}>
        <div className='h-64'>
          <Loading />
        </div>
      </MarketingFrame>
    );
  if (isError || !s)
    return (
      <MarketingFrame title='Overview'>
        <p className={`${panel} p-6 text-red-700`}>{handleAxiosError(error)}</p>
      </MarketingFrame>
    );

  const sub = s.subscribers;
  const growthPct = sub.newPrev30 ? Math.round(((sub.new30 - sub.newPrev30) / sub.newPrev30) * 100) : null;
  const sources = (Object.entries(s.bySource) as [SubscriberSource, number][]).sort((a, b) => b[1] - a[1]);
  const maxSource = Math.max(1, ...sources.map(([, n]) => n));
  const game = s.bySource.game ?? 0;

  return (
    <MarketingFrame title='Overview' subtitle='Your mailing list, where it comes from, and how your emails perform.' actions={actions}>
      {!s.sending.postalAddressSet && (
        <div role='alert' className='mb-6 flex items-start gap-3 rounded-[22px] border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900'>
          <AlertTriangle size={18} className='mt-0.5 shrink-0' />
          <p>
            <strong>Campaigns can&apos;t be sent yet.</strong> Anti-spam law requires a postal address in every marketing email: set{' '}
            <code className='rounded bg-amber-100 px-1'>MARKETING_POSTAL_ADDRESS</code> in the backend&apos;s environment.
          </p>
        </div>
      )}

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        <Stat tone='mint' label='Subscribed' value={sub.subscribed} note={`${num(sub.pending)} awaiting email verification`} delay={0} />
        <Stat
          tone='cream'
          label='New in 30 days'
          value={sub.new30}
          note={growthPct === null ? 'No previous data' : `${growthPct >= 0 ? '↑' : '↓'} ${Math.abs(growthPct)}% vs previous 30 days`}
          delay={0.05}
        />
        <Stat
          tone='lilac'
          label='Average open rate'
          value={s.campaigns.openRate === null ? 0 : Math.round(s.campaigns.openRate * 1000) / 10}
          suffix='%'
          note={s.campaigns.count ? `Across ${s.campaigns.count} campaign${s.campaigns.count === 1 ? '' : 's'} · clicks ${pct(s.campaigns.clickRate)}` : 'No campaigns sent yet'}
          delay={0.1}
        />
        <Stat tone='rose' label='Unsubscribed in 30 days' value={sub.unsubscribed30} note={`${num(sub.unsubscribed)} in total · ${num(sub.bounced)} bounced`} delay={0.15} />
      </div>

      <div className='mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]'>
        <section className={`${panel} p-5 sm:p-6`}>
          <SectionTitle
            action={
              <button type='button' onClick={() => setShowTable((x) => !x)} className='cursor-pointer text-sm font-medium text-primaryColor hover:underline'>
                {showTable ? 'Show chart' : 'Show table'}
              </button>
            }
          >
            New subscribers per day
          </SectionTitle>
          <LineChart data={s.growth.map((g) => ({ label: shortDate(g.date), current: g.current, previous: g.previous }))} showTable={showTable} />
          {!showTable && (
            <div className='mt-3'>
              <LineLegend previousLabel='Previous 30 days' />
            </div>
          )}
        </section>

        <div className='space-y-6'>
          {/* The lead magnet: the game's sign-ups, highlighted. */}
          <MagicCard className='relative overflow-hidden rounded-[28px]' gradientColor='#d6f2ee' gradientFrom='#0c8075' gradientTo='#feb60d'>
            <div className='p-6'>
              <div className='flex items-center gap-3'>
                <span className='flex h-11 w-11 items-center justify-center rounded-full bg-primary-950 text-white'>
                  <Gamepad2 size={20} />
                </span>
                <div>
                  <p className='text-sm font-semibold text-headingColor'>Healthy Plate game</p>
                  <p className='text-xs text-slate-500'>Your lead magnet</p>
                </div>
              </div>
              <p className='mt-4 text-4xl font-semibold tracking-tight text-headingColor'>
                <NumberTicker value={game} className='tabular-nums' />
              </p>
              <p className='text-sm text-slate-600'>
                subscribed players · {pct(rate(game, sub.subscribed))} of your list
              </p>
              <Link
                href='/admin/marketing/subscribers?source=game'
                className='mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primaryColor hover:underline'
              >
                <Users size={15} /> See players
              </Link>
            </div>
            <BorderBeam size={120} duration={9} colorFrom='#0c8075' colorTo='#feb60d' />
          </MagicCard>

          <section className={`${panel} p-5 sm:p-6`}>
            <SectionTitle>Where subscribers come from</SectionTitle>
            {sources.length === 0 ? (
              <p className='text-sm text-slate-500'>No subscribers yet. Players who opt in on the game will appear here.</p>
            ) : (
              <ul className='space-y-3'>
                {sources.map(([src, n]) => (
                  <li key={src}>
                    <div className='mb-1 flex justify-between text-sm'>
                      <span className='text-slate-700'>{SOURCE_LABEL[src]}</span>
                      <span className='font-semibold tabular-nums text-headingColor'>{num(n)}</span>
                    </div>
                    <div className='h-2 rounded-full bg-slate-100'>
                      <div className='h-full rounded-full bg-primaryColor' style={{ width: `${(n / maxSource) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={`${panel} flex items-center gap-5 p-5 sm:p-6`}>
            <CircularProgress
              value={s.sending.sentLast24h}
              max={s.sending.dailyCap}
              primary='#0c8075'
              secondary='#d6f2ee'
              label='Emails sent in the last 24 hours'
              className='h-24 w-24 shrink-0'
            >
              <span className='text-sm font-semibold tabular-nums text-headingColor'>{num(s.sending.sentLast24h)}</span>
            </CircularProgress>
            <div>
              <p className='font-semibold text-headingColor'>Sending capacity</p>
              <p className='text-sm text-slate-500'>
                {num(s.sending.sentLast24h)} of {num(s.sending.dailyCap)} marketing emails used in the last 24 hours. Larger campaigns continue the next day automatically.
              </p>
            </div>
          </section>
        </div>
      </div>

      <section className={`${panel} mt-6 p-5 sm:p-6`}>
        <SectionTitle
          action={
            <Link href='/admin/marketing/campaigns' className='text-sm font-medium text-primaryColor hover:underline'>
              All campaigns
            </Link>
          }
        >
          Recent campaigns
        </SectionTitle>
        {!recent?.items.length ? (
          <div className='flex flex-col items-center gap-3 rounded-[20px] bg-[#f7f6f3] px-4 py-10 text-center'>
            <Send className='text-primaryColor' />
            <p className='text-sm text-slate-600'>No campaigns yet. Write your first one to your players.</p>
            <button type='button' className={pill} onClick={newCampaign}>
              <MailPlus size={16} /> New campaign
            </button>
          </div>
        ) : (
          <ul className='divide-y divide-slate-100'>
            {recent.items.slice(0, 5).map((c, i) => (
              <BlurFade key={c._id} as='li' delay={i * 0.04}>
                <Link href={`/admin/marketing/campaigns/${c._id}`} className='flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-slate-50/60'>
                  <span className='min-w-0 flex-1'>
                    <span className='block truncate font-semibold text-headingColor'>{c.name}</span>
                    <span className='block truncate text-sm text-slate-500'>{c.subject || 'No subject yet'}</span>
                  </span>
                  <CampaignBadge status={c.status} />
                  <span className='w-28 text-right text-sm tabular-nums text-slate-600'>
                    {c.stats.sent ? `${pct(rate(c.stats.opened, c.stats.sent))} opened` : '–'}
                  </span>
                  <span className='w-28 text-right text-sm text-slate-500'>{date(c.sentAt ?? c.scheduledAt ?? c.updatedAt)}</span>
                </Link>
              </BlurFade>
            ))}
          </ul>
        )}
      </section>
    </MarketingFrame>
  );
};

export default MarketingOverview;
