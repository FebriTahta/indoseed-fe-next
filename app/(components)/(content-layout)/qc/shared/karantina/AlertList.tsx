import React from 'react';

export interface AlertItem {
  tone: 'danger' | 'warning' | 'info';
  /** Jumlah yang ditonjolkan; peringatan bernilai 0 tidak ditampilkan. */
  count: number;
  text: string;
}

const TONE = {
  danger: 'ri-error-warning-fill text-rose-500',
  warning: 'ri-alert-fill text-amber-500',
  info: 'ri-information-fill text-sky-500',
} as const;

/** Daftar peringatan operasional; tampil "aman" bila semua nol. */
export default function AlertList({ items }: { items: AlertItem[] }) {
  const aktif = items.filter((i) => i.count > 0);
  if (!aktif.length) {
    return (
      <p className="text-xs text-emerald-700 flex items-center gap-1.5">
        <i className="ri-checkbox-circle-line"></i> Tidak ada peringatan saat ini.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-gray-100">
      {aktif.map((item) => (
        <li key={item.text} className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0 text-xs text-gray-700">
          <i className={`${TONE[item.tone]} text-base leading-none`}></i>
          <span>
            <strong className="text-gray-900">{item.count}</strong> {item.text}
          </span>
        </li>
      ))}
    </ul>
  );
}
