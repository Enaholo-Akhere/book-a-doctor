"use client";

import { useState } from "react";
import {
  useActOnSayItReport,
  useSayItAnalytics,
  useSayItPayments,
  useSayItReports,
} from "@/Hook/useSayItReports";
import type {
  ProductSums,
  ReportAction,
  SayItAnalytics,
  SayItReport,
} from "@/services/sayit.service";
import { Sparkles } from "lucide-react";
import { AnimatedGridPattern } from "@/components/ui/magic/AnimatedGridPattern";
import { AnimatedShinyText } from "@/components/ui/magic/AnimatedShinyText";
import { BlurFade } from "@/components/ui/magic/BlurFade";
import { BorderBeam } from "@/components/ui/magic/BorderBeam";
import { CircularProgress } from "@/components/ui/magic/CircularProgress";
import { MagicCard } from "@/components/ui/magic/MagicCard";
import { NumberTicker } from "@/components/ui/magic/NumberTicker";
import {
  HBars,
  MonthlyRevenueChart,
  PRODUCT_COLOR,
  PRODUCT_NAME,
  ProductLegend,
  monthName,
  nairaExact,
} from "./SayItCharts";
import { Pager, darkPill, dateTime, panel, pill } from "./marketing/shared";
import GrowthPanel from "./SayItGrowth";

const ACTION_LABEL: Record<ReportAction, string> = {
  dismiss: "Dismissed",
  remove: "Messages removed",
  ban: "Sender banned",
};

const place = (r: SayItReport) =>
  [
    r.sender.location?.city,
    r.sender.location?.region,
    r.sender.location?.country,
  ]
    .filter(Boolean)
    .join(", ");

/** Conversations recipients reported on Say It: read them, see where the sender wrote from, and act. */
export default function SayItReports() {
  const [tab, setTab] = useState<"open" | "reviewed" | "revenue">("revenue");
  const reviewed = tab === "reviewed";
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useSayItReports({ page, reviewed });

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:py-8">
      <header className="mb-6">
        <h1 className="text-[28px] font-semibold tracking-tight text-headingColor">
          {tab === "revenue" ? "Say It revenue" : "Say It reports"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {tab === "revenue"
            ? "Money from Say It Plus passes and chat unlocks, gross and net of Flutterwave’s fees, in naira; months follow Nigerian time."
            : "Conversations that recipients reported. The sender was blocked from messaging that person when it was reported. Sender IP addresses and locations are visible only here and are cleared 90 days after the message."}
        </p>
      </header>

      <div className="mb-4 flex gap-2" role="tablist">
        {(["revenue", "open", "reviewed"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => {
              setTab(t);
              setPage(1);
            }}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === t ? "bg-primary-950 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
          >
            {t === "open"
              ? "To review"
              : t === "reviewed"
                ? "Reviewed"
                : "Revenue"}
            {t === "open" && data && tab === "open" ? ` (${data.total})` : ""}
          </button>
        ))}
      </div>

      {tab === "revenue" ? (
        <Revenue />
      ) : isLoading ? (
        <p className={`${panel} p-10 text-center text-slate-500`}>
          Loading reports…
        </p>
      ) : isError ? (
        <p className={`${panel} p-10 text-center text-red-700`}>
          Couldn&apos;t load reports. Refresh to try again.
        </p>
      ) : !data?.reports.length ? (
        <p className={`${panel} p-10 text-center text-slate-500`}>
          {reviewed ? "No reviewed reports yet." : "Nothing to review. 🎉"}
        </p>
      ) : (
        <div className="space-y-4">
          {data.reports.map((r) => (
            <ReportCard key={r.id} r={r} />
          ))}
          <Pager page={data.page} pages={data.pages} onPage={setPage} />
        </div>
      )}
    </div>
  );
}

function ReportCard({ r }: { r: SayItReport }) {
  const act = useActOnSayItReport();
  const [confirm, setConfirm] = useState<ReportAction | null>(null);

  return (
    <article className={`${panel} space-y-4 p-5 sm:p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            Reported {dateTime(r.reportedAt)} by
          </p>
          <p className="font-semibold text-headingColor">
            {r.owner
              ? `${r.owner.name} · @${r.owner.handle}`
              : "Deleted account"}
            {r.owner && (
              <span className="ml-2 font-normal text-slate-500">
                {r.owner.email}
              </span>
            )}
          </p>
          {r.reason && (
            <p className="mt-1 text-sm text-slate-700">Reason: “{r.reason}”</p>
          )}
        </div>
        <dl className="rounded-2xl bg-slate-50 px-4 py-3 text-sm">
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Sender
          </dt>
          <dd className="font-mono text-slate-700">
            {r.sender.ip ?? "IP cleared"}
          </dd>
          <dd className="text-slate-600">{place(r) || "Location unknown"}</dd>
        </dl>
      </div>

      {r.messages.length ? (
        <ol className="space-y-2 rounded-2xl bg-slate-50 p-3">
          {r.messages.map((m) => (
            <li
              key={m.id}
              className={`flex ${m.from === "owner" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${m.from === "owner" ? "bg-primary-100 text-primary-950" : "bg-white text-slate-800 ring-1 ring-slate-200"}`}
              >
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {m.from === "owner" ? "Recipient" : "Anonymous sender"} ·{" "}
                  {dateTime(m.at)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">
          Messages removed.
        </p>
      )}

      {r.reviewedAt ? (
        <p className="text-sm text-slate-500">
          {ACTION_LABEL[r.reviewAction ?? "dismiss"]} · {dateTime(r.reviewedAt)}
        </p>
      ) : confirm ? (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-amber-50 p-3 text-sm">
          <span className="font-semibold text-amber-900">
            {confirm === "dismiss" &&
              "Dismiss this report? The messages stay as they are."}
            {confirm === "remove" && "Delete these messages for good?"}
            {confirm === "ban" &&
              "Delete these messages and stop this sender messaging anyone on Say It for 30 days?"}
          </span>
          <button
            type="button"
            className={pill}
            onClick={() => setConfirm(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={act.isPending}
            onClick={() =>
              act.mutate(
                { id: r.id, action: confirm },
                { onSuccess: () => setConfirm(null) },
              )
            }
            className="rounded-full bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-60"
          >
            {act.isPending ? "Working…" : "Confirm"}
          </button>
          {act.isError && (
            <span className="text-red-700">
              That didn&apos;t work. Try again.
            </span>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={pill}
            onClick={() => setConfirm("dismiss")}
          >
            Dismiss
          </button>
          <button
            type="button"
            className={pill}
            onClick={() => setConfirm("remove")}
          >
            Remove messages
          </button>
          <button
            type="button"
            onClick={() => setConfirm("ban")}
            className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            Ban sender 30 days
          </button>
        </div>
      )}
    </article>
  );
}

const money = (n: number, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(n);
const percent = (n: number | null) => (n === null ? "—" : `${n}%`);

type Period = "thisMonth" | "sixMonths" | "lifetime";
const PERIOD_LABEL: Record<Period, string> = {
  thisMonth: "This month",
  sixMonths: "Last 6 months",
  lifetime: "Lifetime",
};

/** Say It's money: headline numbers, monthly chart, the two passes compared, signals to act on, and every payment. */
function Revenue() {
  const { data: a, isLoading, isError } = useSayItAnalytics();

  if (isLoading)
    return (
      <p className={`${panel} p-10 text-center text-slate-500`}>
        Loading revenue…
      </p>
    );
  if (isError || !a)
    return (
      <p className={`${panel} p-10 text-center text-red-700`}>
        Couldn&apos;t load revenue. Refresh to try again.
      </p>
    );

  return (
    <div className="space-y-4">
      <RevenueHero a={a} />
      <BlurFade inView delay={0.05}>
        <NetPanel a={a} />
      </BlurFade>
      <BlurFade inView delay={0.05}>
        <GrowthPanel />
      </BlurFade>
      <BlurFade inView delay={0.05}>
        <MonthlyPanel a={a} />
      </BlurFade>
      <BlurFade inView delay={0.05}>
        <PassesPanel a={a} />
      </BlurFade>
      <Insights a={a} />
      <BlurFade inView delay={0.05}>
        <TopAreas a={a} />
      </BlurFade>
      <BlurFade inView delay={0.05}>
        <PaymentsTable />
      </BlurFade>
    </div>
  );
}

/** The headline: lifetime gross, this month, six months, and how the passes split. Styled like the doctors' Earnings hero. */
function RevenueHero({ a }: { a: SayItAnalytics }) {
  const change = a.gross.changeVsLastMonth;
  const thisMonthNote =
    change === null
      ? a.gross.thisMonth > 0
        ? "No sales the same days last month"
        : "No sales yet this month"
      : `${change >= 0 ? "▲" : "▼"} ${Math.abs(change)}% vs same days last month`;
  const life = a.periods.lifetime;
  const passes = life.plus7.count + life.plus30.count;
  const share = a.insights.thirtyDayShare;

  return (
    <BlurFade>
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-primary-950 via-primary-800 to-primary-600 p-6 text-white shadow-[0_20px_40px_-20px_rgba(3,44,41,0.6)] sm:p-8">
        <AnimatedGridPattern
          maxOpacity={0.1}
          width={32}
          height={32}
          className="text-white stroke-white/[0.06] [mask-image:radial-gradient(520px_circle_at_85%_20%,white,transparent)]"
        />
        <BorderBeam
          size={160}
          duration={10}
          colorFrom="#a7f3d0"
          colorTo="#ffffff"
        />
        <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur">
              <Sparkles size={13} className="text-primary-200" aria-hidden />
              <AnimatedShinyText tone="light">
                Say It · {a.insights.activePlus} Plus members active now
              </AnimatedShinyText>
            </span>
            <p className="mt-5 text-[13px] font-medium tracking-[0.14em] text-white/60 uppercase">
              Lifetime gross
            </p>
            <p className="mt-1 text-[46px] leading-none font-semibold tracking-tight sm:text-[60px]">
              <NumberTicker value={a.gross.lifetime} prefix="₦" />
            </p>
            <p className="mt-2 text-sm text-white/80">
              <span className="font-semibold text-emerald-200 tabular-nums">
                {nairaExact(a.net.lifetime)}
              </span>{" "}
              net after Flutterwave&apos;s fees
            </p>
            <p className="mt-2 max-w-md text-sm leading-6 text-white/65">
              Everything Say It has earned from Plus passes and chat unlocks,
              before Flutterwave&apos;s fees.
            </p>
            <dl className="mt-6 grid max-w-xl grid-cols-2 rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur sm:grid-cols-4 [&>div]:border-white/10 [&>div:nth-child(odd)]:border-r [&>div:nth-child(-n+2)]:border-b sm:[&>div]:border-r sm:[&>div]:border-b-0 sm:[&>div:last-child]:border-r-0">
              {[
                {
                  k: "This month",
                  v: money(a.gross.thisMonth),
                  note: thisMonthNote,
                  tone:
                    change === null
                      ? ""
                      : change >= 0
                        ? "text-emerald-200"
                        : "text-red-200",
                },
                {
                  k: "Last 6 months",
                  v: money(a.gross.sixMonths),
                  note: `${monthName(a.monthly[0].month)} – ${monthName(a.monthly[a.monthly.length - 1].month)}`,
                },
                { k: "Passes sold", v: String(passes), note: "Lifetime" },
                {
                  k: "Chats unlocked",
                  v: String(life.unlock.count),
                  note: money(life.unlock.amount),
                },
              ].map((x) => (
                <div key={x.k} className="px-3 py-3 sm:px-4">
                  <dt className="truncate text-[11px] tracking-wide text-white/55 uppercase">
                    {x.k}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold whitespace-nowrap tabular-nums sm:text-base">
                    {x.v}
                  </dd>
                  <dd
                    className={`mt-0.5 text-[11px] leading-4 ${x.tone || "text-white/55"}`}
                  >
                    {x.note}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex items-center gap-5 lg:flex-col lg:gap-3">
            <CircularProgress
              value={share ?? 0}
              max={100}
              primary="#a7f3d0"
              secondary="rgba(255,255,255,0.12)"
              strokeWidth={8}
              className="size-32 sm:size-40"
              label={
                share === null
                  ? "No passes sold yet"
                  : `${share}% of passes sold are the 30-day pass`
              }
            >
              <span className="text-3xl font-semibold tabular-nums sm:text-4xl">
                {share === null ? "—" : `${Math.round(share)}%`}
              </span>
              <span className="text-[11px] tracking-wide text-white/60 uppercase">
                30-day pass
              </span>
            </CircularProgress>
            <p className="max-w-[11rem] text-xs leading-5 text-white/70 lg:text-center">
              Share of Plus buyers who pick the ₦1,500 pass over the ₦500 one.
            </p>
          </div>
        </div>
      </section>
    </BlurFade>
  );
}

/** Gross, minus Flutterwave's fees, equals what Say It actually keeps. */
function NetPanel({ a }: { a: SayItAnalytics }) {
  const rows: { k: string; gross: number; fees: number; net: number }[] = [
    {
      k: "This month",
      gross: a.gross.thisMonth,
      fees: a.fees.thisMonth,
      net: a.net.thisMonth,
    },
    {
      k: "Last 6 months",
      gross: a.gross.sixMonths,
      fees: a.fees.sixMonths,
      net: a.net.sixMonths,
    },
    {
      k: "Lifetime",
      gross: a.gross.lifetime,
      fees: a.fees.lifetime,
      net: a.net.lifetime,
    },
  ];
  return (
    <section className={`${panel} p-5`} aria-labelledby="net-title">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="net-title" className="font-semibold text-headingColor">
            Net revenue
          </h2>
          <p className="text-xs text-slate-500">
            What Say It keeps after Flutterwave&apos;s payment fees.
          </p>
        </div>
        {a.fees.rate !== null && (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            Fees: {a.fees.rate}% of gross
          </span>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {rows.map((r) => (
          <div
            key={r.k}
            className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4"
          >
            <p className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
              {r.k}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-headingColor tabular-nums">
              <NumberTicker
                value={r.net}
                prefix="₦"
                decimalPlaces={r.net % 1 ? 2 : 0}
              />
            </p>
            <dl className="mt-3 space-y-1 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Gross</dt>
                <dd className="tabular-nums text-slate-700">
                  {money(r.gross)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Flutterwave fees</dt>
                <dd className="tabular-nums text-slate-700">
                  {r.fees ? `−${nairaExact(r.fees)}` : money(0)}
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
      {a.fees.estimatedPayments > 0 && (
        <p className="mt-3 text-xs leading-5 text-slate-500">
          {a.fees.estimatedPayments} payment
          {a.fees.estimatedPayments === 1 ? " was" : "s were"} made before fees
          were recorded; their fee is estimated at {a.fees.estimateRate}%
          (Flutterwave&apos;s 2% local rate plus VAT). Newer payments use the
          exact fee Flutterwave charged.
        </p>
      )}
    </section>
  );
}

function MonthlyPanel({ a }: { a: SayItAnalytics }) {
  const [table, setTable] = useState(false);
  return (
    <section className={`${panel} p-5`} aria-labelledby="monthly-title">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="monthly-title" className="font-semibold text-headingColor">
            Monthly gross, last 6 months
          </h2>
          <p className="text-xs text-slate-500">
            What each month brought in, and from which product.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTable((t) => !t)}
          className={pill}
          aria-pressed={table}
        >
          {table ? "Show chart" : "Show table"}
        </button>
      </div>
      {!table && (
        <div className="mb-3">
          <ProductLegend />
        </div>
      )}
      <MonthlyRevenueChart data={a.monthly} showTable={table} />
    </section>
  );
}

const passTotals = (sums: ProductSums) => ({
  plus7: sums.plus7,
  plus30: sums.plus30,
  passes: sums.plus7.count + sums.plus30.count,
});

/** ₦500 vs ₦1,500: which pass people buy, by count and by money, for a chosen period. */
function PassesPanel({ a }: { a: SayItAnalytics }) {
  const [period, setPeriod] = useState<Period>("sixMonths");
  const t = passTotals(a.periods[period]);
  const share = t.passes
    ? Math.round((t.plus30.count / t.passes) * 1000) / 10
    : null;
  const rows = (pick: "count" | "amount") =>
    (["plus7", "plus30"] as const).map((p) => ({
      key: p,
      name: PRODUCT_NAME[p],
      value: t[p][pick],
      color: PRODUCT_COLOR[p],
    }));

  return (
    <section className={`${panel} p-5`} aria-labelledby="passes-title">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="passes-title" className="font-semibold text-headingColor">
            ₦500 vs ₦1,500 passes
          </h2>
          <p className="text-xs text-slate-500">
            Which Plus pass people choose.
          </p>
        </div>
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Period"
        >
          {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={period === p ? darkPill : pill}
              aria-pressed={period === p}
            >
              {PERIOD_LABEL[p]}
            </button>
          ))}
        </div>
      </div>

      {t.passes === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          No passes sold in this period yet.
        </p>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Passes sold
              </h3>
              <HBars
                label="Passes sold"
                rows={rows("count")}
                format={(n) => `${n} sold`}
              />
            </div>
            <div>
              <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Gross earned
              </h3>
              <HBars
                label="Gross earned"
                rows={rows("amount")}
                format={money}
              />
            </div>
          </div>
          <p className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            <span className="font-semibold text-headingColor">
              {percent(share)}
            </span>{" "}
            of passes sold{" "}
            {period === "lifetime"
              ? "ever"
              : period === "thisMonth"
                ? "this month"
                : "in the last 6 months"}{" "}
            were the 30-day pass. One 30-day pass earns as much as three 7-day
            passes.
          </p>
        </>
      )}
    </section>
  );
}

/** Numbers to plan with. */
function Insights({ a }: { a: SayItAnalytics }) {
  const i = a.insights;
  const items: {
    label: string;
    value: number | null;
    unit: "pct" | "naira" | "count";
    note: string;
  }[] = [
    {
      label: "Plus checkout completion",
      value: i.checkoutCompletion.plus,
      unit: "pct",
      note: "Checkouts started that were paid. Low means people drop off at the price or the payment step.",
    },
    {
      label: "Unlock checkout completion",
      value: i.checkoutCompletion.unlock,
      unit: "pct",
      note: "Same, for senders unlocking a chat.",
    },
    {
      label: "Plus buyers who came back",
      value: i.repeatRate,
      unit: "pct",
      note: `${i.repeatPlusBuyers} of ${i.plusBuyers} bought another pass. Passes don't renew, so this is loyalty.`,
    },
    {
      label: "Plus conversion",
      value: i.plusConversion,
      unit: "pct",
      note: `Active Plus members out of ${i.receivers} people who have received a message.`,
    },
    {
      label: "Average per Plus buyer",
      value: i.averagePerPlusBuyer,
      unit: "naira",
      note: "Lifetime spend of each person who bought Plus.",
    },
    {
      label: "Chats that hit the free limit",
      value: i.chatsAtFreeLimit,
      unit: "count",
      note: `${i.chatsUnlocked} unlocked (${percent(i.unlockRate)}). Each one is a moment someone wanted to keep talking.`,
    },
  ];
  return (
    <section aria-labelledby="insights-title">
      <h2
        id="insights-title"
        className="mb-2 px-1 font-semibold text-headingColor"
      >
        Signals to plan with
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it, k) => (
          <BlurFade key={it.label} as="li" inView delay={0.06 * k}>
            <MagicCard className="h-full rounded-[22px]">
              <div className="p-5">
                <p className="text-sm text-slate-500">{it.label}</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight text-headingColor tabular-nums">
                  {it.value === null ? (
                    "—"
                  ) : (
                    <>
                      <NumberTicker
                        value={it.value}
                        decimalPlaces={
                          it.unit === "pct" && it.value % 1 !== 0 ? 1 : 0
                        }
                        prefix={it.unit === "naira" ? "₦" : ""}
                        delay={0.06 * k}
                      />
                      {it.unit === "pct" && "%"}
                    </>
                  )}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {it.note}
                </p>
              </div>
            </MagicCard>
          </BlurFade>
        ))}
      </ul>
    </section>
  );
}

function TopAreas({ a }: { a: SayItAnalytics }) {
  return (
    <section className={`${panel} p-5`} aria-labelledby="areas-title">
      <h2 id="areas-title" className="font-semibold text-headingColor">
        Where payments come from
      </h2>
      <p className="mb-4 text-xs text-slate-500">
        Approximate state or country at checkout, by gross. Estimated from the
        internet connection, so treat it as a guide.
      </p>
      {a.topAreas.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          No locations yet. They&apos;re recorded for payments from now on.
        </p>
      ) : (
        <HBars
          label="Gross by location"
          rows={a.topAreas.map((r) => ({
            key: r.area,
            name: r.area,
            value: r.amount,
            color: "#0c8075",
            note: `· ${r.count} paid`,
          }))}
          format={money}
        />
      )}
    </section>
  );
}

/** Every payment, newest first. */
function PaymentsTable() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useSayItPayments(page);
  if (isLoading)
    return (
      <p className={`${panel} p-10 text-center text-slate-500`}>
        Loading payments…
      </p>
    );
  if (isError || !data)
    return (
      <p className={`${panel} p-10 text-center text-red-700`}>
        Couldn&apos;t load payments. Refresh to try again.
      </p>
    );

  return (
    <section aria-labelledby="payments-title">
      <h2
        id="payments-title"
        className="mb-2 px-1 font-semibold text-headingColor"
      >
        Payments
      </h2>
      {!data.payments.length ? (
        <p className={`${panel} p-10 text-center text-slate-500`}>
          No payments yet.
        </p>
      ) : (
        <div className={`${panel} overflow-x-auto`}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3 font-semibold">Paid</th>
                <th className="px-5 py-3 font-semibold">What</th>
                <th className="px-5 py-3 font-semibold">Buyer</th>
                <th className="px-5 py-3 font-semibold">Approx. location</th>
                <th className="px-5 py-3 text-right font-semibold">Amount</th>
                <th className="px-5 py-3 text-right font-semibold">Fee</th>
                <th className="px-5 py-3 text-right font-semibold">Net</th>
              </tr>
            </thead>
            <tbody>
              {data.payments.map((p) => (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className="px-5 py-3 whitespace-nowrap text-slate-600">
                    {dateTime(p.paidAt)}
                  </td>
                  <td className="px-5 py-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      <span
                        className="h-2 w-2 rounded-sm"
                        style={{ background: PRODUCT_COLOR[p.product] }}
                        aria-hidden
                      />
                      {p.label}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-700">{p.buyer}</td>
                  <td className="px-5 py-3 text-slate-600">
                    {p.area ? (
                      `≈ ${p.area}`
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right text-slate-700">
                    {money(p.amount, p.currency)}
                  </td>
                  <td
                    className="px-5 py-3 text-right whitespace-nowrap text-slate-500"
                    title={
                      p.feeEstimated
                        ? "Estimated: paid before fees were recorded"
                        : undefined
                    }
                  >
                    {p.fee ? `−${nairaExact(p.fee)}` : money(0)}
                    {p.feeEstimated && (
                      <span className="text-slate-400"> est.</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold whitespace-nowrap text-headingColor">
                    {nairaExact(p.net)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-3">
        <Pager page={data.page} pages={data.pages} onPage={setPage} />
      </div>
    </section>
  );
}
