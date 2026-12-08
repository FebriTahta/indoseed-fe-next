"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { buttonClass } from "@/app/(components)/(content-layout)/shared/buttonStyles";
import { QcInfoList } from "../../../qc/shared/QcCard";
import { monitoringExpiredService } from "@/app/services/monitoringExpiredService";
import { LotExpired, LotExpiredDetail } from "@/app/types/monitoringExpired";
import { formatDate, getErrorMessage } from "@/app/lib/format";
import { ExpiredModal, formatQty, SisaUmur, StatusExpiredBadge, StatusPengajuanBadge, TindakanChip } from "./shared";

interface Props {
  lotId: string | null;
  /** Bertambah setiap ada perubahan agar detail dimuat ulang. */
  refreshKey: number;
  onClose: () => void;
  onAjukan: (lot: LotExpired) => void;
  onLihatTindakLanjut: (id: string) => void;
}

export default function LotDetailModal({ lotId, refreshKey, onClose, onAjukan, onLihatTindakLanjut }: Props) {
  const [lot, setLot] = useState<LotExpiredDetail | null>(null);

  useEffect(() => {
    if (!lotId) {
      setLot(null);
      return;
    }
    let active = true;
    monitoringExpiredService
      .getLot(lotId)
      .then((res) => active && setLot(res.data))
      .catch((err) => toast.error(getErrorMessage(err, "Gagal memuat detail lot")));
    return () => {
      active = false;
    };
  }, [lotId, refreshKey]);

  const p = lot?.penilaian;
  const bisaAjukan = Boolean(p && !p.tindakLanjutAktif && lot && lot.stokSisa > 0);

  return (
    <ExpiredModal
      open={Boolean(lotId)}
      onClose={onClose}
      title={lot ? `Lot ${lot.noLot}` : "Detail Lot"}
      footer={
        bisaAjukan && (
          <button type="button" onClick={() => p && onAjukan(p)} className={buttonClass("primary")}>
            <i className="ri-task-line"></i> Ajukan Tindak Lanjut
          </button>
        )
      }
    >
      {!lot ? (
        <p className="text-sm text-gray-400">Memuat...</p>
      ) : (
        <div className="space-y-4">
          {p && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <StatusExpiredBadge status={p.status} />
              <SisaUmur hari={p.sisaUmurHari} status={p.status} />
              <span className="text-gray-500">
                Batas {p.sumberBatas === "kategori" ? `kategori ${p.namaKategori}` : "global"}: peringatan ≤ {p.batasPeringatan} hari, kritis ≤ {p.batasKritis} hari
              </span>
            </div>
          )}
          {p?.rekomendasi && !p.tindakLanjutAktif && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Rekomendasi sistem: <b>{p.rekomendasi}</b>
              {p.perluTindakLanjut ? " — belum ada tindak lanjut yang berlaku." : "."}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <QcInfoList
              items={[
                { label: "Barang", value: `${lot.kodeBarang} — ${lot.namaBarang}` },
                { label: "Kategori", value: lot.namaKategori },
                { label: "Komoditas / Varietas", value: [lot.komoditas, lot.varietas].filter(Boolean).join(" / ") || null },
                { label: "Gudang", value: [lot.namaGudang, lot.lokasi].filter(Boolean).join(" • ") || null },
                { label: "Sumber", value: lot.sumber },
              ]}
            />
            <QcInfoList
              items={[
                { label: "Tanggal masuk", value: formatDate(lot.tanggalMasuk) },
                { label: "Tanggal expired", value: formatDate(lot.tanggalExpired) },
                { label: "Stok", value: `${formatQty(lot.stokSisa, lot.satuan)} dari ${formatQty(lot.stokAwal, lot.satuan)}` },
                { label: "Status QC", value: lot.statusQc },
                { label: "Keterangan", value: lot.keterangan },
              ]}
            />
          </div>

          <div className="text-xs">
            <Link href="/gudang/fifo-fefo" className="text-emerald-700 font-semibold hover:underline">
              Lihat prioritas pengeluaran FIFO / FEFO <i className="ri-arrow-right-line"></i>
            </Link>
          </div>

          <div>
            <h6 className="text-xs font-semibold text-emerald-800 mb-2">Riwayat Penanganan Lot Ini</h6>
            {lot.riwayat.length === 0 ? (
              <p className="text-xs text-gray-400 mb-0">Belum ada tindak lanjut.</p>
            ) : (
              <div className="overflow-x-auto rounded-md border border-gray-100">
                <table className="min-w-full text-xs">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="p-2 text-left">No. Tindak Lanjut</th>
                      <th className="p-2 text-left">Tanggal</th>
                      <th className="p-2 text-left">Tindakan</th>
                      <th className="p-2 text-left">Hasil</th>
                      <th className="p-2 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lot.riwayat.map((t) => (
                      <tr key={t.id} className="border-t border-gray-100">
                        <td className="p-2">
                          <button type="button" onClick={() => onLihatTindakLanjut(t.id)} className="font-semibold text-emerald-700 hover:underline whitespace-nowrap">
                            {t.noTindakLanjut}
                          </button>
                        </td>
                        <td className="p-2 whitespace-nowrap">{formatDate(t.tanggal)}</td>
                        <td className="p-2">
                          <TindakanChip jenis={t.jenisTindakan} />
                        </td>
                        <td className="p-2 min-w-[160px]">{t.hasil || t.catatanApproval || "-"}</td>
                        <td className="p-2">
                          <StatusPengajuanBadge status={t.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </ExpiredModal>
  );
}
