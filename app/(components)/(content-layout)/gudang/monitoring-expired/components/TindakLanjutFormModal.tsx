"use client";

import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import CrudModal from "@/app/(components)/(content-layout)/shared/CrudModal";
import QcSelect from "../../../qc/shared/QcSelect";
import { monitoringExpiredService } from "@/app/services/monitoringExpiredService";
import { LotExpired, MonitoringExpiredMeta } from "@/app/types/monitoringExpired";
import { formatDate, getErrorMessage, toDateInputValue } from "@/app/lib/format";
import { deadlineDefault, formatQty, SisaUmur, StatusExpiredBadge, TINDAKAN_ICON } from "./shared";

interface Props {
  lot: LotExpired | null;
  meta: MonitoringExpiredMeta | null;
  onClose: () => void;
  onSaved: () => void;
}

const labelClass = "block text-xs font-semibold text-gray-700 mb-1";
const inputClass = "form-control w-full text-sm";

export default function TindakLanjutFormModal({ lot, meta, onClose, onSaved }: Props) {
  const [jenis, setJenis] = useState<string | null>(null);
  const [pic, setPic] = useState("");
  const [deadline, setDeadline] = useState(toDateInputValue());
  const [jumlah, setJumlah] = useState("");
  const [catatan, setCatatan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form setiap kali dibuka untuk lot baru.
  useEffect(() => {
    if (!lot) return;
    setJenis(lot.rekomendasi ?? "Monitoring");
    setPic("");
    setDeadline(deadlineDefault(lot.status));
    setJumlah(String(lot.stokSisa));
    setCatatan("");
    setError(null);
  }, [lot]);

  const aturan = meta?.jenisTindakan.find((j) => j.kode === jenis);
  const options = (meta?.jenisTindakan ?? []).map((j) => ({
    value: j.kode,
    label: `${j.kode}${j.kode === lot?.rekomendasi ? " (rekomendasi)" : ""}`,
  }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lot) return;
    setError(null);
    if (!jenis) return setError("Pilih jenis tindakan.");
    if (!pic.trim()) return setError("PIC wajib diisi.");
    if (!deadline) return setError("Deadline wajib diisi.");
    if (deadline < toDateInputValue()) return setError("Deadline tidak boleh sebelum hari ini.");
    const qty = Number(jumlah);
    if (aturan?.kurangiStok) {
      if (!qty || qty <= 0) return setError("Jumlah harus lebih dari 0.");
      if (qty > lot.stokSisa) return setError(`Jumlah melebihi stok lot (${formatQty(lot.stokSisa, lot.satuan)}).`);
    }

    setSubmitting(true);
    try {
      const res = await monitoringExpiredService.ajukan({
        stokLotId: lot.id,
        jenisTindakan: jenis,
        pic: pic.trim(),
        deadline,
        jumlah: aturan?.kurangiStok ? qty : null,
        catatan: catatan.trim() || null,
      });
      if (res.data.status === "Menunggu Approval") toast.info(res.message);
      else toast.success(res.message);
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengajukan tindak lanjut"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal isOpen={Boolean(lot)} onClose={onClose} title="Ajukan Tindak Lanjut" onSubmit={submit} isLoading={submitting} submitText="Ajukan" maxWidthClass="max-w-2xl">
      {lot && (
        <div className="space-y-4">
          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-3 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-gray-800">{lot.namaBarang}</div>
                <div className="text-gray-500">
                  {lot.noLot} • {lot.namaKategori} • {lot.namaGudang ?? "-"}
                </div>
              </div>
              <StatusExpiredBadge status={lot.status} />
            </div>
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <div className="text-gray-500">Expired</div>
                <div className="font-semibold">{formatDate(lot.tanggalExpired)}</div>
              </div>
              <div>
                <div className="text-gray-500">Sisa Umur</div>
                <SisaUmur hari={lot.sisaUmurHari} status={lot.status} />
              </div>
              <div>
                <div className="text-gray-500">Stok</div>
                <div className="font-semibold">{formatQty(lot.stokSisa, lot.satuan)}</div>
              </div>
              <div>
                <div className="text-gray-500">Status QC</div>
                <div className="font-semibold">{lot.statusQc}</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="tl-jenis" className={labelClass}>
                Jenis Tindakan <span className="text-rose-500">*</span>
              </label>
              <QcSelect id="tl-jenis" options={options} value={jenis} onChange={setJenis} placeholder="Pilih tindakan" />
              {aturan && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-gray-600">
                  <i className={`${TINDAKAN_ICON[aturan.kode] ?? "ri-task-line"} text-gray-400`}></i>
                  <span>{aturan.keterangan}.</span>
                  <span className={`rounded px-1.5 py-0.5 font-semibold ${aturan.butuhApproval ? "bg-amber-50 text-amber-700" : "bg-sky-50 text-sky-700"}`}>
                    {aturan.butuhApproval ? "Butuh approval atasan" : "Langsung diproses"}
                  </span>
                </div>
              )}
            </div>
            <div>
              <label htmlFor="tl-pic" className={labelClass}>
                PIC <span className="text-rose-500">*</span>
              </label>
              <input id="tl-pic" list="tl-pic-list" className={inputClass} value={pic} onChange={(e) => setPic(e.target.value)} placeholder="Nama penanggung jawab" />
              <datalist id="tl-pic-list">
                {(meta?.pic ?? []).map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="tl-deadline" className={labelClass}>
                Deadline <span className="text-rose-500">*</span>
              </label>
              <input id="tl-deadline" type="date" className={inputClass} value={deadline} min={toDateInputValue()} onChange={(e) => setDeadline(e.target.value)} />
            </div>
            {aturan?.kurangiStok && (
              <div>
                <label htmlFor="tl-jumlah" className={labelClass}>
                  Jumlah ({lot.satuan}) <span className="text-rose-500">*</span>
                </label>
                <input id="tl-jumlah" type="number" min={0} step="any" max={lot.stokSisa} className={inputClass} value={jumlah} onChange={(e) => setJumlah(e.target.value)} />
                <p className="mt-1 mb-0 text-[11px] text-gray-500">Stok lot berkurang saat tindak lanjut diselesaikan.</p>
              </div>
            )}
            <div className="sm:col-span-2">
              <label htmlFor="tl-catatan" className={labelClass}>
                Catatan
              </label>
              <textarea id="tl-catatan" rows={2} className={inputClass} value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Alasan / instruksi penanganan (opsional)" />
            </div>
          </div>

          {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>}
        </div>
      )}
    </CrudModal>
  );
}
