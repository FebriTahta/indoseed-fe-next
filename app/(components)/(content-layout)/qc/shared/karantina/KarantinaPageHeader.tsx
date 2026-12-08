import React from 'react';

interface KarantinaPageHeaderProps {
  icon: string;
  title: string;
  description: string;
  badge: string;
  actions?: React.ReactNode;
}

/** Judul halaman modul karantina / release / hold-reject beserta penanda integrasi gudang. */
export default function KarantinaPageHeader({ icon, title, description, badge, actions }: KarantinaPageHeaderProps) {
  return (
    <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-3 min-w-0">
        <div className="bg-emerald-100 p-3 rounded-lg text-emerald-600 shrink-0">
          <i className={`${icon} text-3xl`}></i>
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-gray-800">{title}</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
              <i className="ri-links-line"></i> {badge}
            </span>
          </div>
          <p className="text-sm text-gray-500">{description}</p>
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Keterangan sumber data di atas tabel. */
export function SumberDataNote() {
  return (
    <p className="flex items-center gap-1.5 rounded-lg bg-emerald-50/70 border border-emerald-100 px-3 py-2 text-[11px] text-emerald-800">
      <i className="ri-information-line"></i>
      Data stok fisik berasal dari Gudang &amp; Inventory | Status mutu diperbarui oleh QC &amp; Laboratorium.
    </p>
  );
}
