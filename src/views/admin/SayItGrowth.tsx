"use client";

import { useState } from "react";
import { useSayItGrowth } from "@/Hook/useSayItReports";
import type { FunnelStep } from "@/services/sayit.service";
import { darkPill, panel, pill } from "./marketing/shared";

const RANGES = [7, 30, 90, 365] as const;
const BAR = "#0c8075";

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);

/**
 * A step smaller than the one after it was under-counted (visits and shares
 * were only tracked from this update on): its percentages mean nothing.
 */
const undercounted = (steps: FunnelStep[], i: number) => i < steps.length - 1 && steps[i + 1].n > steps[i].n;

/** Share of the previous step that reached this one; null when it can't be trusted. */
const keptAt = (steps: FunnelStep[], i: number) =>
  i === 0 || undercounted(steps, i - 1) || undercounted(steps, i) ? null : pct(steps[i].n, steps[i - 1].n);

/** The step after which the most people stop, as a share of those who reached it. */
const biggestDrop = (steps: FunnelStep[]) => {
  let worst: { from: FunnelStep; to: FunnelStep; kept: number } | null = null;
  for (let i = 1; i < steps.length; i++) {
    const kept = keptAt(steps, i);
    if (kept === null) continue;
    if (!worst || kept < worst.kept) worst = { from: steps[i - 1], to: steps[i], kept };
  }
  return worst;
};

function Funnel({ title, note, steps }: { title: string; note: string; steps: FunnelStep[] }) {
  // The longest bar is the biggest step: a later step can be bigger than an earlier one
  // (visits and shares were only counted from this update on).
  const top = Math.max(1, ...steps.map((s) => s.n));
  const drop = biggestDrop(steps);
  return (
    <div>
      <h3 className="text-sm font-semibold text-headingColor">{title}</h3>
      <p className="mb-3 text-xs text-slate-500">{note}</p>
      <ol className="space-y-2.5">
        {steps.map((s, i) => {
          const kept = keptAt(steps, i);
          const partial = undercounted(steps, i);
          return (
            <li
              key={s.key}
              title={`${s.label}: ${s.n.toLocaleString()}${kept === null ? "" : ` (${kept}% of the step before)`}${
                partial ? ". Only partly counted: tracking started with the latest update." : ""
              }`}
            >
              <div className="mb-1 flex min-w-0 items-baseline justify-between gap-3 text-xs">
                <span className="min-w-0 truncate text-slate-600">{s.label}</span>
                <span className="shrink-0 font-semibold tabular-nums text-headingColor">
                  {s.n.toLocaleString()}
                  {partial && <span className="ml-1 font-normal text-slate-400">partly counted</span>}
                  {kept !== null && <span className="ml-1 font-normal text-slate-400">{kept}%</span>}
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-r bg-slate-100">
                <div
                  className="h-3 rounded-r transition-[width] duration-500"
                  style={{ width: `${Math.min(100, (s.n / top) * 100)}%`, minWidth: s.n > 0 ? 4 : 0, background: BAR }}
                />
              </div>
            </li>
          );
        })}
      </ol>
      {drop && drop.from.n > 0 && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <span className="font-semibold">Biggest drop:</span> {drop.from.label} → {drop.to.label}, only {drop.kept}% go on.
        </p>
      )}
    </div>
  );
}

/** Where people drop off before paying: senders (₦200 unlock) and link owners (Plus). */
export default function GrowthPanel() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const { data, isLoading, isError } = useSayItGrowth(days);

  return (
    <section className={`${panel} p-5`} aria-labelledby="growth-title">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="growth-title" className="font-semibold text-headingColor">
            Growth funnel
          </h2>
          <p className="text-xs text-slate-500">
            How far people get before paying. Percentages are of the step before.
            {data ? ` Links were shared ${data.shares.toLocaleString()} times in this period.` : ""}
          </p>
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Period">
          {RANGES.map((d) => (
            <button key={d} type="button" onClick={() => setDays(d)} className={days === d ? darkPill : pill} aria-pressed={days === d}>
              {d === 365 ? "1 year" : `${d} days`}
            </button>
          ))}
        </div>
      </div>
      {isLoading ? (
        <p className="py-8 text-center text-sm text-slate-500">Loading…</p>
      ) : isError || !data ? (
        <p className="py-8 text-center text-sm text-red-700">Couldn&apos;t load the funnel. Refresh to try again.</p>
      ) : (
        <div className="grid min-w-0 gap-6 md:grid-cols-2 [&>*]:min-w-0">
          <Funnel title="Senders → ₦200 unlock" note="Link visits, then the chats started in this period." steps={data.senders} />
          <Funnel title="Link owners → Plus" note="People who made a link in this period." steps={data.owners} />
        </div>
      )}
      <p className="mt-4 text-[11px] text-slate-400">Visit and share counts started with this update, so older periods show fewer.</p>
    </section>
  );
}
