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
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600 dark:bg-emerald-500" />
            Verified
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-cyan-600 dark:bg-cyan-500" />
            Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-red-600 dark:bg-red-500" />
            Flagged
          </span>
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
            {data[hoveredIdx].month}: {data[hoveredIdx].verified} verified ·{' '}
            {data[hoveredIdx].pending} pending · {data[hoveredIdx].flagged} flagged
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        className="h-48 w-full overflow-visible"
        role="img"
        aria-label="Monthly offer verification statistics"
      >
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
                className="fill-slate-400 text-[10px] font-mono tabular-nums"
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
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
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
                className="fill-cyan-600 dark:fill-cyan-500 transition-opacity duration-150"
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
                className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium"
              >
                {d.month}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
