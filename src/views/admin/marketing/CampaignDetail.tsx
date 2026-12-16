'use client';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import type ReactQuillType from 'react-quill-new';
import { ArrowLeft, CalendarClock, Copy, Download, Eye, FlaskConical, Monitor, Search, Send, Smartphone, Users, XCircle } from 'lucide-react';
import 'react-quill-new/dist/quill.snow.css';
import Loading from '@/components/Loader';
import { primaryBtn, secondaryBtn } from '@/components/dashboard/shared/ui';
import { NumberTicker } from '@/components/ui/magic/NumberTicker';
import { BorderBeam } from '@/components/ui/magic/BorderBeam';
import { ShimmerButton } from '@/components/ui/magic/ShimmerButton';
import {
  useAudienceCount,
  useCampaign,
  useCancelCampaign,
  useDuplicateCampaign,
  useMarketingTags,
  usePreviewCampaign,
  useRecipients,
  useScheduleCampaign,
  useTestCampaign,
  useUpdateCampaign,
} from '@/Hook/useMarketing';
import {
  downloadCampaignCsv,
  SOURCE_LABEL,
  type CampaignDetail as Detail,
  type RecipientFilter,
  type Segment,
  type SubscriberSource,
} from '@/services/marketing.service';
import { handleAxiosError } from '@/utils/axiosError';
import Modal from '../Modal';
import { CampaignBadge, MarketingFrame, Pager, Progress, SectionTitle, dateTime, input, num, panel, pct, pill, rate } from './shared';

// Quill touches `document`, so it only loads in the browser.
const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false, loading: () => <div className='h-[360px] rounded-2xl bg-[#f7f6f3]' /> }) as typeof ReactQuillType;
const TOOLBAR = [[{ header: [1, 2, 3, false] }], ['bold', 'italic', 'underline'], [{ color: [] }, { align: [] }], [{ list: 'ordered' }, { list: 'bullet' }], ['link', 'image', 'blockquote'], ['clean']];

const MERGE_TAGS = [
  { tag: '{{first_name}}', label: 'First name' },
  { tag: '{{name}}', label: 'Full name' },
  { tag: '{{email}}', label: 'Email' },
];

const fail = (e: unknown) => toast.error(handleAxiosError(e));
const SOURCES = Object.keys(SOURCE_LABEL) as SubscriberSource[];
const emptySegment: Segment = { sources: [], tagsAny: [], tagsNone: [], joinedAfter: null };

const CampaignDetail = ({ id }: { id: string }) => {
  const { data: c, isLoading, isError, error } = useCampaign(id);
  if (isLoading)
    return (
      <MarketingFrame title='Campaign'>
        <div className='h-64'>
          <Loading />
        </div>
      </MarketingFrame>
    );
  if (isError || !c)
    return (
      <MarketingFrame title='Campaign'>
        <p className={`${panel} p-6 text-red-700`}>{handleAxiosError(error)}</p>
      </MarketingFrame>
    );
  return c.status === 'draft' ? <Editor key={c._id} c={c} /> : <Report c={c} />;
};

// ── Editor ────────────────────────────────────────────────────────────

type Draft = { name: string; subject: string; preheader: string; fromName: string; html: string; segment: Segment };
const toDraft = (c: Detail): Draft => ({
  name: c.name,
  subject: c.subject ?? '',
  preheader: c.preheader ?? '',
  fromName: c.fromName ?? '',
  html: c.html ?? '',
  segment: { ...emptySegment, ...c.segment, joinedAfter: c.segment?.joinedAfter ?? null },
});

const Editor = ({ c }: { c: Detail }) => {
  const [d, setD] = useState<Draft>(() => toDraft(c));
  const [saved, setSaved] = useState(() => JSON.stringify(toDraft(c)));
  const [focus, setFocus] = useState<'subject' | 'body'>('body');
  const [modal, setModal] = useState<null | 'preview' | 'test' | 'send'>(null);
  const quill = useRef<ReactQuillType>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const update = useUpdateCampaign();
  const dirty = JSON.stringify(d) !== saved;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  // Debounced so the count doesn't refetch on every click.
  const [seg, setSeg] = useState(d.segment);
  useEffect(() => {
    const t = window.setTimeout(() => setSeg(d.segment), 350);
    return () => window.clearTimeout(t);
  }, [d.segment]);
  const { data: audience, isFetching: counting } = useAudienceCount(seg);

  const save = (quiet = false) =>
    new Promise<boolean>((resolve) => {
      if (!dirty) return resolve(true);
      const body = { ...d, html: d.html === '<p><br></p>' ? '' : d.html };
      update.mutate(
        { id: c._id, ...body },
        {
          onSuccess: () => {
            setSaved(JSON.stringify(d));
            if (!quiet) toast.success('Saved');
            resolve(true);
          },
          onError: (e) => {
            fail(e);
            resolve(false);
          },
        },
      );
    });

  // Ctrl/Cmd+S saves; leaving with unsaved changes asks first.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const insertTag = (tag: string) => {
    if (focus === 'subject' && subjectRef.current) {
      const el = subjectRef.current;
      const at = el.selectionStart ?? d.subject.length;
      set('subject', d.subject.slice(0, at) + tag + d.subject.slice(el.selectionEnd ?? at));
      return;
    }
    const editor = quill.current?.getEditor();
    if (!editor) return;
    const range = editor.getSelection(true);
    editor.insertText(range ? range.index : editor.getLength(), tag, 'user');
  };

  const open = async (m: 'preview' | 'test' | 'send') => {
    if (await save(true)) setModal(m);
  };

  const missing = [!d.subject.trim() && 'a subject', (!d.html.replace(/<[^>]*>/g, '').trim() && !/<img/i.test(d.html)) && 'some content'].filter(Boolean);

  return (
    <MarketingFrame
      title={d.name || 'Untitled campaign'}
      actions={
        <>
          <Link href='/admin/marketing/campaigns' className={pill}>
            <ArrowLeft size={16} /> All campaigns
          </Link>
          <button type='button' className={pill} onClick={() => save()} disabled={!dirty || update.isPending}>
            {update.isPending ? 'Saving…' : dirty ? 'Save draft' : 'Saved'}
          </button>
          <button type='button' className={pill} onClick={() => open('preview')}>
            <Eye size={16} /> Preview
          </button>
          <button type='button' className={pill} onClick={() => open('test')} disabled={missing.length > 0}>
            <FlaskConical size={16} /> Send test
          </button>
          <ShimmerButton onClick={() => open('send')} disabled={missing.length > 0 || !audience?.count}>
            <Send size={16} /> Review &amp; send
          </ShimmerButton>
        </>
      }
    >
      <div className='grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]'>
        <section className={`${panel} space-y-4 p-5 sm:p-6`}>
          <label className='block'>
            <span className='mb-1.5 block text-sm font-medium text-slate-700'>Campaign name (only you see this)</span>
            <input value={d.name} maxLength={120} onChange={(e) => set('name', e.target.value)} className={input} />
          </label>
          <div className='grid gap-4 md:grid-cols-[1fr_220px]'>
            <label className='block'>
              <span className='mb-1.5 flex justify-between text-sm font-medium text-slate-700'>
                Subject line <span className={`tabular-nums ${d.subject.length > 60 ? 'text-amber-600' : 'text-slate-400'}`}>{d.subject.length}/60</span>
              </span>
              <input
                ref={subjectRef}
                value={d.subject}
                maxLength={200}
                onFocus={() => setFocus('subject')}
                onChange={(e) => set('subject', e.target.value)}
                placeholder='e.g. {{first_name}}, your plate scored a new title 🥗'
                className={input}
              />
            </label>
            <label className='block'>
              <span className='mb-1.5 block text-sm font-medium text-slate-700'>From name</span>
              <input value={d.fromName} maxLength={80} onChange={(e) => set('fromName', e.target.value)} placeholder='CareConnect' className={input} />
            </label>
          </div>
          <label className='block'>
            <span className='mb-1.5 block text-sm font-medium text-slate-700'>Preview text (shown after the subject in the inbox)</span>
            <input value={d.preheader} maxLength={200} onChange={(e) => set('preheader', e.target.value)} placeholder='A one-line teaser' className={input} />
          </label>

          <div>
            <div className='mb-2 flex flex-wrap items-center gap-2'>
              <span className='text-sm font-medium text-slate-700'>Personalise:</span>
              {MERGE_TAGS.map((m) => (
                <button
                  key={m.tag}
                  type='button'
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insertTag(m.tag)}
                  className='cursor-pointer rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800 hover:bg-primary-100'
                  title={`Insert ${m.tag} into the ${focus === 'subject' ? 'subject' : 'email'}`}
                >
                  + {m.label}
                </button>
              ))}
            </div>
            <div className='campaign-editor overflow-hidden rounded-2xl border border-slate-200 [&_.ql-container]:min-h-[360px] [&_.ql-container]:border-0 [&_.ql-container]:text-[15px] [&_.ql-toolbar]:border-0 [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-toolbar]:bg-[#faf9f7]'>
              <ReactQuill
                ref={quill}
                theme='snow'
                value={d.html}
                onChange={(v, _delta, source) => {
                  // The editor rewrites the HTML when it loads; that isn't an unsaved change.
                  if (source !== 'user') setSaved((s) => JSON.stringify({ ...JSON.parse(s), html: v }));
                  set('html', v);
                }}
                onFocus={() => setFocus('body')}
                modules={{ toolbar: TOOLBAR }}
                placeholder='Write your email…'
              />
            </div>
            <p className='mt-2 text-xs text-slate-500'>An unsubscribe link and your postal address are added to the bottom of every email automatically.</p>
          </div>
        </section>

        <aside className='space-y-6'>
          <section className={`${panel} relative overflow-hidden p-5 sm:p-6`}>
            <SectionTitle>Audience</SectionTitle>
            <div className='mb-5 flex items-center gap-3 rounded-2xl bg-primary-50 p-4'>
              <Users className='text-primaryColor' />
              <div>
                <p className={`text-2xl font-semibold tabular-nums text-headingColor transition-opacity ${counting ? 'opacity-50' : ''}`}>{num(audience?.count ?? 0)}</p>
                <p className='text-xs text-slate-600'>subscribed people will get this</p>
              </div>
            </div>
            <SegmentEditor value={d.segment} onChange={(s) => set('segment', s)} />
            {!!audience?.count && <BorderBeam size={90} duration={8} colorFrom='#0c8075' colorTo='#feb60d' />}
          </section>
          {missing.length > 0 && <p className='rounded-2xl bg-amber-50 p-4 text-sm text-amber-900'>Add {missing.join(' and ')} before testing or sending.</p>}
        </aside>
      </div>

      {modal === 'preview' && <PreviewModal id={c._id} onClose={() => setModal(null)} />}
      {modal === 'test' && <TestModal id={c._id} onClose={() => setModal(null)} />}
      {modal === 'send' && <SendModal c={c} audience={audience?.count ?? 0} onClose={() => setModal(null)} />}
    </MarketingFrame>
  );
};

const Chip = ({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) => (
  <button
    type='button'
    aria-pressed={on}
    onClick={onClick}
    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition ${on ? 'border-primary-950 bg-primary-950 text-white' : 'border-slate-200 text-slate-600 hover:border-slate-300'}`}
  >
    {children}
  </button>
);

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

const SegmentEditor = ({ value, onChange }: { value: Segment; onChange: (s: Segment) => void }) => {
  const { data: tags } = useMarketingTags();
  return (
    <div className='space-y-4 text-sm'>
      <fieldset>
        <legend className='mb-2 font-medium text-slate-700'>Joined through {value.sources.length === 0 && <span className='font-normal text-slate-400'>(any)</span>}</legend>
        <div className='flex flex-wrap gap-1.5'>
          {SOURCES.map((s) => (
            <Chip key={s} on={value.sources.includes(s)} onClick={() => onChange({ ...value, sources: toggle(value.sources, s) as SubscriberSource[] })}>
              {SOURCE_LABEL[s]}
            </Chip>
          ))}
        </div>
      </fieldset>
      {!!tags?.length && (
        <>
          <fieldset>
            <legend className='mb-2 font-medium text-slate-700'>Has any of these tags</legend>
            <div className='flex flex-wrap gap-1.5'>
              {tags.map((t) => (
                <Chip key={t.tag} on={value.tagsAny.includes(t.tag)} onClick={() => onChange({ ...value, tagsAny: toggle(value.tagsAny, t.tag) })}>
                  {t.tag}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className='mb-2 font-medium text-slate-700'>Leave out people tagged</legend>
            <div className='flex flex-wrap gap-1.5'>
              {tags.map((t) => (
                <Chip key={t.tag} on={value.tagsNone.includes(t.tag)} onClick={() => onChange({ ...value, tagsNone: toggle(value.tagsNone, t.tag) })}>
                  {t.tag}
                </Chip>
              ))}
            </div>
          </fieldset>
        </>
      )}
      <label className='block'>
        <span className='mb-2 block font-medium text-slate-700'>Joined on or after</span>
        <input
          type='date'
          value={value.joinedAfter ? value.joinedAfter.slice(0, 10) : ''}
          onChange={(e) => onChange({ ...value, joinedAfter: e.target.value ? new Date(`${e.target.value}T00:00:00`).toISOString() : null })}
          className={input}
        />
      </label>
    </div>
  );
};

const PreviewModal = ({ id, onClose }: { id: string; onClose: () => void }) => {
  const preview = usePreviewCampaign();
  const [width, setWidth] = useState<'desktop' | 'mobile'>('desktop');
  const { mutate } = preview;
  useEffect(() => mutate({ id }), [id, mutate]);
  return (
    <div className='fixed inset-0 z-[100] flex items-center justify-center bg-primary-950/50 p-3 backdrop-blur-[2px] sm:p-6' onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role='dialog' aria-modal='true' aria-label='Email preview' className='flex h-full max-h-[900px] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl'>
        <div className='flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3'>
          <div className='min-w-0 flex-1'>
            <p className='text-xs text-slate-400'>Subject (as Ada Obi would see it)</p>
            <p className='truncate font-semibold text-headingColor'>{preview.data?.subject ?? '…'}</p>
          </div>
          <div className='flex rounded-full bg-slate-100 p-1'>
            {(['desktop', 'mobile'] as const).map((w) => (
              <button
                key={w}
                type='button'
                aria-pressed={width === w}
                aria-label={`${w} width`}
                onClick={() => setWidth(w)}
                className={`cursor-pointer rounded-full px-3 py-1.5 ${width === w ? 'bg-white shadow-sm' : 'text-slate-500'}`}
              >
                {w === 'desktop' ? <Monitor size={16} /> : <Smartphone size={16} />}
              </button>
            ))}
          </div>
          <button type='button' onClick={onClose} className={secondaryBtn}>
            Close
          </button>
        </div>
        <div className='flex flex-1 justify-center overflow-auto bg-[#f1f0ed] p-4'>
          {preview.isError ? (
            <p className='self-center text-red-700'>{handleAxiosError(preview.error)}</p>
          ) : (
            <iframe
              title='Email preview'
              // No allow-scripts: nothing in the email can run. Same-origin only lets the frame render in-process.
              sandbox='allow-same-origin'
              srcDoc={preview.data?.html ?? ''}
              className='h-full min-h-[600px] rounded-xl border border-slate-200 bg-white shadow-sm transition-[width]'
              style={{ width: width === 'desktop' ? '100%' : 390, maxWidth: 680 }}
            />
          )}
        </div>
      </div>
    </div>
  );
};

const TestModal = ({ id, onClose }: { id: string; onClose: () => void }) => {
  const test = useTestCampaign();
  const [emails, setEmails] = useState('');
  const list = emails
    .split(/[\s,;]+/)
    .map((e) => e.trim())
    .filter(Boolean);
  return (
    <Modal
      title='Send a test email'
      onClose={onClose}
      footer={
        <>
          <button type='button' className={secondaryBtn} onClick={onClose}>
            Cancel
          </button>
          <button
            type='button'
            className={primaryBtn}
            disabled={!list.length || list.length > 5 || test.isPending}
            onClick={() =>
              test.mutate(
                { id, emails: list },
                {
                  onSuccess: (r) => {
                    toast.success(`Test sent to ${r.sent} address${r.sent === 1 ? '' : 'es'}`);
                    onClose();
                  },
                  onError: fail,
                },
              )
            }
          >
            {test.isPending ? 'Sending…' : 'Send test'}
          </button>
        </>
      }
    >
      <label className='block text-sm'>
        <span className='mb-1.5 block text-slate-600'>Up to 5 addresses, separated by commas. The subject starts with [TEST] and nothing is tracked.</span>
        <textarea value={emails} onChange={(e) => setEmails(e.target.value)} rows={3} className={input} placeholder='you@example.com' autoFocus />
      </label>
      {list.length > 5 && <p className='mt-2 text-sm text-amber-700'>Only 5 addresses at a time.</p>}
    </Modal>
  );
};

const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

const SendModal = ({ c, audience, onClose }: { c: Detail; audience: number; onClose: () => void }) => {
  const schedule = useScheduleCampaign();
  const [mode, setMode] = useState<'now' | 'later'>('now');
  const [at, setAt] = useState(() => localInput(new Date(Date.now() + 60 * 60_000)));
  const [sure, setSure] = useState(false);
  const days = Math.ceil(c.etaHours / 24);
  const submit = () =>
    schedule.mutate(
      { id: c._id, at: mode === 'later' ? new Date(at).toISOString() : null },
      {
        onSuccess: () => {
          toast.success(mode === 'now' ? 'Sending has started' : 'Campaign scheduled');
          onClose();
        },
        onError: fail,
      },
    );
  return (
    <Modal
      title='Review and send'
      onClose={onClose}
      footer={
        <>
          <button type='button' className={secondaryBtn} onClick={onClose}>
            Cancel
          </button>
          <button type='button' className={primaryBtn} disabled={!sure || schedule.isPending} onClick={submit}>
            {mode === 'now' ? <Send size={16} /> : <CalendarClock size={16} />}
            {schedule.isPending ? 'Working…' : mode === 'now' ? `Send to ${num(audience)}` : 'Schedule'}
          </button>
        </>
      }
    >
      <div className='space-y-4 text-sm'>
        <dl className='grid grid-cols-[90px_1fr] gap-y-2 rounded-2xl bg-[#f7f6f3] p-4'>
          <dt className='text-slate-500'>Subject</dt>
          <dd className='font-semibold text-headingColor'>{c.subject}</dd>
          <dt className='text-slate-500'>Recipients</dt>
          <dd className='font-semibold text-headingColor'>{num(audience)} subscribed people</dd>
          {days > 1 && (
            <>
              <dt className='text-slate-500'>Delivery</dt>
              <dd className='text-amber-800'>About {days} days, because of the daily sending limit</dd>
            </>
          )}
        </dl>
        <div className='grid grid-cols-2 gap-2'>
          {(['now', 'later'] as const).map((m) => (
            <button
              key={m}
              type='button'
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`cursor-pointer rounded-2xl border-2 p-3 text-left ${mode === m ? 'border-primaryColor bg-primary-50' : 'border-slate-200'}`}
            >
              <span className='block font-semibold text-headingColor'>{m === 'now' ? 'Send now' : 'Schedule'}</span>
              <span className='text-xs text-slate-500'>{m === 'now' ? 'Starts within a minute' : 'Pick a date and time'}</span>
            </button>
          ))}
        </div>
        {mode === 'later' && <input type='datetime-local' value={at} min={localInput(new Date())} onChange={(e) => setAt(e.target.value)} className={input} />}
        <label className='flex items-start gap-2.5'>
          <input type='checkbox' checked={sure} onChange={(e) => setSure(e.target.checked)} className='mt-0.5 h-4 w-4 accent-primaryColor' />I sent myself a test and checked it. Once sending starts, emails can&apos;t be recalled.
        </label>
      </div>
    </Modal>
  );
};

// ── Report ────────────────────────────────────────────────────────────

const RECIPIENT_FILTERS: { value: RecipientFilter; label: string }[] = [
  { value: '', label: 'Everyone' },
  { value: 'sent', label: 'Delivered' },
  { value: 'opened', label: 'Opened' },
  { value: 'clicked', label: 'Clicked' },
  { value: 'unsubscribed', label: 'Unsubscribed' },
  { value: 'failed', label: 'Failed' },
  { value: 'queued', label: 'Waiting' },
];

const Report = ({ c }: { c: Detail }) => {
  const router = useRouter();
  const cancel = useCancelCampaign();
  const dup = useDuplicateCampaign();
  const [filter, setFilter] = useState<RecipientFilter>('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const { data: rec, isFetching } = useRecipients({ id: c._id, filter, q: q.trim(), page });
  const s = c.stats;

  const kpis = [
    { label: 'Delivered', value: s.sent, note: s.failed ? `${num(s.failed)} failed` : 'No failures' },
    { label: 'Opened', value: s.opened, note: `${pct(rate(s.opened, s.sent))} open rate` },
    { label: 'Clicked', value: s.clicked, note: `${pct(rate(s.clicked, s.sent))} click rate · ${pct(rate(s.clicked, s.opened))} of opens` },
    { label: 'Unsubscribed', value: s.unsubscribed, note: `${pct(rate(s.unsubscribed, s.sent))} of delivered` },
  ];

  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadCampaignCsv(c);
    } catch (e) {
      fail(e);
    } finally {
      setExporting(false);
    }
  };

  return (
    <MarketingFrame
      title={c.name}
      subtitle={c.subject}
      actions={
        <>
          <Link href='/admin/marketing/campaigns' className={pill}>
            <ArrowLeft size={16} /> All campaigns
          </Link>
          <button type='button' className={pill} onClick={exportCsv} disabled={exporting}>
            <Download size={16} /> {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
          <button type='button' className={pill} onClick={() => dup.mutate(c._id, { onSuccess: (n) => router.push(`/admin/marketing/campaigns/${n._id}`), onError: fail })}>
            <Copy size={16} /> Duplicate
          </button>
          {(c.status === 'scheduled' || c.status === 'sending') && (
            <button
              type='button'
              className={`${pill} !text-red-700`}
              disabled={cancel.isPending}
              onClick={() =>
                window.confirm(c.status === 'scheduled' ? 'Cancel and return this campaign to draft?' : 'Stop sending? Emails already sent stay sent.') &&
                cancel.mutate(c._id, { onSuccess: () => toast.success('Cancelled'), onError: fail })
              }
            >
              <XCircle size={16} /> {c.status === 'scheduled' ? 'Unschedule' : 'Stop sending'}
            </button>
          )}
        </>
      }
    >
      <section className={`${panel} mb-6 flex flex-wrap items-center gap-x-8 gap-y-4 p-5 sm:p-6`}>
        <CampaignBadge status={c.status} />
        <p className='text-sm text-slate-600'>
          {c.status === 'scheduled' && `Sends ${dateTime(c.scheduledAt)} to about ${num(c.audience)} people.`}
          {c.status === 'sending' && `Started ${dateTime(c.startedAt)}. ${num(c.queued)} still waiting${c.etaHours > 1 ? `, about ${Math.ceil(c.etaHours)} hours to go` : ''}.`}
          {c.status === 'sent' && `Finished ${dateTime(c.sentAt)}.`}
          {c.status === 'cancelled' && 'Stopped. Emails already sent stay sent.'}
        </p>
        {(c.status === 'sending' || c.status === 'sent' || c.status === 'cancelled') && s.recipients > 0 && (
          <div className='min-w-[240px] flex-1'>
            <Progress value={s.sent + s.failed} max={s.recipients} label='Processed' />
          </div>
        )}
      </section>

      <div className='mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4'>
        {kpis.map((k) => (
          <div key={k.label} className={`${panel} px-5 py-4`}>
            <p className='text-[13px] font-medium text-slate-500'>{k.label}</p>
            <p className='mt-1 text-[28px] font-semibold leading-tight tracking-tight text-headingColor'>
              <NumberTicker value={k.value} className='tabular-nums' />
            </p>
            <p className='mt-1 text-xs text-slate-500'>{k.note}</p>
          </div>
        ))}
      </div>
      <p className='-mt-3 mb-6 text-xs text-slate-400'>
        Opens are estimates: some mail apps load images automatically (counting as opens) and others block them. Clicks are more reliable.
      </p>

      <section className={`${panel} overflow-hidden`}>
        <div className='flex flex-wrap items-center gap-2 border-b border-slate-100 p-4'>
          <div className='flex gap-1 overflow-x-auto [scrollbar-width:none]'>
            {RECIPIENT_FILTERS.map((f) => (
              <button
                key={f.value || 'all'}
                type='button'
                aria-pressed={filter === f.value}
                onClick={() => {
                  setFilter(f.value);
                  setPage(1);
                }}
                className={`cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ${filter === f.value ? 'bg-primary-950 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <label className='relative ml-auto min-w-[200px]'>
            <span className='sr-only'>Search recipients</span>
            <Search size={16} className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400' aria-hidden />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder='Search email…'
              className={`${input} rounded-full py-2 pl-9`}
            />
          </label>
        </div>
        <div className={`overflow-x-auto transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
          <table className='w-full min-w-[640px] text-left text-sm'>
            <thead className='text-xs uppercase tracking-wide text-slate-500'>
              <tr className='border-b border-slate-100'>
                <th className='px-5 py-3 font-semibold'>Email</th>
                <th className='px-2 py-3 font-semibold'>Status</th>
                <th className='px-2 py-3 font-semibold'>Sent</th>
                <th className='px-2 py-3 font-semibold'>Opened</th>
                <th className='px-5 py-3 font-semibold'>Clicked</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-slate-100'>
              {!rec?.items.length && (
                <tr>
                  <td colSpan={5} className='px-5 py-10 text-center text-slate-500'>
                    {c.status === 'scheduled' ? 'The recipient list is fixed when sending starts.' : 'Nobody here.'}
                  </td>
                </tr>
              )}
              {rec?.items.map((r) => (
                <tr key={r._id}>
                  <td className='px-5 py-3 text-headingColor'>{r.email}</td>
                  <td className='px-2 py-3 capitalize text-slate-600'>
                    {r.unsubscribedAt ? 'Unsubscribed' : r.status === 'skipped' ? 'Skipped (left the list)' : r.status}
                    {r.error && <span className='block text-xs normal-case text-red-600'>{r.error}</span>}
                  </td>
                  <td className='px-2 py-3 text-slate-500'>{dateTime(r.sentAt)}</td>
                  <td className='px-2 py-3 text-slate-500'>{dateTime(r.openedAt)}</td>
                  <td className='px-5 py-3 text-slate-500'>
                    {dateTime(r.clickedAt)}
                    {(r.clicks ?? 0) > 1 && <span className='ml-1 text-xs'>×{r.clicks}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rec && <Pager page={rec.page} pages={rec.pages} onPage={setPage} />}
      </section>
    </MarketingFrame>
  );
};

export default CampaignDetail;
