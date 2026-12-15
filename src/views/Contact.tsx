'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck2,
  Check,
  Clock,
  Copy,
  CreditCard,
  HelpCircle,
  LifeBuoy,
  Lightbulb,
  Mail,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { useSendContactMessage } from '@/Hook/useContact';
import { CONTACT_TOPICS, type ContactTopic } from '@/services/contact.service';
import { handleAxiosError } from '@/utils/axiosError';
import { SUPPORT_EMAIL, SUPPORT_REPLY_WITHIN } from '@/constants/site';
import { BlurFade } from '@/components/ui/magic/BlurFade';
import { DotPattern } from '@/components/ui/magic/DotPattern';
import { ShineBorder } from '@/components/ui/magic/ShineBorder';
import { ShimmerButton } from '@/components/ui/magic/ShimmerButton';
import { WordRotate } from '@/components/ui/magic/WordRotate';

const MESSAGE_MIN = 20;
const MESSAGE_MAX = 3000;
const NEEDS_BOOKING_REF: ContactTopic[] = ['booking', 'payment'];

const TOPIC_ICON: Record<ContactTopic, LucideIcon> = {
  booking: CalendarCheck2,
  payment: CreditCard,
  technical: LifeBuoy,
  account: UserRound,
  doctors: Stethoscope,
  feedback: Lightbulb,
  other: HelpCircle,
};

type Errors = Partial<Record<'name' | 'email' | 'topic' | 'message', string>>;

const validate = (f: { name: string; email: string; topic: string; message: string }): Errors => {
  const e: Errors = {};
  if (!f.topic) e.topic = 'Please choose what your message is about.';
  if (f.name.trim().length < 2) e.name = 'Please tell us your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Please enter a valid email address.';
  if (f.message.trim().length < MESSAGE_MIN) e.message = `Please tell us a little more (at least ${MESSAGE_MIN} characters).`;
  else if (f.message.length > MESSAGE_MAX) e.message = `Please keep it under ${MESSAGE_MAX.toLocaleString()} characters.`;
  return e;
};

const FAQ: [string, ReactNode][] = [
  [
    'How quickly will you reply?',
    `Usually within ${SUPPORT_REPLY_WITHIN}. You’ll get an email straight away with a reference number, and we reply to the email address you give us.`,
  ],
  [
    'Can the support team give medical advice?',
    'No. Our support team helps with the service: bookings, payments, your account and technical problems. For medical questions, book a consultation with a doctor. In an emergency, call your local emergency number.',
  ],
  [
    'How do I cancel or move an appointment?',
    <>
      From <Link href='/users/profile/me?tab=appointments' className='font-semibold text-primaryColor hover:underline'>your appointments</Link>. How much is
      refunded depends on how long before the appointment you cancel; the{' '}
      <Link href='/cancellation-policy' className='font-semibold text-primaryColor hover:underline'>cancellation policy</Link> explains it.
    </>,
  ],
  [
    'Where is my refund?',
    'Refunds go back to the card or account you paid with and usually take 5–10 business days to show, depending on your bank. If it’s been longer, send us a message with your booking reference.',
  ],
  [
    'Is what I send private?',
    'Yes. Only the CareConnect support team can read your message. Please don’t include card numbers or passwords; we’ll never ask for them.',
  ],
];

export default function Contact() {
  const user = useAuthStore((s) => s.user);
  const send = useSendContactMessage();
  const cardRef = useRef<HTMLDivElement>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<ContactTopic | ''>('');
  const [bookingRef, setBookingRef] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [sent, setSent] = useState<{ reference: string; replyWithin: string; email: string } | null>(null);

  // Signed in: fill in who they are (they can still change it).
  useEffect(() => {
    if (!user) return;
    setName((n) => n || user.name || '');
    setEmail((e) => e || user.email || '');
  }, [user]);

  // ?topic=payment preselects a topic (links from elsewhere in the app).
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('topic');
    if (t && CONTACT_TOPICS.some((x) => x.value === t)) setTopic(t as ContactTopic);
  }, []);

  const errors = validate({ name, email, topic, message });
  const show = (k: keyof Errors) => (submitted || touched[k]) && errors[k];
  const blur = (k: keyof Errors) => () => setTouched((t) => ({ ...t, [k]: true }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) {
      const first = (['topic', 'name', 'email', 'message'] as const).find((k) => errors[k]);
      const el = first === 'topic' ? document.querySelector<HTMLElement>('[name="contact-topic"]') : document.getElementById(`contact-${first}`);
      el?.focus();
      return;
    }
    send.mutate(
      {
        name: name.trim(),
        email: email.trim(),
        topic: topic as ContactTopic,
        bookingRef: NEEDS_BOOKING_REF.includes(topic as ContactTopic) && bookingRef.trim() ? bookingRef.trim() : undefined,
        message: message.trim(),
        website,
      },
      {
        onSuccess: (d) => {
          setSent({ reference: d.ref, replyWithin: d.replyWithin, email: email.trim() });
          cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        },
        onError: (err) => toast.error(handleAxiosError(err)),
      }
    );
  };

  const reset = () => {
    setSent(null);
    setTopic('');
    setBookingRef('');
    setMessage('');
    setTouched({});
    setSubmitted(false);
  };

  return (
    <div className='bg-white'>
      {/* Contact: details on the left, the form on the right */}
      <section className='relative overflow-hidden'>
        <DotPattern className='text-primary-900/[0.09] [mask-image:radial-gradient(900px_circle_at_20%_0%,white,transparent_70%)]' />
        <div aria-hidden className='pointer-events-none absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-primary-100/50 blur-3xl' />

        <div className='container relative grid gap-12 pb-16 pt-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16 lg:pb-24 lg:pt-16'>
          {/* Left */}
          <BlurFade className='lg:pt-6'>
            <span className='inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50/80 px-3 py-1 text-xs font-semibold text-primary-800'>
              <span className='h-1.5 w-1.5 rounded-full bg-primaryColor' aria-hidden /> Contact support
            </span>
            <h1 className='mt-5 text-[2.15rem] font-semibold leading-[1.12] tracking-tight text-headingColor sm:text-[2.9rem]'>
              Get help with
              <br />
              <WordRotate words={['bookings', 'payments', 'refunds', 'your account', 'video calls']} className='text-primaryColor' />
            </h1>
            <p className='mt-5 max-w-md text-[16px] leading-7 text-textColor'>
              Tell us what&apos;s going on and a real person from our support team will get back to you, usually within {SUPPORT_REPLY_WITHIN}.
            </p>

            <ul className='mt-9 divide-y divide-slate-100 border-y border-slate-100'>
              <Channel icon={Mail} title='Email us'>
                <a href={`mailto:${SUPPORT_EMAIL}`} className='font-semibold text-headingColor break-all hover:text-primaryColor'>
                  {SUPPORT_EMAIL}
                </a>
              </Channel>
              <Channel icon={Clock} title='Response time'>
                <span className='font-semibold text-headingColor'>Usually within {SUPPORT_REPLY_WITHIN}</span>
              </Channel>
              <Channel icon={Stethoscope} title='Medical questions'>
                <Link href='/doctors' className='group inline-flex items-center gap-1 font-semibold text-headingColor hover:text-primaryColor'>
                  Book a consultation with a doctor <ArrowUpRight size={15} className='transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5' aria-hidden />
                </Link>
              </Channel>
            </ul>

            <p role='note' className='mt-6 flex items-start gap-2.5 text-sm leading-6 text-slate-500'>
              <AlertTriangle size={16} className='mt-1 shrink-0 text-red-500' aria-hidden />
              <span>
                <span className='font-semibold text-red-600'>Medical emergency?</span> Don&apos;t use this form. Call your local emergency number now.
              </span>
            </p>
          </BlurFade>

          {/* Right: the form */}
          <BlurFade delay={0.1}>
            <div ref={cardRef} className='relative scroll-mt-28 rounded-[28px] border border-slate-200/70 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_24px_60px_-12px_rgba(12,128,117,0.18)] sm:p-9'>
              <ShineBorder borderWidth={1.5} duration={12} shineColor={['#47b4aa', '#a7f3d0', '#0c8075']} />
              <AnimatePresence mode='wait' initial={false}>
                {sent ? (
                  <Sent key='sent' {...sent} onAgain={reset} />
                ) : (
                  <motion.form key='form' noValidate onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <h2 className='text-xl font-semibold text-headingColor'>Send us a message</h2>
                    <p className='mt-1 text-sm text-slate-500'>All fields are required unless marked optional.</p>

                    {/* Topic pills */}
                    <fieldset className='mt-7'>
                      <legend className='text-sm font-semibold text-headingColor'>What can we help with?</legend>
                      <div role='radiogroup' aria-describedby={show('topic') ? 'contact-topic-error' : undefined} className='mt-3 flex flex-wrap gap-2'>
                        {CONTACT_TOPICS.map((t) => {
                          const Icon = TOPIC_ICON[t.value];
                          const active = topic === t.value;
                          return (
                            <label
                              key={t.value}
                              className={`relative inline-flex cursor-pointer select-none items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primaryColor/20 ${
                                active
                                  ? 'border-primaryColor bg-primaryColor text-white shadow-sm shadow-primaryColor/25'
                                  : 'border-slate-200 bg-white text-slate-600 hover:border-primaryColor/50 hover:text-headingColor'
                              }`}
                            >
                              <input
                                type='radio'
                                name='contact-topic'
                                value={t.value}
                                checked={active}
                                onChange={() => {
                                  setTopic(t.value);
                                  setTouched((x) => ({ ...x, topic: true }));
                                }}
                                className='sr-only'
                              />
                              <Icon size={15} aria-hidden className={active ? 'text-white' : 'text-primaryColor'} />
                              {t.label}
                            </label>
                          );
                        })}
                      </div>
                      {show('topic') && (
                        <p id='contact-topic-error' className='mt-2 text-xs font-medium text-red-600'>
                          {errors.topic}
                        </p>
                      )}
                    </fieldset>

                    <div className='mt-6 grid gap-5 sm:grid-cols-2'>
                      <Field id='contact-name' label='Your name' error={show('name')}>
                        <input
                          id='contact-name'
                          autoComplete='name'
                          value={name}
                          maxLength={80}
                          onChange={(e) => setName(e.target.value)}
                          onBlur={blur('name')}
                          aria-invalid={Boolean(show('name'))}
                          aria-describedby={show('name') ? 'contact-name-error' : undefined}
                          className={inputCls(Boolean(show('name')))}
                          placeholder='Full name'
                        />
                      </Field>
                      <Field id='contact-email' label='Email address' error={show('email')}>
                        <input
                          id='contact-email'
                          type='email'
                          inputMode='email'
                          autoComplete='email'
                          value={email}
                          maxLength={200}
                          onChange={(e) => setEmail(e.target.value)}
                          onBlur={blur('email')}
                          aria-invalid={Boolean(show('email'))}
                          aria-describedby={show('email') ? 'contact-email-error' : undefined}
                          className={inputCls(Boolean(show('email')))}
                          placeholder='you@example.com'
                        />
                      </Field>
                    </div>

                    <AnimatePresence initial={false}>
                      {NEEDS_BOOKING_REF.includes(topic as ContactTopic) && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className='overflow-hidden'>
                          <div className='pt-5'>
                            <Field id='contact-booking' label='Booking reference' optional hint='The 8 characters on your booking, e.g. 9F3A21BC.'>
                              <input
                                id='contact-booking'
                                value={bookingRef}
                                maxLength={40}
                                onChange={(e) => setBookingRef(e.target.value.toUpperCase())}
                                aria-describedby='contact-booking-hint'
                                className={`${inputCls(false)} uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal`}
                                placeholder='If you have one'
                              />
                            </Field>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className='mt-5'>
                      <Field id='contact-message' label='Message' error={show('message')}>
                        <textarea
                          id='contact-message'
                          rows={5}
                          value={message}
                          maxLength={MESSAGE_MAX}
                          onChange={(e) => setMessage(e.target.value)}
                          onBlur={blur('message')}
                          aria-invalid={Boolean(show('message'))}
                          aria-describedby={`${show('message') ? 'contact-message-error ' : ''}contact-message-count`}
                          className={`${inputCls(Boolean(show('message')))} resize-y leading-6`}
                          placeholder='Tell us what happened and what you’d like us to do.'
                        />
                      </Field>
                      <div className='mt-1.5 flex justify-between gap-3 text-xs text-slate-400'>
                        <span>Please don&apos;t include card numbers, passwords or medical details.</span>
                        <span id='contact-message-count' className='shrink-0 tabular-nums' aria-live='polite'>
                          {message.trim().length < MESSAGE_MIN ? `${MESSAGE_MIN - message.trim().length} more` : `${message.length.toLocaleString()}/${MESSAGE_MAX.toLocaleString()}`}
                        </span>
                      </div>
                    </div>

                    {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
                    <div aria-hidden className='absolute -left-[9999px] h-px w-px overflow-hidden'>
                      <label>
                        Website
                        <input tabIndex={-1} autoComplete='off' value={website} onChange={(e) => setWebsite(e.target.value)} />
                      </label>
                    </div>

                    <ShimmerButton type='submit' disabled={send.isPending} className='mt-7 h-12 w-full text-[15px] font-semibold disabled:cursor-wait disabled:opacity-70'>
                      {send.isPending ? (
                        'Sending…'
                      ) : (
                        <span className='inline-flex items-center gap-2'>
                          Send message <Send size={16} aria-hidden />
                        </span>
                      )}
                    </ShimmerButton>
                    <p className='mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400'>
                      <ShieldCheck size={14} className='text-primaryColor' aria-hidden />
                      Only our support team can read your message.
                    </p>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </BlurFade>
        </div>
      </section>

      <Faq />
    </div>
  );
}

const inputCls = (invalid: boolean) =>
  `w-full rounded-xl border bg-slate-50/60 px-4 py-3 text-[15px] text-headingColor outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-4 ${
    invalid ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-slate-200 hover:border-slate-300 focus:border-primaryColor focus:ring-primaryColor/15'
  }`;

function Field({ id, label, optional, hint, error, children }: { id: string; label: string; optional?: boolean; hint?: string; error?: string | false; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className='mb-1.5 flex items-baseline justify-between gap-2 text-sm font-semibold text-headingColor'>
        {label}
        {optional && <span className='text-xs font-normal text-slate-400'>Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className='mt-1.5 text-xs font-medium text-red-600'>
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className='mt-1.5 text-xs text-slate-400'>
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function Channel({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <li className='flex items-center gap-4 py-4'>
      <span className='grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-primary-100 bg-primary-50 text-primaryColor' aria-hidden>
        <Icon size={19} />
      </span>
      <span className='min-w-0 text-[15px]'>
        <span className='block text-xs font-medium uppercase tracking-wider text-slate-400'>{title}</span>
        <span className='mt-0.5 block'>{children}</span>
      </span>
    </li>
  );
}

function Sent({ reference, replyWithin, email, onAgain }: { reference: string; replyWithin: string; email: string; onAgain: () => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the reference is still on screen */
    }
  };
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className='flex flex-col items-center py-10 text-center' role='status' aria-live='polite'>
      <motion.span
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 18 }}
        className='relative grid h-16 w-16 place-items-center rounded-full bg-primaryColor text-white shadow-lg shadow-primaryColor/30'
      >
        <span className='absolute inset-0 animate-ping rounded-full bg-primaryColor/30 [animation-iteration-count:2]' aria-hidden />
        <Check size={30} strokeWidth={2.5} aria-hidden />
      </motion.span>
      <h2 className='mt-6 text-2xl font-semibold text-headingColor'>Message sent</h2>
      <p className='mt-2 max-w-sm text-sm leading-6 text-textColor'>
        We&apos;ve emailed a copy to <span className='font-semibold text-headingColor'>{email}</span> and we usually reply within {replyWithin}.
      </p>
      <div className='mt-7 inline-flex items-center gap-3 rounded-2xl border border-dashed border-primaryColor/40 bg-primary-50/60 px-5 py-3'>
        <span className='text-left'>
          <span className='block text-[11px] font-semibold uppercase tracking-wider text-primary-700'>Your reference</span>
          <span className='font-mono text-lg font-semibold tracking-wider text-headingColor'>{reference}</span>
        </span>
        <button type='button' onClick={copy} aria-label='Copy reference' className='grid h-9 w-9 cursor-pointer place-items-center rounded-xl text-primaryColor hover:bg-white'>
          {copied ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />}
        </button>
      </div>
      <p className='mt-3 text-xs text-slate-400'>Mention it if you contact us again about this.</p>
      <button type='button' onClick={onAgain} className='mt-7 inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-primaryColor hover:underline'>
        Send another message <ArrowRight size={15} aria-hidden />
      </button>
    </motion.div>
  );
}

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className='border-t border-slate-100 bg-[#f6faf9]'>
      <div className='container grid gap-10 py-16 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16 lg:py-24'>
        <div>
          <h2 className='text-[1.9rem] font-semibold leading-tight tracking-tight text-headingColor sm:text-4xl'>Frequently asked questions</h2>
          <p className='mt-4 max-w-sm text-[15px] leading-7 text-textColor'>Quick answers to what people ask us most. Still stuck? The form above reaches a real person.</p>
          <ul className='mt-8 space-y-1 text-[15px]'>
            {[
              ['/users/profile/me?tab=appointments', 'Manage your appointments'],
              ['/cancellation-policy', 'Cancellation and refund policy'],
              ['/forgot-password', 'Reset your password'],
              ['/doctors', 'Find a doctor'],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className='group inline-flex items-center gap-2 py-1.5 font-medium text-headingColor hover:text-primaryColor'>
                  {label}
                  <ArrowRight size={15} className='text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-primaryColor' aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className='divide-y divide-slate-200/70 border-y border-slate-200/70'>
          {FAQ.map(([q, a], i) => (
            <div key={q}>
              <button
                type='button'
                id={`faq-${i}`}
                aria-expanded={open === i}
                aria-controls={`faq-panel-${i}`}
                onClick={() => setOpen(open === i ? null : i)}
                className='flex w-full cursor-pointer items-center justify-between gap-6 py-5 text-left text-[16px] font-semibold text-headingColor hover:text-primaryColor'
              >
                {q}
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition ${open === i ? 'border-primaryColor bg-primaryColor text-white' : 'border-slate-200 text-slate-500'}`} aria-hidden>
                  {open === i ? <Minus size={14} /> : <Plus size={14} />}
                </span>
              </button>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div
                    id={`faq-panel-${i}`}
                    role='region'
                    aria-labelledby={`faq-${i}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className='overflow-hidden'
                  >
                    <p className='pb-6 pr-12 text-[15px] leading-7 text-textColor'>{a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
