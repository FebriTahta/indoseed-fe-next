"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { buttonClass } from "@/app/(components)/(content-layout)/shared/buttonStyles";
import { useConfirm } from "@/app/(components)/(content-layout)/shared/ConfirmDialog";
import { QcInfoList } from "../../../qc/shared/QcCard";
import QcStatusBadge from "../../../qc/shared/QcStatusBadge";
import { fifoFefoService } from "@/app/services/fifoFefoService";
import { LotDetail, LotPrioritas } from "@/app/types/fifoFefo";
import { formatDate, getErrorMessage } from "@/app/lib/format";
import { FifoModal, formatQty, KepatuhanBadge, MetodeBadge, PrioritasBadge, SisaUmurBadge, StatusTransaksiBadge } from "./shared";

interface Props {
  lotId: string | null;
  canManage: boolean;
  onClose: () => void;
  onKeluarkan: (lot: LotPrioritas) => void;
  onEdit: (lot: LotDetail) => void;
  onDeleted: () => void;
  /** Buka detail transaksi (termasuk approval penyimpangan). */
  onLihatTransaksi: (transaksiId: string) => void;
}

export default function LotDetailModal({ lotId, canManage, onClose, onKeluarkan, onEdit, onDeleted, onLihatTransaksi }: Props) {
  const confirm = useConfirm();
  const [lot, setLot] = useState<LotDetail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!lotId) {
      setLot(null);
      return;
    }
    let active = true;
    setLoading(true);
    fifoFefoService
      .getLot(lotId)
      .then((res) => active && setLot(res.data))
      .catch((err) => toast.error(getErrorMessage(err, "Gagal memuat detail lot")))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [lotId]);

  const hapus = async () => {
    if (!lot) return;
    const ok = await confirm({
      title: `Hapus lot ${lot.noLot}?`,
      message: "Lot yang belum memiliki transaksi barang keluar akan dihapus permanen.",
      tone: "danger",
      confirmText: "Ya, Hapus",
    });
    if (!ok) return;
    try {
      const res = await fifoFefoService.deleteLot(lot.id);
      toast.success(res.message || "Lot dihapus");
      onDeleted();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal menghapus lot"));
    }
  };

  const dariQc = lot?.sumber === "Release QC";

  return (
    <FifoModal
      open={Boolean(lotId)}
      onClose={onClose}
      title={lot ? `Detail Lot ${lot.noLot}` : "Detail Lot"}
      footer={
        lot && (
          <>
            {canManage && !dariQc && lot.transaksi.length === 0 && (
              <button type="button" onClick={hapus} className={buttonClass("danger")}>
                <i className="ri-delete-bin-line"></i> Hapus
              </button>
            )}
            {canManage && (
              <button type="button" onClick={() => onEdit(lot)} className={buttonClass("outline")}>
                <i className="ri-edit-line"></i> Edit
              </button>
            )}
            <button type="button" disabled={Boolean(lot.blokir)} onClick={() => onKeluarkan(lot)} className={buttonClass("primary")}>
              <i className="ri-logout-box-r-line"></i> Keluarkan
            </button>
          </>
        )
      }
    >
      {loading || !lot ? (
        <p className="text-sm text-gray-400">Memuat...</p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <PrioritasBadge lot={lot} />
            <span className="text-sm font-semibold text-gray-800">
              {lot.prioritas === 1 ? "Prioritas utama — keluarkan lebih dulu" : lot.prioritas ? `Prioritas ke-${lot.prioritas}` : "Terblokir"}
            </span>
            <MetodeBadge metode={lot.metode} />
            <SisaUmurBadge lot={lot} />
            <QcStatusBadge status={lot.statusQc} />
          </div>
          {lot.blokir && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <i className="ri-forbid-line"></i> Tidak dapat dikeluarkan: {lot.blokir}.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
            <QcInfoList
              items={[
                { label: "Kode Barang", value: lot.kodeBarang },
                { label: "Nama Barang", value: lot.namaBarang },
                { label: "Kategori", value: lot.namaKategori },
                { label: "Komoditas / Varietas", value: [lot.komoditas, lot.varietas].filter(Boolean).join(" / ") },
                { label: "Gudang", value: lot.namaGudang },
                { label: "Lokasi", value: lot.lokasi },
              ]}
            />
            <QcInfoList
              items={[
                { label: "Tanggal Masuk", value: formatDate(lot.tanggalMasuk) },
                { label: "Tanggal Expired", value: formatDate(lot.tanggalExpired) },
                { label: "Stok Awal", value: formatQty(lot.stokAwal, lot.satuan) },
                { label: "Stok Sisa", value: formatQty(lot.stokSisa, lot.satuan) },
                { label: "Ditahan (menunggu approval)", value: lot.dipesan ? formatQty(lot.dipesan, lot.satuan) : "-" },
                { label: "Tersedia", value: <b>{formatQty(lot.tersedia, lot.satuan)}</b> },
              ]}
            />
          </div>

          <div className="rounded-md border border-gray-100 bg-gray-50 px-3 py-2 text-xs text-gray-600 space-y-1">
            <div>
              Sumber: <b>{lot.sumber}</b>
              {lot.karantina && (
                <>
                  {" "}
                  • {lot.karantina.noRelease} • Kode barang QC {lot.karantina.kodeBarang} • No. pengujian {lot.karantina.permintaan?.noPengujian || "-"}{" "}
                  <Link href={`/qc/pemeriksaan-pengujian/${lot.karantina.permintaanId}`} className="text-emerald-700 font-semibold hover:underline">
                    Lihat hasil QC
                  </Link>
                </>
              )}
            </div>
            {lot.keterangan && <div>Keterangan: {lot.keterangan}</div>}
          </div>

          <div>
            <h6 className="text-xs font-semibold text-emerald-800 mb-2">Riwayat Barang Keluar Lot Ini</h6>
            {lot.transaksi.length === 0 ? (
              <p className="text-xs text-gray-400 mb-0">Belum ada transaksi.</p>
            ) : (
              <div className="overflow-x-auto rounded-md border border-gray-100">
                <table className="min-w-full text-xs">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="p-2 text-left">No. Transaksi</th>
                      <th className="p-2 text-left">Tanggal</th>
                      <th className="p-2 text-right">Jumlah</th>
                      <th className="p-2 text-left">Kepatuhan</th>
                      <th className="p-2 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lot.transaksi.map((t) => (
                      <tr key={t.id} className="border-t border-gray-100">
                        <td className="p-2">
                          <button type="button" onClick={() => onLihatTransaksi(t.id)} className="font-semibold text-emerald-700 hover:underline">
                            {t.noTransaksi}
                          </button>
                        </td>
                        <td className="p-2">{formatDate(t.tanggal)}</td>
                        <td className="p-2 text-right">{formatQty(t.jumlah, t.satuan)}</td>
                        <td className="p-2"><KepatuhanBadge kepatuhan={t.kepatuhan} /></td>
                        <td className="p-2"><StatusTransaksiBadge status={t.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </FifoModal>
  );
}
