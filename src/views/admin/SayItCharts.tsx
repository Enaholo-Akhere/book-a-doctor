'use client';
import { useEffect, useRef, useState } from 'react';
import type { ProductSums, SayItProductId } from '@/services/sayit.service';

/**
 * Charts for the Say It revenue page. Colour follows the product, always in this
 * order (validated for colour-blind separation on white). Orange and aqua sit
 * below 3:1 against white, so every chart carries a legend, direct values or a
 * table view: identity and values are never colour alone.
 */
export const PRODUCT_COLOR: Record<SayItProductId, string> = {
  plus7: '#257de0',
  plus30: '#f47230',
  unlock: '#00b894',
};
export const PRODUCT_NAME: Record<SayItProductId, string> = {
  plus7: '7-day pass (₦500)',
  plus30: '30-day pass (₦1,500)',
  unlock: 'Chat unlock (₦200)',
};
const ORDER: SayItProductId[] = ['plus7', 'plus30', 'unlock'];
const GRID = '#ebe9e4';
const AXIS = '#94a3b8';

export const naira = (n: number) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n);
/** To the kobo, for fees. */
export const nairaExact = (n: number) => {
  const kobo = Math.round(n * 100) % 100 !== 0;
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: kobo ? 2 : 0, maximumFractionDigits: 2 }).format(n);
};
const short = (n: number) => (n >= 1_000_000 ? `₦${+(n / 1_000_000).toFixed(1)}m` : n >= 1000 ? `₦${+(n / 1000).toFixed(1)}k` : `₦${n}`);
export const monthName = (ym: string, style: 'short' | 'long' = 'short') => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: style, year: style === 'long' ? 'numeric' : undefined, timeZone: 'UTC' });
};

const niceMax = (max: number) => {
  if (max <= 0) return 1000;
  const step = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 2.5, 5, 10].map((m) => m * step).find((v) => v >= max) ?? max;
};

/** A rect with only its top corners rounded: the data end, anchored to the baseline. */
const topRounded = (x: number, y: number, w: number, h: number, r = 4) => {
  const rr = Math.min(r, h, w / 2);
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
};

export const ProductLegend = ({ products = ORDER }: { products?: SayItProductId[] }) => (
  <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600'>
    {products.map((p) => (
      <span key={p} className='flex items-center gap-1.5'>
        <span className='h-2.5 w-2.5 rounded-sm' style={{ background: PRODUCT_COLOR[p] }} aria-hidden /> {PRODUCT_NAME[p]}
      </span>
    ))}
  </div>
);

const useWidth = (deps: unknown) => {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [deps]);
  return { box, width };
};

type Month = { month: string; gross: number; fees: number; net: number; byProduct: ProductSums };

/** Gross per month, stacked by product. Hover or arrow keys read a month. */
export const MonthlyRevenueChart = ({ data, showTable, height = 260 }: { data: Month[]; showTable: boolean; height?: number }) => {
  const { box, width } = useWidth(showTable);
  const [active, setActive] = useState<number | null>(null);

  if (showTable)
    return (
      <div className='overflow-x-auto rounded-2xl border border-slate-100'>
        <table className='w-full min-w-[640px] text-left text-xs'>
          <thead className='bg-slate-50 text-slate-500'>
            <tr>
              <th className='px-3 py-2 font-medium'>Month</th>
              {ORDER.map((p) => (
                <th key={p} className='px-3 py-2 text-right font-medium'>
                  {PRODUCT_NAME[p]}
                </th>
              ))}
              <th className='px-3 py-2 text-right font-medium'>Gross</th>
              <th className='px-3 py-2 text-right font-medium'>Fees</th>
              <th className='px-3 py-2 text-right font-medium'>Net</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-slate-100 text-headingColor'>
            {data.map((d) => (
              <tr key={d.month}>
                <td className='px-3 py-1.5'>{monthName(d.month, 'long')}</td>
                {ORDER.map((p) => (
                  <td key={p} className='px-3 py-1.5 text-right tabular-nums'>
                    {naira(d.byProduct[p].amount)} <span className='text-slate-400'>· {d.byProduct[p].count}</span>
                  </td>
                ))}
                <td className='px-3 py-1.5 text-right tabular-nums'>{naira(d.gross)}</td>
                <td className='px-3 py-1.5 text-right tabular-nums text-slate-500'>{d.fees ? `−${nairaExact(d.fees)}` : naira(0)}</td>
                <td className='px-3 py-1.5 text-right font-semibold tabular-nums'>{nairaExact(d.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

  const pad = { top: 20, right: 8, bottom: 26, left: 48 };
  const plotW = Math.max(0, width - pad.left - pad.right);
  const plotH = height - pad.top - pad.bottom;
  const top = niceMax(Math.max(0, ...data.map((d) => d.gross)));
  const y = (v: number) => pad.top + plotH - (v / top) * plotH;
  const col = plotW / Math.max(1, data.length);
  const barW = Math.min(44, col * 0.56);
  const point = active !== null ? data[active] : null;

  return (
    <div ref={box} className='relative' style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role='img'
          aria-label='Say It gross revenue per month for the last six months, by product. Use the arrow keys to read each month.'
          tabIndex={0}
          className='rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primaryColor/40'
          onFocus={() => setActive((a) => a ?? data.length - 1)}
          onBlur={() => setActive(null)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setActive((a) => Math.max(0, (a ?? 0) - 1));
            if (e.key === 'ArrowRight') setActive((a) => Math.min(data.length - 1, (a ?? -1) + 1));
          }}
        >
          {[0, top / 2, top].map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
              <text x={pad.left - 8} y={y(t)} dy='0.32em' textAnchor='end' fontSize={11} fill={AXIS}>
                {short(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx = pad.left + col * i + col / 2;
            const x = cx - barW / 2;
            const present = ORDER.filter((p) => d.byProduct[p].amount > 0);
            let base = y(0);
            return (
              <g key={d.month} opacity={active === null || active === i ? 1 : 0.45}>
                {present.map((p, k) => {
                  const h = (d.byProduct[p].amount / top) * plotH;
                  // 2px surface gap between stacked segments.
                  const gap = k > 0 ? 2 : 0;
                  const segH = Math.max(0, h - gap);
                  const yTop = base - gap - segH;
                  base = yTop;
                  const last = k === present.length - 1;
                  return last ? (
                    <path key={p} d={topRounded(x, yTop, barW, segH)} fill={PRODUCT_COLOR[p]} />
                  ) : (
                    <rect key={p} x={x} y={yTop} width={barW} height={segH} fill={PRODUCT_COLOR[p]} />
                  );
                })}
                {d.gross > 0 && (
                  <text x={cx} y={base - 6} textAnchor='middle' fontSize={11} fontWeight={600} fill='#334155'>
                    {short(d.gross)}
                  </text>
                )}
                <text x={cx} y={height - 6} textAnchor='middle' fontSize={11} fill={AXIS}>
                  {monthName(d.month)}
                </text>
                {/* Hit target: the whole column, bigger than the bar. */}
                <rect
                  x={pad.left + col * i}
                  y={pad.top}
                  width={col}
                  height={plotH}
                  fill='transparent'
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                />
              </g>
            );
          })}
        </svg>
      )}
      {point && active !== null && (
        <div
          role='status'
          className='pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg'
          style={{ left: Math.min(Math.max(pad.left + col * active + col / 2, 100), width - 100), top: 0 }}
        >
          <p className='mb-1 font-medium text-headingColor'>{monthName(point.month, 'long')}</p>
          {ORDER.map((p) => (
            <p key={p} className='flex items-center gap-2'>
              <span className='h-2 w-2 rounded-sm' style={{ background: PRODUCT_COLOR[p] }} aria-hidden />
              <span className='text-slate-500'>{PRODUCT_NAME[p]}</span>
              <span className='ml-auto pl-3 font-semibold tabular-nums text-headingColor'>
                {naira(point.byProduct[p].amount)} <span className='font-normal text-slate-400'>({point.byProduct[p].count})</span>
              </span>
            </p>
          ))}
          <p className='mt-1 flex border-t border-slate-100 pt-1'>
            <span className='text-slate-500'>Gross</span>
            <span className='ml-auto font-semibold tabular-nums text-headingColor'>{naira(point.gross)}</span>
          </p>
          <p className='flex'>
            <span className='text-slate-500'>Flutterwave fees</span>
            <span className='ml-auto pl-3 tabular-nums text-slate-500'>{point.fees ? `−${nairaExact(point.fees)}` : naira(0)}</span>
          </p>
          <p className='flex'>
            <span className='text-slate-500'>Net</span>
            <span className='ml-auto font-semibold tabular-nums text-headingColor'>{nairaExact(point.net)}</span>
          </p>
        </div>
      )}
    </div>
  );
};

/**
 * Horizontal bars with the value written at the end, so identity and amount
 * never rely on colour. One measure per chart: counts and naira are never
 * drawn against one axis.
 */
export const HBars = ({
  rows,
  format,
  label,
}: {
  rows: { key: string; name: string; value: number; color: string; note?: string }[];
  format: (n: number) => string;
  label: string;
}) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul aria-label={label} className='space-y-2.5'>
      {rows.map((r) => (
        <li key={r.key} className='group'>
          <div className='mb-1 flex items-baseline justify-between gap-3 text-xs'>
            <span className='truncate text-slate-600'>{r.name}</span>
            <span className='shrink-0 font-semibold tabular-nums text-headingColor'>
              {format(r.value)}
              {r.note && <span className='ml-1 font-normal text-slate-400'>{r.note}</span>}
            </span>
          </div>
          <div className='h-3 rounded-r bg-slate-100'>
            <div
              className='h-3 rounded-r transition-[width] duration-500'
              style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value > 0 ? 4 : 0, background: r.color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
};
