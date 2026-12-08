import React from 'react';

interface BarListProps {
  items: { label: string; total: number; persen: number }[];
  unit: string;
  /** Kelas warna batang, mis. "bg-emerald-500". */
  barClass?: (index: number) => string;
  emptyMessage?: string;
}

/** Daftar batang horizontal (aging karantina, kategori ketidaksesuaian). */
export default function BarList({ items, unit, barClass = () => 'bg-emerald-500', emptyMessage = 'Belum ada data.' }: BarListProps) {
  if (!items.length) return <p className="text-xs text-gray-500">{emptyMessage}</p>;
  return (
    <ul className="space-y-2.5">
      {items.map((item, i) => (
        <li key={item.label} className="grid grid-cols-[88px_1fr_auto] items-center gap-3 text-xs">
          <span className="text-gray-700 truncate" title={item.label}>
            {item.label}
          </span>
          <span className="h-2 rounded-full bg-gray-100 overflow-hidden">
            <span className={`block h-full rounded-full ${barClass(i)}`} style={{ width: `${Math.min(100, item.persen)}%` }}></span>
          </span>
          <span className="text-gray-800 whitespace-nowrap">
            {item.total} {unit} <span className="text-gray-500">({item.persen}%)</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
