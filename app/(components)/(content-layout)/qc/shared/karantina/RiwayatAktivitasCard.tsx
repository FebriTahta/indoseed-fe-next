"use client";

import React, { useEffect, useState } from 'react';
import QcCard from '../QcCard';
import QcStatusBadge from '../QcStatusBadge';
import { karantinaService } from '@/app/services/karantinaService';
import { KarantinaRiwayat, KarantinaScope } from '@/app/types/qc';
import { formatDateTime } from '@/app/lib/format';

interface RiwayatAktivitasCardProps {
  title: string;
  scope: KarantinaScope;
  /** Ubah nilainya untuk memuat ulang setelah aksi. */
  refreshKey?: number;
  limit?: number;
}

/** Tabel aktivitas terbaru seluruh batch dalam cakupan menu (karantina / release / hold-reject). */
export default function RiwayatAktivitasCard({ title, scope, refreshKey = 0, limit = 6 }: RiwayatAktivitasCardProps) {
  const [rows, setRows] = useState<KarantinaRiwayat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    karantinaService
      .getRiwayat(scope, limit)
      .then((res) => active && setRows(res.data))
      .catch((err) => console.error('Gagal memuat riwayat aktivitas:', err))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [scope, limit, refreshKey]);

  return (
    <QcCard title={title} icon="ri-history-line">
      <div className="overflow-x-auto">
        <table className="w-full text-[11px]">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-left">
              <th className="p-2 font-semibold">Tanggal</th>
              <th className="p-2 font-semibold">No. Dokumen</th>
              <th className="p-2 font-semibold">Batch/Lot</th>
              <th className="p-2 font-semibold">Aktivitas</th>
              <th className="p-2 font-semibold">PIC</th>
              <th className="p-2 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-gray-500">
                  <i className="ri-loader-4-line animate-spin"></i> Memuat...
                </td>
              </tr>
            )}
            {!loading && !rows.length && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-gray-500">
                  Belum ada aktivitas.
                </td>
              </tr>
            )}
            {!loading &&
              rows.map((r) => (
                <tr key={r.id} className="border-b border-gray-50 last:border-0">
                  <td className="p-2 whitespace-nowrap">{formatDateTime(r.createdAt)}</td>
                  <td className="p-2 whitespace-nowrap font-medium text-emerald-700">{r.noDokumen || '-'}</td>
                  <td className="p-2 whitespace-nowrap">{r.kodeBatch}</td>
                  <td className="p-2 min-w-[220px]">
                    {r.aksi}
                    {r.keterangan && <span className="block text-gray-500">{r.keterangan}</span>}
                  </td>
                  <td className="p-2 whitespace-nowrap">{r.oleh || '-'}</td>
                  <td className="p-2">
                    <QcStatusBadge status={r.statusKe} />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </QcCard>
  );
}
