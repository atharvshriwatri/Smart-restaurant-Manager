import React, { useState } from 'react';
import { formatCurrency } from '../utils/formatters';

export interface RevenueBarPoint {
  label: string;
  subLabel: string;
  revenue: number;
  orders: number;
  highlight?: boolean;
}

export function RevenueBarChart({
  data,
  metric = 'revenue',
}: {
  data: RevenueBarPoint[];
  metric?: 'revenue' | 'orders';
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const values = data.map((d) => (metric === 'revenue' ? d.revenue : d.orders));
  const rawMax = Math.max(...values, metric === 'revenue' ? 5000 : 5);
  const niceMax =
    metric === 'revenue'
      ? Math.ceil(rawMax / 5000) * 5000
      : Math.ceil(rawMax / 5) * 5;

  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => Math.round(niceMax * ratio));

  return (
    <div className="w-full select-none">
      <div className="relative h-56 flex items-end gap-2 sm:gap-4 pt-6 pb-2">
        {/* Y-Axis labels + horizontal gridlines */}
        <div className="flex flex-col justify-between h-full pr-2 text-right text-[11px] font-mono tabular-nums text-[#78716C] shrink-0 w-14">
          {yTicks.map((tick) => (
            <span key={tick} className="leading-none">
              {metric === 'revenue'
                ? tick === 0
                  ? '₹0'
                  : `₹${(tick / 1000).toFixed(tick % 1000 === 0 ? 0 : 1)}k`
                : tick}
            </span>
          ))}
        </div>

        {/* Bars container */}
        <div className="relative flex-1 h-full flex items-end justify-between gap-2 sm:gap-3">
          {/* Background horizontal gridlines */}
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
            {yTicks.map((tick) => (
              <div
                key={tick}
                className="w-full border-t border-dashed border-[#E8E2D8]"
              />
            ))}
          </div>

          {data.map((point, idx) => {
            const val = metric === 'revenue' ? point.revenue : point.orders;
            const heightPct = niceMax > 0 ? Math.max(4, Math.round((val / niceMax) * 100)) : 4;
            const isHovered = hoveredIdx === idx;
            const isToday = point.highlight;

            return (
              <div
                key={point.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="relative z-10 flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
              >
                {/* Hover tooltip */}
                {isHovered && (
                  <div className="absolute -top-11 left-1/2 -translate-x-1/2 z-20 bg-[#1C1917] text-white px-2.5 py-1.5 rounded-lg text-[11px] whitespace-nowrap shadow-sm pointer-events-none">
                    <div className="font-semibold tabular-nums">
                      {metric === 'revenue' ? formatCurrency(point.revenue) : `${point.orders} orders`}
                    </div>
                    <div className="text-[#D6D3D1] text-[10px] tabular-nums">
                      {point.subLabel} · {point.orders} orders
                    </div>
                  </div>
                )}

                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full max-w-[42px] rounded-t-lg transition-all duration-200 ${
                    isToday
                      ? 'bg-[#EA6A50] hover:bg-[#D8553B]'
                      : isHovered
                      ? 'bg-[#F08069]'
                      : 'bg-[#F5CFC7] hover:bg-[#F08069]'
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* X-axis labels */}
      <div className="flex items-center gap-2 sm:gap-4 mt-2">
        <div className="w-14 shrink-0" />
        <div className="flex-1 flex items-center justify-between gap-2 sm:gap-3">
          {data.map((point) => (
            <div key={point.label} className="flex-1 text-center">
              <div
                className={`text-xs font-medium ${
                  point.highlight ? 'text-[#D8553B] font-semibold' : 'text-[#57534E]'
                }`}
              >
                {point.label}
              </div>
              <div className="text-[11px] text-[#78716C] tabular-nums hidden sm:block">
                {point.subLabel}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface PaymentBreakdownSegment {
  key: string;
  label: string;
  amount: number;
  count: number;
  color: string;
}

export function PaymentDonutChart({
  segments,
}: {
  segments: PaymentBreakdownSegment[];
}) {
  const total = segments.reduce((sum, s) => sum + s.amount, 0);
  const radius = 56;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#F4F0EA"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            segments.map((seg) => {
              if (seg.amount <= 0) return null;
              const fraction = seg.amount / total;
              const dashLength = fraction * circumference;
              const dashOffset = -cumulativePercent * circumference;
              cumulativePercent += fraction;

              return (
                <circle
                  key={seg.key}
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="butt"
                  className="transition-all duration-300"
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-[11px] text-[#78716C] font-medium">Settled</span>
          <span className="text-base font-bold font-display text-[#1C1917] tabular-nums">
            {formatCurrency(total)}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-3">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.amount / total) * 100) : 0;
          return (
            <div key={seg.key} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#1C1917] truncate">
                    {seg.label}
                  </div>
                  <div className="text-xs text-[#78716C] tabular-nums">
                    {seg.count} {seg.count === 1 ? 'bill' : 'bills'} · {pct}%
                  </div>
                </div>
              </div>
              <div className="text-sm font-semibold font-mono tabular-nums text-[#1C1917]">
                {formatCurrency(seg.amount)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
