'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Inbox, MailWarning, Reply, RotateCcw, Search } from 'lucide-react';
import { Avatar } from '@/components/dashboard/shared/ui';
import { useContactMessages, useUpdateContactMessage } from '@/Hook/useContact';
import { topicLabel, type ContactMessage, type ContactStatus } from '@/services/contact.service';
import { handleAxiosError } from '@/utils/axiosError';

const panel = 'rounded-[28px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03),0_8px_24px_rgba(16,24,40,0.04)]';
const secondary =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60';

const STATUS: Record<ContactStatus, { label: string; cls: string }> = {
  new: { label: 'New', cls: 'bg-primaryColor text-white' },
  open: { label: 'In progress', cls: 'bg-amber-50 text-amber-700' },
  resolved: { label: 'Resolved', cls: 'bg-slate-100 text-slate-600' },
};

const when = (iso: string) => {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

/** Messages from the Contact page: read, reply by email, and mark resolved. */
const AdminInbox = () => {
  const [status, setStatus] = useState<ContactStatus | ''>('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data, isLoading, isError } = useContactMessages({ status, q: search, page });
  const update = useUpdateContactMessage();

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearch(q.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [q]);

  const selected = data?.items.find((m) => m._id === selectedId) ?? null;

  const open = (m: ContactMessage) => {
    setSelectedId(m._id);
    // Opening a new message means someone is on it.
    if (m.status === 'new') update.mutate({ id: m._id, status: 'open' });
  };

  const counts = data?.counts ?? { new: 0, open: 0, resolved: 0 };
  const tabs: { value: ContactStatus | ''; label: string; n?: number }[] = [
    { value: '', label: 'All', n: counts.new + counts.open + counts.resolved },
    { value: 'new', label: 'New', n: counts.new },
    { value: 'open', label: 'In progress', n: counts.open },
    { value: 'resolved', label: 'Resolved', n: counts.resolved },
  ];

  return (
    <div className='space-y-6'>
      <header className='flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h1 className='text-2xl font-semibold text-headingColor sm:text-[28px]'>Inbox</h1>
          <p className='mt-1 text-sm text-slate-500'>Messages sent through the Contact page. Reply by email, then mark them resolved.</p>
        </div>
        {counts.new > 0 && (
          <span className='inline-flex items-center gap-2 rounded-full bg-primaryColor/10 px-3.5 py-1.5 text-sm font-semibold text-primaryColor'>
            <span className='relative flex h-2 w-2'>
              <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-primaryColor/60' />
              <span className='relative inline-flex h-2 w-2 rounded-full bg-primaryColor' />
            </span>
            {counts.new} new
          </span>
        )}
      </header>

      <div className={`${panel} overflow-hidden`}>
        <div className='flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4'>
          <div role='tablist' aria-label='Filter by status' className='flex gap-1 overflow-x-auto rounded-full bg-slate-100/80 p-1 [scrollbar-width:none]'>
            {tabs.map((t) => (
              <button
                key={t.value || 'all'}
                type='button'
                role='tab'
                aria-selected={status === t.value}
                onClick={() => {
                  setStatus(t.value);
                  setPage(1);
                }}
                className={`relative cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${status === t.value ? 'text-headingColor' : 'text-slate-500 hover:text-headingColor'}`}
              >
                {status === t.value && <motion.span layoutId='inbox-tab' className='absolute inset-0 rounded-full bg-white shadow-sm' transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                <span className='relative'>
                  {t.label}
                  {t.n ? <span className='ml-1.5 tabular-nums text-slate-400'>{t.n}</span> : null}
                </span>
              </button>
            ))}
          </div>
          <label className='relative w-full sm:w-72'>
            <span className='sr-only'>Search messages</span>
            <Search size={16} className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400' aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder='Name, email, reference…'
              className='w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-3.5 text-sm outline-none transition focus:border-primaryColor focus:ring-4 focus:ring-primaryColor/10'
            />
          </label>
        </div>

        <div className='grid lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]'>
          {/* List */}
          <div className={`border-slate-100 lg:border-r ${selected ? 'hidden lg:block' : ''}`}>
            {isLoading && (
              <ul className='divide-y divide-slate-100'>
                {Array.from({ length: 5 }).map((_, i) => (
                  <li key={i} className='h-[88px] animate-pulse bg-slate-50/60' />
                ))}
              </ul>
            )}
            {isError && <p className='p-6 text-sm text-red-600'>Couldn&apos;t load messages. Please refresh.</p>}
            {data && data.items.length === 0 && (
              <div className='flex flex-col items-center gap-2 px-6 py-16 text-center'>
                <Inbox className='text-slate-300' size={32} aria-hidden />
                <p className='font-semibold text-headingColor'>{search ? 'No matching messages' : 'Nothing here'}</p>
                <p className='text-sm text-slate-500'>{search ? 'Try another name, email or reference.' : 'New messages from the Contact page appear here.'}</p>
              </div>
            )}
            {data && data.items.length > 0 && (
              <ul className='max-h-[640px] divide-y divide-slate-100 overflow-y-auto'>
                {data.items.map((m) => {
                  const active = m._id === selectedId;
                  return (
                    <li key={m._id}>
                      <button
                        type='button'
                        onClick={() => open(m)}
                        aria-current={active}
                        className={`flex w-full cursor-pointer gap-3 p-4 text-left transition ${active ? 'bg-primaryColor/5' : 'hover:bg-slate-50'}`}
                      >
                        <Avatar name={m.name} size={36} />
                        <span className='min-w-0 flex-1'>
                          <span className='flex items-center justify-between gap-2'>
                            <span className={`truncate text-sm ${m.status === 'new' ? 'font-semibold text-headingColor' : 'font-medium text-slate-700'}`}>{m.name}</span>
                            <span className='shrink-0 text-xs text-slate-400'>{when(m.createdAt)}</span>
                          </span>
                          <span className='mt-0.5 flex items-center gap-2 text-xs text-slate-500'>
                            <span className='truncate'>{topicLabel(m.topic)}</span>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS[m.status].cls}`}>{STATUS[m.status].label}</span>
                          </span>
                          <span className='mt-1 line-clamp-1 text-xs text-slate-400'>{m.message}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {data && data.pages > 1 && (
              <div className='flex items-center justify-between border-t border-slate-100 p-3 text-xs text-slate-500'>
                <button type='button' className={secondary} disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label='Previous page'>
                  <ChevronLeft size={14} />
                </button>
                Page {data.page} of {data.pages}
                <button type='button' className={secondary} disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} aria-label='Next page'>
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>

          {/* Detail */}
          <div className={selected ? '' : 'hidden lg:block'}>
            <AnimatePresence mode='wait'>
              {selected ? (
                <Detail key={selected._id} m={selected} onBack={() => setSelectedId(null)} />
              ) : (
                <motion.div key='empty' initial={{ opacity: 0 }} animate={{ opacity: 1 }} className='flex h-full min-h-[320px] flex-col items-center justify-center gap-2 p-10 text-center'>
                  <Inbox className='text-slate-300' size={36} aria-hidden />
                  <p className='text-sm text-slate-500'>Choose a message to read it.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

function Detail({ m, onBack }: { m: ContactMessage; onBack: () => void }) {
  const update = useUpdateContactMessage();
  const [note, setNote] = useState(m.note ?? '');
  const subject = encodeURIComponent(`Re: [${m.ref}] ${topicLabel(m.topic)}`);
  const body = encodeURIComponent(`Hi ${m.name.split(' ')[0]},\n\n\n\n—\nCareConnect support\n\n> ${m.message.split('\n').join('\n> ')}`);

  const setStatus = (status: ContactStatus) =>
    update.mutate(
      { id: m._id, status },
      { onSuccess: () => toast.success(status === 'resolved' ? 'Marked resolved' : 'Reopened'), onError: (e) => toast.error(handleAxiosError(e)) }
    );

  const saveNote = () =>
    update.mutate({ id: m._id, note }, { onSuccess: () => toast.success('Note saved'), onError: (e) => toast.error(handleAxiosError(e)) });

  return (
    <motion.article key={m._id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className='p-5 sm:p-7'>
      <button type='button' onClick={onBack} className='mb-4 inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-slate-500 hover:text-headingColor lg:hidden'>
        <ArrowLeft size={15} /> All messages
      </button>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div className='flex min-w-0 items-center gap-3'>
          <Avatar name={m.name} size={44} />
          <div className='min-w-0'>
            <h2 className='truncate font-semibold text-headingColor'>{m.name}</h2>
            <a href={`mailto:${m.email}`} className='block truncate text-sm text-primaryColor hover:underline'>
              {m.email}
            </a>
          </div>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[m.status].cls}`}>{STATUS[m.status].label}</span>
      </div>

      <dl className='mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-sm 2xl:grid-cols-4'>
        <Meta label='Reference' value={<span className='font-mono'>{m.ref}</span>} />
        <Meta label='Topic' value={topicLabel(m.topic)} />
        <Meta label='Booking' value={m.bookingRef ? <span className='font-mono'>{m.bookingRef}</span> : '—'} />
        <Meta label='Received' value={new Date(m.createdAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} />
      </dl>

      {!m.notified && (
        <p className='mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800'>
          <MailWarning size={15} className='mt-px shrink-0' aria-hidden />
          The email alert for this message didn&apos;t go out, so it may only be here.
        </p>
      )}

      <p className='mt-5 whitespace-pre-wrap break-words text-[15px] leading-7 text-slate-700'>{m.message}</p>

      <div className='mt-6 flex flex-wrap gap-2'>
        <a href={`mailto:${m.email}?subject=${subject}&body=${body}`} className='inline-flex items-center gap-1.5 rounded-full bg-primaryColor px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700'>
          <Reply size={15} aria-hidden /> Reply by email
        </a>
        {m.status === 'resolved' ? (
          <button type='button' className={secondary} disabled={update.isPending} onClick={() => setStatus('open')}>
            <RotateCcw size={14} /> Reopen
          </button>
        ) : (
          <button type='button' className={secondary} disabled={update.isPending} onClick={() => setStatus('resolved')}>
            <CheckCircle2 size={14} /> Mark resolved
          </button>
        )}
      </div>

      <label className='mt-7 block text-sm font-semibold text-headingColor'>
        Internal note <span className='font-normal text-slate-400'>(only admins see this)</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder='e.g. Refund confirmed in Stripe, replied on 15 Dec'
          className='mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal outline-none transition focus:border-primaryColor focus:ring-4 focus:ring-primaryColor/10'
        />
      </label>
      <div className='mt-2 flex justify-end'>
        <button type='button' className={secondary} disabled={update.isPending || note === (m.note ?? '')} onClick={saveNote}>
          Save note
        </button>
      </div>
    </motion.article>
  );
}

function Meta({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className='min-w-0'>
      <dt className='text-[11px] font-semibold uppercase tracking-wider text-slate-400'>{label}</dt>
      <dd className='mt-0.5 truncate font-medium text-headingColor'>{value}</dd>
    </div>
  );
}

export default AdminInbox;
