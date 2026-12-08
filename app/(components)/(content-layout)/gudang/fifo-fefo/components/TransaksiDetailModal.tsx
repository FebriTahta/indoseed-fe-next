"use client";

import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { buttonClass } from "@/app/(components)/(content-layout)/shared/buttonStyles";
import { QcInfoList } from "../../../qc/shared/QcCard";
import QcReasonModal from "../../../qc/shared/QcReasonModal";
import { fifoFefoService } from "@/app/services/fifoFefoService";
import { PengeluaranStok } from "@/app/types/fifoFefo";
import { formatDate, formatDateTime, getErrorMessage } from "@/app/lib/format";
import { FifoModal, formatQty, KepatuhanBadge, MetodeBadge, StatusTransaksiBadge } from "./shared";

interface Props {
  transaksiId: string | null;
  canApprove: boolean;
  username?: string;
  onClose: () => void;
  onChanged: () => void;
}

export default function TransaksiDetailModal({ transaksiId, canApprove, username, onClose, onChanged }: Props) {
  const [trx, setTrx] = useState<PengeluaranStok | null>(null);
  const [keputusan, setKeputusan] = useState<"setuju" | "tolak" | null>(null);

  useEffect(() => {
    if (!transaksiId) {
      setTrx(null);
      return;
    }
    let active = true;
    fifoFefoService
      .getTransaksi(transaksiId)
      .then((res) => active && setTrx(res.data))
      .catch((err) => toast.error(getErrorMessage(err, "Gagal memuat transaksi")));
    return () => {
      active = false;
    };
  }, [transaksiId]);

  const menunggu = trx?.status === "Menunggu Approval";
  const pengajuSendiri = Boolean(trx && username && trx.dibuatOleh === username);
  const bolehMemutuskan = canApprove && menunggu && !pengajuSendiri;

  const putuskan = async (catatan: string) => {
    if (!trx || !keputusan) return;
    try {
      const res = await fifoFefoService.putuskanPenyimpangan(trx.id, keputusan === "setuju", catatan || undefined);
      toast.success(res.message);
      setKeputusan(null);
      setTrx(res.data);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal menyimpan keputusan"));
    }
  };

  const acuan = trx?.lotPrioritas;

  return (
    <>
      <FifoModal
        open={Boolean(transaksiId)}
        onClose={onClose}
        maxWidthClass="max-w-2xl"
        title={trx ? `Transaksi ${trx.noTransaksi}` : "Detail Transaksi"}
        footer={
          bolehMemutuskan && (
            <>
              <button type="button" onClick={() => setKeputusan("tolak")} className={buttonClass("danger")}>
                <i className="ri-close-line"></i> Tolak
              </button>
              <button type="button" onClick={() => setKeputusan("setuju")} className={buttonClass("primary")}>
                <i className="ri-check-line"></i> Setujui Penyimpangan
              </button>
            </>
          )
        }
      >
        {!trx ? (
          <p className="text-sm text-gray-400">Memuat...</p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <KepatuhanBadge kepatuhan={trx.kepatuhan} />
              <StatusTransaksiBadge status={trx.status} />
              <MetodeBadge metode={trx.metode} />
            </div>

            {menunggu && pengajuSendiri && canApprove && (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Pengajuan ini Anda buat sendiri — keputusan harus diberikan atasan lain.
              </div>
            )}

            <QcInfoList
              items={[
                { label: "Tanggal", value: formatDate(trx.tanggal) },
                { label: "Barang", value: `${trx.kodeBarang} — ${trx.namaBarang}` },
                { label: "Varietas", value: trx.varietas },
                { label: "Gudang", value: trx.namaGudang },
                { label: "Lot Keluar", value: <b>{trx.noLot}</b> },
                { label: "Jumlah", value: formatQty(trx.jumlah, trx.satuan) },
                { label: "Tujuan / Referensi", value: trx.tujuan },
                { label: "Dicatat oleh", value: `${trx.dibuatOleh ?? "-"} • ${formatDateTime(trx.createdAt)}` },
              ]}
            />

            <div className={`rounded-md border px-3 py-2.5 text-xs ${trx.kepatuhan === "Sesuai" ? "border-emerald-100 bg-emerald-50/60 text-emerald-900" : "border-rose-100 bg-rose-50/60 text-rose-900"}`}>
              <div className="font-semibold mb-1">Cek Kepatuhan {trx.metode}</div>
              <div>
                Lot prioritas saat transaksi: <b>{trx.noLotPrioritas || "-"}</b>
                {acuan && (
                  <span className="text-gray-600">
                    {" "}
                    (masuk {formatDate(acuan.tanggalMasuk)}, expired {formatDate(acuan.tanggalExpired)})
                  </span>
                )}
              </div>
              <div>
                Lot yang dikeluarkan: <b>{trx.noLot}</b>
                {trx.stokLot && (
                  <span className="text-gray-600">
                    {" "}
                    (masuk {formatDate(trx.stokLot.tanggalMasuk)}, expired {formatDate(trx.stokLot.tanggalExpired)})
                  </span>
                )}
              </div>
              {trx.alasanPenyimpangan && <div className="mt-1">Alasan penyimpangan: {trx.alasanPenyimpangan}</div>}
              {trx.keterangan && <div className="mt-1 text-gray-600">{trx.keterangan}</div>}
            </div>

            {trx.disetujuiOleh && (
              <QcInfoList
                items={[
                  { label: trx.status === "Ditolak" ? "Ditolak oleh" : "Disetujui oleh", value: trx.disetujuiOleh },
                  { label: "Tanggal keputusan", value: formatDateTime(trx.tanggalApproval) },
                  { label: "Catatan", value: trx.catatanApproval },
                ]}
              />
            )}
          </div>
        )}
      </FifoModal>

      <QcReasonModal
        isOpen={keputusan !== null}
        title={keputusan === "setuju" ? "Setujui penyimpangan?" : "Tolak penyimpangan?"}
        description={
          keputusan === "setuju"
            ? "Stok lot akan dipotong dan transaksi tercatat sebagai penyimpangan dengan approval."
            : "Transaksi dibatalkan dan stok yang ditahan dilepas kembali."
        }
        tone={keputusan === "setuju" ? "success" : "danger"}
        details={trx && `${trx.noTransaksi} • ${trx.noLot} • ${formatQty(trx.jumlah, trx.satuan)}`}
        label={keputusan === "setuju" ? "Catatan (opsional)" : "Alasan penolakan"}
        required={keputusan === "tolak"}
        submitText={keputusan === "setuju" ? "Ya, Setujui" : "Ya, Tolak"}
        onClose={() => setKeputusan(null)}
        onSubmit={putuskan}
      />
    </>
  );
}
