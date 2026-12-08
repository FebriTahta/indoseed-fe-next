"use client";

import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import CrudModal from "@/app/(components)/(content-layout)/shared/CrudModal";
import QcSelect from "../../../qc/shared/QcSelect";
import QcStatusBadge from "../../../qc/shared/QcStatusBadge";
import { fifoFefoService } from "@/app/services/fifoFefoService";
import { BarangOpsi, FifoFefoSetting, LotPrioritas } from "@/app/types/fifoFefo";
import { formatDate, getErrorMessage, toDateInputValue } from "@/app/lib/format";
import { formatQty, MetodeBadge, PrioritasBadge, SisaUmurBadge } from "./shared";

const MIN_ALASAN = 5;

interface Props {
  open: boolean;
  /** Lot yang dipilih dari daftar (opsional) — barang & lot langsung terisi. */
  lotAwal?: LotPrioritas | null;
  setting?: FifoFefoSetting | null;
  onClose: () => void;
  onSaved: () => void;
}

const labelClass = "block text-xs font-semibold text-gray-700 mb-1";
const inputClass = "form-control w-full text-sm";

export default function BarangKeluarModal({ open, lotAwal, setting, onClose, onSaved }: Props) {
  const [barang, setBarang] = useState<BarangOpsi[]>([]);
  const [kodeBarang, setKodeBarang] = useState<string | null>(null);
  const [lots, setLots] = useState<LotPrioritas[]>([]);
  const [loadingLot, setLoadingLot] = useState(false);
  const [lotId, setLotId] = useState<string | null>(null);
  const [jumlah, setJumlah] = useState("");
  const [tanggal, setTanggal] = useState(toDateInputValue());
  const [tujuan, setTujuan] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [alasan, setAlasan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form setiap kali dibuka.
  useEffect(() => {
    if (!open) return;
    setKodeBarang(lotAwal?.kodeBarang ?? null);
    setLotId(lotAwal?.id ?? null);
    setJumlah("");
    setTanggal(toDateInputValue());
    setTujuan("");
    setKeterangan("");
    setAlasan("");
    setError(null);
    fifoFefoService
      .getBarangOpsi()
      .then((res) => setBarang(res.data))
      .catch((err) => toast.error(getErrorMessage(err, "Gagal memuat daftar barang")));
  }, [open, lotAwal]);

  useEffect(() => {
    if (!open || !kodeBarang) {
      setLots([]);
      return;
    }
    let active = true;
    setLoadingLot(true);
    fifoFefoService
      .getLotOpsi(kodeBarang)
      .then((res) => {
        if (!active) return;
        setLots(res.data);
        // Default ke lot prioritas 1 bila belum memilih lot yang masih ada.
        setLotId((prev) => (prev && res.data.some((l) => l.id === prev) ? prev : res.data.find((l) => l.prioritas === 1)?.id ?? null));
      })
      .catch((err) => toast.error(getErrorMessage(err, "Gagal memuat lot")))
      .finally(() => active && setLoadingLot(false));
    return () => {
      active = false;
    };
  }, [open, kodeBarang]);

  const barangOptions = barang.map((b) => ({ value: b.kodeBarang, label: `${b.kodeBarang} — ${b.namaBarang} (${formatQty(b.totalStok, b.satuan)})` }));
  const terpilih = lots.find((l) => l.id === lotId) ?? null;
  const prioritas = useMemo(
    () => (terpilih ? lots.find((l) => l.gudangId === terpilih.gudangId && l.prioritas === 1) ?? null : null),
    [lots, terpilih]
  );
  const menyimpang = Boolean(terpilih && prioritas && terpilih.id !== prioritas.id);
  const dilarang = menyimpang && setting?.validasiKetat && !setting?.izinPenyimpangan;
  const perluApproval = menyimpang && setting?.validasiKetat;
  const multiGudang = new Set(lots.map((l) => l.gudangId)).size > 1;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const qty = Number(jumlah);
    if (!terpilih) return setError("Pilih lot yang akan dikeluarkan.");
    if (terpilih.blokir) return setError(`Lot ${terpilih.noLot} tidak dapat dikeluarkan: ${terpilih.blokir}.`);
    if (!qty || qty <= 0) return setError("Jumlah harus lebih dari 0.");
    if (qty > terpilih.tersedia) return setError(`Jumlah melebihi stok tersedia (${formatQty(terpilih.tersedia, terpilih.satuan)}).`);
    if (dilarang) return setError("Validasi ketat aktif tanpa izin penyimpangan: gunakan lot prioritas.");
    if (menyimpang && alasan.trim().length < MIN_ALASAN) return setError(`Alasan penyimpangan wajib diisi minimal ${MIN_ALASAN} karakter.`);

    setSubmitting(true);
    try {
      const res = await fifoFefoService.barangKeluar({
        stokLotId: terpilih.id,
        jumlah: qty,
        tanggal,
        tujuan: tujuan || null,
        keterangan: keterangan || null,
        alasanPenyimpangan: menyimpang ? alasan.trim() : null,
      });
      if (res.data.status === "Menunggu Approval") toast.warning(res.message);
      else toast.success(res.message);
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mencatat barang keluar"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal isOpen={open} onClose={onClose} title="Barang Keluar (FIFO / FEFO)" onSubmit={submit} isLoading={submitting} submitText="Catat Barang Keluar" maxWidthClass="max-w-4xl">
      <div>
        <label htmlFor="bk-barang" className={labelClass}>
          Barang <span className="text-rose-500">*</span>
        </label>
        <QcSelect id="bk-barang" options={barangOptions} value={kodeBarang} onChange={(v) => { setKodeBarang(v); setLotId(null); }} placeholder="Pilih barang yang akan dikeluarkan" />
      </div>

      {kodeBarang && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className={labelClass}>Pilih Lot</span>
            {lots[0] && <MetodeBadge metode={lots[0].metode} />}
          </div>
          <div className="overflow-x-auto rounded-md border border-gray-200">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-2 w-8"></th>
                  <th className="p-2 text-left">Prioritas</th>
                  <th className="p-2 text-left">No. Lot</th>
                  {multiGudang && <th className="p-2 text-left">Gudang</th>}
                  <th className="p-2 text-left">Tgl. Masuk</th>
                  <th className="p-2 text-left">Expired</th>
                  <th className="p-2 text-left">Sisa Umur</th>
                  <th className="p-2 text-right">Tersedia</th>
                  <th className="p-2 text-left">Status QC</th>
                </tr>
              </thead>
              <tbody>
                {loadingLot && (
                  <tr>
                    <td colSpan={9} className="p-3 text-center text-gray-400">Memuat lot...</td>
                  </tr>
                )}
                {!loadingLot && lots.map((l) => {
                  const disabled = Boolean(l.blokir);
                  return (
                    <tr
                      key={l.id}
                      onClick={() => !disabled && setLotId(l.id)}
                      className={`border-t border-gray-100 ${disabled ? "bg-gray-50 text-gray-400 cursor-not-allowed" : "cursor-pointer hover:bg-emerald-50/40"} ${lotId === l.id ? "bg-emerald-50" : ""}`}
                      title={l.blokir ?? undefined}
                    >
                      <td className="p-2 text-center">
                        <input type="radio" name="bk-lot" aria-label={`Pilih lot ${l.noLot}`} checked={lotId === l.id} disabled={disabled} onChange={() => setLotId(l.id)} />
                      </td>
                      <td className="p-2"><PrioritasBadge lot={l} /></td>
                      <td className="p-2 font-semibold whitespace-nowrap">
                        {l.noLot}
                        {l.blokir && <div className="text-[10px] font-normal text-rose-600">{l.blokir}</div>}
                      </td>
                      {multiGudang && <td className="p-2 whitespace-nowrap">{l.namaGudang || "-"}</td>}
                      <td className="p-2 whitespace-nowrap">{formatDate(l.tanggalMasuk)}</td>
                      <td className="p-2 whitespace-nowrap">{formatDate(l.tanggalExpired)}</td>
                      <td className="p-2"><SisaUmurBadge lot={l} /></td>
                      <td className="p-2 text-right whitespace-nowrap">
                        {formatQty(l.tersedia, l.satuan)}
                        {l.dipesan > 0 && <div className="text-[10px] text-amber-600">ditahan {formatQty(l.dipesan)}</div>}
                      </td>
                      <td className="p-2"><QcStatusBadge status={l.statusQc} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {menyimpang && prioritas && terpilih && (
        <div className={`rounded-md border px-3 py-2.5 text-xs ${dilarang ? "border-rose-200 bg-rose-50 text-rose-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
          <div className="font-semibold flex items-center gap-1.5">
            <i className="ri-error-warning-line"></i> Lot {terpilih.noLot} bukan prioritas {terpilih.metode}
          </div>
          <p className="mt-1 mb-0">
            Lot prioritas adalah <b>{prioritas.noLot}</b> (
            {terpilih.metode === "FEFO" ? `expired ${formatDate(prioritas.tanggalExpired)}` : `masuk ${formatDate(prioritas.tanggalMasuk)}`}).{" "}
            {dilarang
              ? "Pengaturan saat ini tidak mengizinkan penyimpangan."
              : perluApproval
                ? "Transaksi akan tercatat sebagai penyimpangan dan menunggu persetujuan atasan; stok ditahan sampai diputuskan."
                : "Transaksi akan langsung diproses dan tercatat sebagai penyimpangan."}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="bk-jumlah" className={labelClass}>
            Jumlah {terpilih ? `(${terpilih.satuan})` : ""} <span className="text-rose-500">*</span>
          </label>
          <input id="bk-jumlah" type="number" min="0" step="any" className={inputClass} value={jumlah} onChange={(e) => setJumlah(e.target.value)} placeholder={terpilih ? `Maks. ${terpilih.tersedia}` : "0"} />
        </div>
        <div>
          <label htmlFor="bk-tanggal" className={labelClass}>Tanggal Keluar</label>
          <input id="bk-tanggal" type="date" className={inputClass} value={tanggal} max={toDateInputValue()} onChange={(e) => setTanggal(e.target.value)} />
        </div>
        <div>
          <label htmlFor="bk-tujuan" className={labelClass}>Tujuan / Referensi</label>
          <input id="bk-tujuan" type="text" className={inputClass} value={tujuan} onChange={(e) => setTujuan(e.target.value)} placeholder="Mis. SO-2612-001 / Produksi" />
        </div>
      </div>

      {menyimpang && !dilarang && (
        <div>
          <label htmlFor="bk-alasan" className={labelClass}>
            Alasan Penyimpangan <span className="text-rose-500">*</span>
          </label>
          <textarea id="bk-alasan" rows={2} className={inputClass} value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="Mengapa lot prioritas tidak digunakan?" />
        </div>
      )}

      <div>
        <label htmlFor="bk-ket" className={labelClass}>Keterangan</label>
        <textarea id="bk-ket" rows={2} className={inputClass} value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Opsional" />
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}
    </CrudModal>
  );
}
