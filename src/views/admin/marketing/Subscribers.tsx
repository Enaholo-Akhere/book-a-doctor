'use client';
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Download, Search, Tag, Trash2, Upload, UserMinus, UserPlus, X } from 'lucide-react';
import { primaryBtn, secondaryBtn } from '@/components/dashboard/shared/ui';
import {
  useAddSubscriber,
  useBulkSubscribers,
  useDeleteSubscriber,
  useImportSubscribers,
  useMarketingTags,
  useSubscribers,
  useUpdateSubscriber,
} from '@/Hook/useMarketing';
import { downloadSubscribersCsv, SOURCE_LABEL, type Subscriber, type SubscriberSource, type SubscriberStatus } from '@/services/marketing.service';
import { handleAxiosError } from '@/utils/axiosError';
import Modal from '../Modal';
import { MarketingFrame, Pager, SubscriberBadge, date, dateTime, input, num, panel, pill } from './shared';

/** "Lagos, NG" from the estimated sign-up location. */
const placeOf = (s: Subscriber) => [s.location?.city, s.location?.country].filter(Boolean).join(', ');
const isMinor = (s: Subscriber) => Boolean(s.minorUntil && new Date(s.minorUntil) > new Date());
import { parseCsv } from './csv';

const STATUS_TABS: { value: SubscriberStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'subscribed', label: 'Subscribed' },
  { value: 'pending', label: 'Awaiting verification' },
  { value: 'unsubscribed', label: 'Unsubscribed' },
  { value: 'bounced', label: 'Bounced' },
];

const splitTags = (s: string) =>
  s
    .split(/[,\n]/)
    .map((t) => t.trim())
    .filter(Boolean);

const barBtn =
  'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold text-white/90 transition hover:bg-white/15 disabled:opacity-50';

const fail = (e: unknown) => toast.error(handleAxiosError(e));

/** The mailing list: filter, tag, unsubscribe, delete, add, import and export. */
const Subscribers = () => {
  const params = useSearchParams();
  const [status, setStatus] = useState<SubscriberStatus | ''>('');
  const [source, setSource] = useState<SubscriberSource | ''>((params?.get('source') as SubscriberSource) || '');
  const [tag, setTag] = useState('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [modal, setModal] = useState<null | 'add' | 'import' | 'bulkTag'>(null);
  const [open, setOpen] = useState<Subscriber | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearch(q.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [q]);

  const filter = { status, source, tag, q: search };
  const { data, isLoading, isError, error, isFetching } = useSubscribers({ ...filter, page });
  const { data: tags } = useMarketingTags();
  const bulk = useBulkSubscribers();

  // A new filter or page starts a fresh selection.
  const key = JSON.stringify([status, source, tag, search, page]);
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setSelected(new Set());
  }

  const items = data?.items ?? [];
  const allOnPage = items.length > 0 && items.every((s) => selected.has(s._id));
  const toggleAll = () => setSelected(allOnPage ? new Set() : new Set(items.map((s) => s._id)));
  const toggle = (id: string) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const runBulk = (action: 'unsubscribe' | 'delete' | 'addTag' | 'removeTag', t?: string) => {
    if (action === 'delete' && !window.confirm(`Permanently erase ${selected.size} subscriber(s)? This can't be undone.`)) return;
    if (action === 'unsubscribe' && !window.confirm(`Unsubscribe ${selected.size} subscriber(s)? They'll get no more campaigns.`)) return;
    bulk.mutate(
      { ids: [...selected], action, tag: t },
      {
        onSuccess: (r) => {
          toast.success(r.deleted !== undefined ? `${r.deleted} erased` : `${r.updated ?? 0} updated`);
          setSelected(new Set());
          setModal(null);
        },
        onError: fail,
      },
    );
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadSubscribersCsv(filter);
    } catch (e) {
      fail(e);
    } finally {
      setExporting(false);
    }
  };

  const counts = data?.counts ?? {};
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <MarketingFrame
      title='Subscribers'
      subtitle='Everyone who agreed to receive your emails. Only "Subscribed" people get campaigns.'
      actions={
        <>
          <button type='button' className={pill} onClick={exportCsv} disabled={exporting}>
            <Download size={16} /> {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
          <button type='button' className={pill} onClick={() => setModal('import')}>
            <Upload size={16} /> Import CSV
          </button>
          <button type='button' className={`${pill} !border-primary-950 !bg-primary-950 !text-white hover:!bg-primary-900`} onClick={() => setModal('add')}>
            <UserPlus size={16} /> Add subscriber
          </button>
        </>
      }
    >
      <div className={`${panel} overflow-hidden`}>
        <div className='space-y-3 border-b border-slate-100 p-4'>
          <div role='tablist' aria-label='Filter by status' className='flex gap-1 overflow-x-auto rounded-full bg-slate-100/80 p-1 [scrollbar-width:none]'>
            {STATUS_TABS.map((t) => {
              const n = t.value ? counts[t.value] ?? 0 : total;
              return (
                <button
                  key={t.value || 'all'}
                  type='button'
                  role='tab'
                  aria-selected={status === t.value}
                  onClick={() => {
                    setStatus(t.value);
                    setPage(1);
                  }}
                  className={`cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                    status === t.value ? 'bg-white text-headingColor shadow-sm' : 'text-slate-500 hover:text-headingColor'
                  }`}
                >
                  {t.label} <span className='ml-1 tabular-nums text-slate-400'>{num(n)}</span>
                </button>
              );
            })}
          </div>
          <div className='flex flex-wrap gap-2'>
            <label className='relative min-w-[220px] flex-1'>
              <span className='sr-only'>Search subscribers</span>
              <Search size={16} className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400' aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder='Search name or email…' className={`${input} rounded-full py-2 pl-9`} />
            </label>
            <label>
              <span className='sr-only'>Source</span>
              <select
                value={source}
                onChange={(e) => {
                  setSource(e.target.value as SubscriberSource | '');
                  setPage(1);
                }}
                className={`${input} rounded-full py-2`}
              >
                <option value=''>All sources</option>
                {(Object.keys(SOURCE_LABEL) as SubscriberSource[]).map((s) => (
                  <option key={s} value={s}>
                    {SOURCE_LABEL[s]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className='sr-only'>Tag</span>
              <select
                value={tag}
                onChange={(e) => {
                  setTag(e.target.value);
                  setPage(1);
                }}
                className={`${input} rounded-full py-2`}
              >
                <option value=''>All tags</option>
                {tags?.map((t) => (
                  <option key={t.tag} value={t.tag}>
                    {t.tag} ({t.count})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>


        <div className={`overflow-x-auto transition-opacity ${isFetching && !isLoading ? 'opacity-60' : ''}`}>
          <table className='w-full min-w-[760px] text-left text-sm'>
            <thead className='text-xs uppercase tracking-wide text-slate-500'>
              <tr className='border-b border-slate-100'>
                <th className='w-10 px-4 py-3'>
                  <input type='checkbox' aria-label='Select all on this page' checked={allOnPage} onChange={toggleAll} className='h-4 w-4 accent-primaryColor' />
                </th>
                <th className='px-2 py-3 font-semibold'>Subscriber</th>
                <th className='px-2 py-3 font-semibold'>Status</th>
                <th className='px-2 py-3 font-semibold'>Source</th>
                <th className='px-2 py-3 font-semibold'>Location</th>
                <th className='px-2 py-3 font-semibold'>Tags</th>
                <th className='px-2 py-3 text-right font-semibold'>Opens / sent</th>
                <th className='px-4 py-3 text-right font-semibold'>Joined</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-slate-100'>
              {isLoading &&
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className='px-4 py-3'>
                      <div className='h-6 animate-pulse rounded-lg bg-slate-100' />
                    </td>
                  </tr>
                ))}
              {isError && (
                <tr>
                  <td colSpan={8} className='px-4 py-10 text-center text-red-700'>
                    {handleAxiosError(error)}
                  </td>
                </tr>
              )}
              {!isLoading && !isError && items.length === 0 && (
                <tr>
                  <td colSpan={8} className='px-4 py-14 text-center text-slate-500'>
                    {total === 0 ? 'No subscribers yet. Players who opt in on the game will appear here.' : 'Nobody matches these filters.'}
                  </td>
                </tr>
              )}
              {items.map((s) => (
                <tr key={s._id} className={`cursor-pointer hover:bg-slate-50/70 ${selected.has(s._id) ? 'bg-primary-50/60' : ''}`} onClick={() => setOpen(s)}>
                  <td className='px-4 py-3' onClick={(e) => e.stopPropagation()}>
                    <input type='checkbox' aria-label={`Select ${s.email}`} checked={selected.has(s._id)} onChange={() => toggle(s._id)} className='h-4 w-4 accent-primaryColor' />
                  </td>
                  <td className='px-2 py-3'>
                    <span className='block font-semibold text-headingColor'>{s.name || '—'}</span>
                    <span className='block text-slate-500'>{s.email}</span>
                  </td>
                  <td className='whitespace-nowrap px-2 py-3'>
                    <SubscriberBadge status={s.status} />
                  </td>
                  <td className='px-2 py-3 text-slate-600'>{SOURCE_LABEL[s.source]}</td>
                  <td className='px-2 py-3 text-slate-600'>
                    <span className='block'>{placeOf(s) || '–'}</span>
                    {isMinor(s) && <span className='mt-0.5 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700'>Under 18</span>}
                  </td>
                  <td className='px-2 py-3'>
                    <div className='flex max-w-[220px] flex-wrap gap-1'>
                      {s.tags.slice(0, 3).map((t) => (
                        <span key={t} className='rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600'>
                          {t}
                        </span>
                      ))}
                      {s.tags.length > 3 && <span className='text-xs text-slate-400'>+{s.tags.length - 3}</span>}
                    </div>
                  </td>
                  <td className='px-2 py-3 text-right tabular-nums text-slate-600'>
                    {s.stats?.opened ?? 0} / {s.stats?.sent ?? 0}
                  </td>
                  <td className='px-4 py-3 text-right text-slate-500'>{date(s.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
      </div>

      {/* Floats over the page, so selecting a row never moves the rows under the pointer. */}
      <AnimatePresence>
        {selected.size > 0 && (
          <motion.div
            role='toolbar'
            aria-label='Selected subscribers'
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className='fixed inset-x-3 bottom-4 z-40 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-2 rounded-full bg-primary-950 py-2 pl-5 pr-2 text-sm text-white shadow-2xl'
          >
            <span className='font-semibold'>{selected.size} selected</span>
            <button type='button' className={barBtn} onClick={() => setModal('bulkTag')} disabled={bulk.isPending}>
              <Tag size={15} /> Tag
            </button>
            <button type='button' className={barBtn} onClick={() => runBulk('unsubscribe')} disabled={bulk.isPending}>
              <UserMinus size={15} /> Unsubscribe
            </button>
            <button type='button' className={`${barBtn} hover:!bg-red-500/30`} onClick={() => runBulk('delete')} disabled={bulk.isPending}>
              <Trash2 size={15} /> Erase
            </button>
            <button type='button' aria-label='Clear selection' className={barBtn} onClick={() => setSelected(new Set())}>
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {modal === 'add' && <AddModal onClose={() => setModal(null)} />}
      {modal === 'import' && <ImportModal onClose={() => setModal(null)} />}
      {modal === 'bulkTag' && <BulkTagModal count={selected.size} busy={bulk.isPending} onClose={() => setModal(null)} onApply={(a, t) => runBulk(a, t)} />}
      {open && <SubscriberModal s={open} onClose={() => setOpen(null)} />}
    </MarketingFrame>
  );
};

const AddModal = ({ onClose }: { onClose: () => void }) => {
  const add = useAddSubscriber();
  const [consent, setConsent] = useState(false);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    add.mutate(
      { email: String(f.get('email')), name: String(f.get('name') || '') || undefined, tags: splitTags(String(f.get('tags') || '')), consentConfirmed: true },
      {
        onSuccess: () => {
          toast.success('Subscriber added');
          onClose();
        },
        onError: fail,
      },
    );
  };
  return (
    <Modal title='Add a subscriber' onClose={onClose}>
      <form onSubmit={submit} className='space-y-3'>
        <input name='email' type='email' required placeholder='Email' className={input} autoFocus />
        <input name='name' placeholder='Name (optional)' className={input} />
        <input name='tags' placeholder='Tags, comma separated (optional)' className={input} />
        <label className='flex items-start gap-2.5 rounded-xl bg-amber-50 p-3 text-sm text-amber-900'>
          <input type='checkbox' checked={consent} onChange={(e) => setConsent(e.target.checked)} className='mt-0.5 h-4 w-4 accent-primaryColor' />
          This person agreed to receive marketing email from CareConnect.
        </label>
        <div className='flex justify-end gap-2 pt-2'>
          <button type='button' className={secondaryBtn} onClick={onClose}>
            Cancel
          </button>
          <button type='submit' className={primaryBtn} disabled={!consent || add.isPending}>
            {add.isPending ? 'Adding…' : 'Add subscriber'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const ImportModal = ({ onClose }: { onClose: () => void }) => {
  const imp = useImportSubscribers();
  const [file, setFile] = useState<{ name: string; rows: { email: string; name?: string; tags?: string[] }[]; skipped: number } | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [tags, setTags] = useState('');
  const [consent, setConsent] = useState(false);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    setParseError(null);
    setFile(null);
    if (!f) return;
    if (f.size > 4 * 1024 * 1024) return setParseError('That file is over 4 MB. Split it into smaller files.');
    try {
      const { rows, skipped } = parseCsv(await f.text());
      if (!rows.length) return setParseError('No email addresses found. The file needs a column called "email".');
      setFile({ name: f.name, rows, skipped });
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Could not read that file');
    }
  };

  const submit = () =>
    file &&
    imp.mutate(
      { rows: file.rows, tags: splitTags(tags), fileName: file.name, consentConfirmed: true },
      {
        onSuccess: (r) => {
          toast.success(`${num(r.added)} added, ${num(r.updated)} already on the list${r.invalid ? `, ${num(r.invalid)} invalid` : ''}`);
          onClose();
        },
        onError: fail,
      },
    );

  return (
    <Modal
      title='Import subscribers'
      onClose={onClose}
      footer={
        <>
          <button type='button' className={secondaryBtn} onClick={onClose}>
            Cancel
          </button>
          <button type='button' className={primaryBtn} disabled={!file || !consent || imp.isPending} onClick={submit}>
            {imp.isPending ? 'Importing…' : file ? `Import ${num(file.rows.length)}` : 'Import'}
          </button>
        </>
      }
    >
      <div className='space-y-4 text-sm'>
        <p className='text-slate-600'>
          A CSV with an <strong>email</strong> column, and optionally <strong>name</strong> and <strong>tags</strong>. People already on the list only get the new tags;
          nobody who unsubscribed is ever resubscribed by an import.
        </p>
        <label className='flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 px-4 py-8 text-center hover:border-primaryColor'>
          <Upload className='text-primaryColor' />
          <span className='font-semibold text-headingColor'>{file ? file.name : 'Choose a CSV file'}</span>
          {file && (
            <span className='text-slate-500'>
              {num(file.rows.length)} people found{file.skipped ? ` · ${num(file.skipped)} rows without an email skipped` : ''}
            </span>
          )}
          <input type='file' accept='.csv,text/csv' className='sr-only' onChange={onFile} />
        </label>
        {parseError && (
          <p role='alert' className='rounded-xl bg-red-50 p-3 text-red-700'>
            {parseError}
          </p>
        )}
        <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder='Tag everyone in this file (optional), e.g. clinic-event' className={input} />
        <label className='flex items-start gap-2.5 rounded-xl bg-amber-50 p-3 text-amber-900'>
          <input type='checkbox' checked={consent} onChange={(e) => setConsent(e.target.checked)} className='mt-0.5 h-4 w-4 accent-primaryColor' />
          Everyone in this file agreed to receive marketing email from CareConnect. (Importing people who didn&apos;t is against anti-spam and data-protection law.)
        </label>
      </div>
    </Modal>
  );
};

const BulkTagModal = ({ count, busy, onClose, onApply }: { count: number; busy: boolean; onClose: () => void; onApply: (a: 'addTag' | 'removeTag', t: string) => void }) => {
  const [t, setT] = useState('');
  return (
    <Modal
      title={`Tag ${count} subscriber${count === 1 ? '' : 's'}`}
      onClose={onClose}
      footer={
        <>
          <button type='button' className={secondaryBtn} disabled={!t.trim() || busy} onClick={() => onApply('removeTag', t)}>
            Remove tag
          </button>
          <button type='button' className={primaryBtn} disabled={!t.trim() || busy} onClick={() => onApply('addTag', t)}>
            Add tag
          </button>
        </>
      }
    >
      <input value={t} onChange={(e) => setT(e.target.value)} placeholder='e.g. vip' className={input} autoFocus />
    </Modal>
  );
};

/** One subscriber: their consent record, activity, tags, and actions. */
const SubscriberModal = ({ s, onClose }: { s: Subscriber; onClose: () => void }) => {
  const update = useUpdateSubscriber();
  const del = useDeleteSubscriber();
  const [tags, setTags] = useState(s.tags);
  const [newTag, setNewTag] = useState('');
  const dirty = useMemo(() => tags.join('|') !== s.tags.join('|'), [tags, s.tags]);

  const save = (patch: Parameters<typeof update.mutate>[0], done: string) =>
    update.mutate(patch, {
      onSuccess: () => {
        toast.success(done);
        onClose();
      },
      onError: fail,
    });

  const erase = () => {
    if (!window.confirm(`Permanently erase ${s.email}? Use this for data-deletion requests. It can't be undone.`)) return;
    del.mutate(s._id, {
      onSuccess: () => {
        toast.success('Subscriber erased');
        onClose();
      },
      onError: fail,
    });
  };

  return (
    <Modal
      title={s.name || s.email}
      onClose={onClose}
      footer={
        <>
          <button type='button' className={`${secondaryBtn} mr-auto !text-red-700`} onClick={erase} disabled={del.isPending}>
            <Trash2 size={15} /> Erase
          </button>
          {s.status === 'subscribed' || s.status === 'pending' ? (
            <button type='button' className={secondaryBtn} onClick={() => save({ id: s._id, status: 'unsubscribed' }, 'Unsubscribed')} disabled={update.isPending}>
              Unsubscribe
            </button>
          ) : s.status === 'unsubscribed' ? (
            <button
              type='button'
              className={secondaryBtn}
              onClick={() => window.confirm('Only resubscribe someone who asked you to. Continue?') && save({ id: s._id, status: 'subscribed' }, 'Resubscribed')}
              disabled={update.isPending}
            >
              Resubscribe
            </button>
          ) : null}
          <button type='button' className={primaryBtn} disabled={!dirty || update.isPending} onClick={() => save({ id: s._id, tags }, 'Tags saved')}>
            Save tags
          </button>
        </>
      }
    >
      <div className='space-y-5 text-sm'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className='text-slate-600'>{s.email}</span>
          <SubscriberBadge status={s.status} />
        </div>
        <dl className='grid grid-cols-3 gap-2 text-center'>
          {[
            ['Emails sent', s.stats?.sent ?? 0],
            ['Opened', s.stats?.opened ?? 0],
            ['Clicked', s.stats?.clicked ?? 0],
          ].map(([l, v]) => (
            <div key={l} className='rounded-xl bg-[#f7f6f3] px-2 py-3'>
              <dd className='text-xl font-semibold tabular-nums text-headingColor'>{v}</dd>
              <dt className='text-xs text-slate-500'>{l}</dt>
            </div>
          ))}
        </dl>
        <div>
          <p className='mb-2 font-semibold text-headingColor'>Tags</p>
          <div className='flex flex-wrap gap-1.5'>
            {tags.map((t) => (
              <span key={t} className='inline-flex items-center gap-1 rounded-full bg-slate-100 py-0.5 pl-2.5 pr-1 text-xs text-slate-700'>
                {t}
                <button type='button' aria-label={`Remove ${t}`} className='cursor-pointer rounded-full p-0.5 hover:bg-slate-200' onClick={() => setTags(tags.filter((x) => x !== t))}>
                  <X size={12} />
                </button>
              </span>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const t = newTag.trim().toLowerCase().replace(/\s+/g, '-');
                if (t && !tags.includes(t)) setTags([...tags, t]);
                setNewTag('');
              }}
            >
              <input value={newTag} onChange={(e) => setNewTag(e.target.value)} placeholder='+ add tag' className='w-28 rounded-full border border-dashed border-slate-300 px-2.5 py-0.5 text-xs outline-none focus:border-primaryColor' />
            </form>
          </div>
        </div>
        <div className='rounded-xl border border-slate-100 p-4'>
          <p className='mb-2 font-semibold text-headingColor'>Consent record</p>
          <dl className='grid grid-cols-[120px_1fr] gap-x-3 gap-y-1.5 text-slate-600'>
            <dt className='text-slate-400'>Source</dt>
            <dd>
              {SOURCE_LABEL[s.source]}
              {s.sourceDetail ? ` · ${s.sourceDetail}` : ''}
            </dd>
            <dt className='text-slate-400'>Agreed</dt>
            <dd>{dateTime(s.consent?.at)}</dd>
            <dt className='text-slate-400'>How</dt>
            <dd>{s.consent?.method ?? '–'}</dd>
            <dt className='text-slate-400'>Wording</dt>
            <dd>{s.consent?.text ? `“${s.consent.text}”` : '–'}</dd>
            <dt className='text-slate-400'>IP address</dt>
            <dd>{s.consent?.ip ?? '–'}</dd>
            <dt className='text-slate-400'>Location</dt>
            <dd>{placeOf(s) ? `${placeOf(s)} (estimated)` : '–'}</dd>
            {isMinor(s) && (
              <>
                <dt className='text-slate-400'>Under 18</dt>
                <dd>Kept out of campaigns until {date(s.minorUntil)}</dd>
              </>
            )}
            {s.unsubscribedAt && (
              <>
                <dt className='text-slate-400'>Unsubscribed</dt>
                <dd>
                  {dateTime(s.unsubscribedAt)}
                  {s.unsubscribeReason ? ` · “${s.unsubscribeReason}”` : ''}
                </dd>
              </>
            )}
            <dt className='text-slate-400'>Last emailed</dt>
            <dd>{dateTime(s.lastEmailedAt)}</dd>
          </dl>
        </div>
      </div>
    </Modal>
  );
};

export default Subscribers;
