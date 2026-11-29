import { useState } from 'react';
import type { DashboardPayload } from '@/src/types/trusthire';

export function VerificationChart({
  data,
}: {
  data: DashboardPayload['monthlySeries'];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = Math.max(
    10,
    ...data.map((d) => d.verified + d.pending + d.flagged)
  );
  const chartHeight = 190;
  const chartWidth = 560;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 30;
  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;
  const slotW = innerW / Math.max(1, data.length);
  const barW = Math.min(28, slotW * 0.24);

  const yTicks = [0, Math.round(maxVal * 0.5), maxVal];

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600 dark:bg-emerald-500" aria-hidden="true" />
            Verified
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-cyan-700 dark:bg-cyan-500" aria-hidden="true" />
            Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-red-600 dark:bg-red-500" aria-hidden="true" />
            Flagged
          </span>
        </div>
        <div
          aria-live="polite"
          className="min-h-4 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300"
        >
          {hoveredIdx !== null && data[hoveredIdx]
            ? `${data[hoveredIdx].month}: ${data[hoveredIdx].verified} verified · ${data[hoveredIdx].pending} pending · ${data[hoveredIdx].flagged} flagged`
            : ''}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        className="h-48 w-full overflow-visible"
        role="img"
        aria-label="Monthly simulated offer verification statistics"
      >
        <title>Monthly simulated offer verification statistics</title>
        {yTicks.map((tick) => {
          const y = padTop + innerH - (tick / maxVal) * innerH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={chartWidth - padRight}
                y1={y}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-600 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const centerX = padLeft + slotW * i + slotW / 2;
          const vH = (d.verified / maxVal) * innerH;
          const pH = (d.pending / maxVal) * innerH;
          const fH = (d.flagged / maxVal) * innerH;

          return (
            <g
              key={d.month}
              tabIndex={0}
              role="group"
              aria-label={`${d.month}: ${d.verified} verified, ${d.pending} pending, ${d.flagged} flagged`}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(i)}
              onBlur={() => setHoveredIdx(null)}
              className="cursor-pointer focus:outline-none"
            >
              <rect
                x={centerX - barW * 1.6}
                y={padTop + innerH - vH}
                width={barW}
                height={Math.max(2, vH)}
                rx={2}
                className="fill-emerald-600 dark:fill-emerald-500 transition-opacity duration-150"
                opacity={hoveredIdx === null || hoveredIdx === i ? 1 : 0.45}
              />
              <rect
                x={centerX - barW * 0.4}
                y={padTop + innerH - pH}
                width={barW}
                height={Math.max(2, pH)}
                rx={2}
                className="fill-cyan-700 dark:fill-cyan-500 transition-opacity duration-150"
                opacity={hoveredIdx === null || hoveredIdx === i ? 1 : 0.45}
              />
              <rect
                x={centerX + barW * 0.8}
                y={padTop + innerH - fH}
                width={barW}
                height={Math.max(2, fH)}
                rx={2}
                className="fill-red-600 dark:fill-red-500 transition-opacity duration-150"
                opacity={hoveredIdx === null || hoveredIdx === i ? 1 : 0.45}
              />
              <text
                x={centerX}
                y={chartHeight - 8}
                textAnchor="middle"
                className="fill-slate-700 dark:fill-slate-300 text-[11px] font-medium"
              >
                {d.month}
              </text>
            </g>
          );
        })}
      </svg>

      <table className="sr-only">
        <caption>Monthly simulated offer verification breakdown</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Verified</th>
            <th scope="col">Pending</th>
            <th scope="col">Flagged</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.month}>
              <td>{d.month}</td>
              <td>{d.verified}</td>
              <td>{d.pending}</td>
              <td>{d.flagged}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
