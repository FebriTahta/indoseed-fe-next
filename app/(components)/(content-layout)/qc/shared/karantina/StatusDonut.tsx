import React from 'react';

export interface DonutSegment {
  label: string;
  value: number;
  /** Warna hex segmen & titik legenda. */
  color: string;
}

interface StatusDonutProps {
  segments: DonutSegment[];
  unit: string;
}

const persen = (n: number, total: number) => (total ? `${((n / total) * 100).toFixed(1).replace('.0', '')}%` : '0%');

/** Cincin komposisi status + legenda jumlah & persentase. */
export default function StatusDonut({ segments, unit }: StatusDonutProps) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  let start = 0;
  const stops = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const end = start + (s.value / total) * 100;
      const stop = `${s.color} ${start}% ${end}%`;
      start = end;
      return stop;
    });

  return (
    <div className="flex items-center gap-5">
      <div
        className="w-28 h-28 shrink-0 rounded-full flex items-center justify-center"
        style={{ background: stops.length ? `conic-gradient(${stops.join(', ')})` : '#e5e7eb' }}
        role="img"
        aria-label={segments.map((s) => `${s.value} ${s.label}`).join(', ')}
      >
        <div className="w-[84px] h-[84px] bg-white rounded-full flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-gray-800 leading-none">{total}</span>
          <span className="text-[10px] text-gray-500 mt-1">{unit}</span>
        </div>
      </div>
      <ul className="flex-1 min-w-0 text-xs space-y-2">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-gray-700 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }}></span>
              <span className="truncate">{s.label}</span>
            </span>
            <span className="text-gray-800 whitespace-nowrap">
              <strong>{s.value}</strong> <span className="text-gray-500">({persen(s.value, total)})</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
