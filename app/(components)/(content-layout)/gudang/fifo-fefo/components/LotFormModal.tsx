"use client";

import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import CrudModal from "@/app/(components)/(content-layout)/shared/CrudModal";
import QcSelect from "../../../qc/shared/QcSelect";
import { fifoFefoService } from "@/app/services/fifoFefoService";
import { FifoFefoMeta, LotPayload, StokLot } from "@/app/types/fifoFefo";
import { getErrorMessage, toDateInputValue } from "@/app/lib/format";
import { GudangOption, Option } from "./shared";

interface Props {
  open: boolean;
  lot?: StokLot | null;
  meta: FifoFefoMeta | null;
  gudangOptions: GudangOption[];
  onClose: () => void;
  onSaved: () => void;
}

type Form = Omit<LotPayload, "stokAwal"> & { stokAwal: string };

const KOSONG: Form = {
  kodeBarang: "",
  namaBarang: "",
  kategori: "",
  komoditas: "",
  varietas: "",
  noLot: "",
  gudangId: "",
  lokasi: "",
  tanggalMasuk: toDateInputValue(),
  tanggalExpired: "",
  stokAwal: "",
  satuan: "kg",
  statusQc: "Released",
  keterangan: "",
};

const SATUAN: Option[] = ["kg", "gram", "pcs", "pack", "liter", "roll", "lembar", "unit"].map((s) => ({ value: s, label: s }));

const labelClass = "block text-xs font-semibold text-gray-700 mb-1";
const inputClass = "form-control w-full text-sm disabled:bg-gray-100 disabled:text-gray-500";

const Req = () => <span className="text-rose-500">*</span>;

export default function LotFormModal({ open, lot, meta, gudangOptions, onClose, onSaved }: Props) {
  const [form, setForm] = useState<Form>(KOSONG);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dariQc = lot?.sumber === "Release QC";

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      lot
        ? {
            kodeBarang: lot.kodeBarang,
            namaBarang: lot.namaBarang,
            kategori: lot.kategori,
            komoditas: lot.komoditas ?? "",
            varietas: lot.varietas ?? "",
            noLot: lot.noLot,
            gudangId: lot.gudangId ?? "",
            lokasi: lot.lokasi ?? "",
            tanggalMasuk: toDateInputValue(lot.tanggalMasuk),
            tanggalExpired: lot.tanggalExpired ? toDateInputValue(lot.tanggalExpired) : "",
            stokAwal: String(lot.stokAwal),
            satuan: lot.satuan,
            statusQc: lot.statusQc,
            keterangan: lot.keterangan ?? "",
          }
        : KOSONG
    );
  }, [open, lot]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  const kategori = meta?.kategori.find((k) => k.kode === form.kategori);
  const metode = kategori && kategori.status === "Aktif" ? kategori.metode : meta?.setting.metodeSistem;
  const wajibExpired = metode === "FEFO";
  const kategoriOptions: Option[] = (meta?.kategori ?? []).map((k) => ({ value: k.kode, label: `${k.nama} (${k.status === "Aktif" ? k.metode : `${meta?.setting.metodeSistem}, nonaktif`})` }));
  const statusOptions: Option[] = (meta?.statusQc ?? []).map((s) => ({ value: s, label: s }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!dariQc) {
      const wajib: [keyof Form, string][] = [
        ["kodeBarang", "Kode barang"],
        ["namaBarang", "Nama barang"],
        ["kategori", "Kategori"],
        ["noLot", "No. lot"],
        ["tanggalMasuk", "Tanggal masuk"],
        ["stokAwal", "Stok"],
        ["satuan", "Satuan"],
      ];
      const kosong = wajib.find(([k]) => !String(form[k] ?? "").trim());
      if (kosong) return setError(`${kosong[1]} wajib diisi.`);
      if (wajibExpired && !form.tanggalExpired) return setError(`Kategori ${kategori?.nama ?? ""} memakai FEFO — tanggal expired wajib diisi.`);
      if (form.tanggalExpired && form.tanggalExpired <= form.tanggalMasuk) return setError("Tanggal expired harus setelah tanggal masuk.");
      if (!(Number(form.stokAwal) > 0)) return setError("Stok harus lebih dari 0.");
    }
    if (!form.gudangId) return setError("Gudang wajib dipilih.");

    setSubmitting(true);
    try {
      const payload: LotPayload = { ...form, stokAwal: Number(form.stokAwal), tanggalExpired: form.tanggalExpired || null };
      const res = lot ? await fifoFefoService.updateLot(lot.id, payload) : await fifoFefoService.createLot(payload);
      toast.success(res.message || "Lot tersimpan");
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menyimpan lot"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal isOpen={open} onClose={onClose} title={lot ? `Edit Lot ${lot.noLot}` : "Tambah Lot Persediaan"} onSubmit={submit} isLoading={submitting} maxWidthClass="max-w-3xl">
      {dariQc && (
        <div className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-800">
          <i className="ri-shield-check-line"></i> Lot hasil <b>Release QC</b>: identitas, stok, status QC, dan tanggal expired mengikuti keputusan QC.
          Hanya gudang, lokasi, dan keterangan yang dapat diubah.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="lot-kode" className={labelClass}>Kode Barang <Req /></label>
          <input id="lot-kode" className={`${inputClass} uppercase`} disabled={dariQc} value={form.kodeBarang} onChange={(e) => set("kodeBarang", e.target.value)} placeholder="Mis. PK-STD-001" />
        </div>
        <div>
          <label htmlFor="lot-nama" className={labelClass}>Nama Barang <Req /></label>
          <input id="lot-nama" className={inputClass} disabled={dariQc} value={form.namaBarang} onChange={(e) => set("namaBarang", e.target.value)} />
        </div>
        <div>
          <label htmlFor="lot-kategori" className={labelClass}>Kategori <Req /></label>
          <QcSelect id="lot-kategori" options={kategoriOptions} value={form.kategori || null} onChange={(v) => set("kategori", v ?? "")} isDisabled={dariQc} placeholder="Pilih kategori" />
          {metode && (
            <p className="mt-1 mb-0 text-[11px] text-gray-500">
              Metode pengeluaran: <b>{metode}</b>
            </p>
          )}
        </div>
        <div>
          <label htmlFor="lot-nolot" className={labelClass}>No. Lot <Req /></label>
          <input id="lot-nolot" className={`${inputClass} uppercase`} disabled={dariQc} value={form.noLot} onChange={(e) => set("noLot", e.target.value)} placeholder="Mis. PK-26006" />
        </div>
        <div>
          <label htmlFor="lot-komoditas" className={labelClass}>Komoditas</label>
          <input id="lot-komoditas" className={inputClass} disabled={dariQc} value={form.komoditas ?? ""} onChange={(e) => set("komoditas", e.target.value)} />
        </div>
        <div>
          <label htmlFor="lot-varietas" className={labelClass}>Varietas</label>
          <input id="lot-varietas" className={inputClass} disabled={dariQc} value={form.varietas ?? ""} onChange={(e) => set("varietas", e.target.value)} />
        </div>
        <div>
          <label htmlFor="lot-gudang" className={labelClass}>Gudang <Req /></label>
          <QcSelect id="lot-gudang" options={gudangOptions} value={form.gudangId || null} onChange={(v) => set("gudangId", v ?? "")} placeholder="Pilih gudang" />
        </div>
        <div>
          <label htmlFor="lot-lokasi" className={labelClass}>Lokasi / Rak</label>
          <input id="lot-lokasi" className={inputClass} value={form.lokasi ?? ""} onChange={(e) => set("lokasi", e.target.value)} placeholder="Mis. RAK-PCK-01" />
        </div>
        <div>
          <label htmlFor="lot-masuk" className={labelClass}>Tanggal Masuk <Req /></label>
          <input id="lot-masuk" type="date" className={inputClass} disabled={dariQc} value={form.tanggalMasuk} onChange={(e) => set("tanggalMasuk", e.target.value)} />
        </div>
        <div>
          <label htmlFor="lot-expired" className={labelClass}>Tanggal Expired {wajibExpired && <Req />}</label>
          <input id="lot-expired" type="date" className={inputClass} disabled={dariQc} value={form.tanggalExpired ?? ""} min={form.tanggalMasuk} onChange={(e) => set("tanggalExpired", e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="lot-stok" className={labelClass}>Stok Awal <Req /></label>
            <input id="lot-stok" type="number" min="0" step="any" className={inputClass} disabled={dariQc} value={form.stokAwal} onChange={(e) => set("stokAwal", e.target.value)} />
          </div>
          <div>
            <label htmlFor="lot-satuan" className={labelClass}>Satuan <Req /></label>
            <QcSelect id="lot-satuan" options={SATUAN} value={form.satuan} onChange={(v) => set("satuan", v ?? "kg")} isDisabled={dariQc} />
          </div>
        </div>
        <div>
          <label htmlFor="lot-status" className={labelClass}>Status QC <Req /></label>
          <QcSelect id="lot-status" options={statusOptions} value={form.statusQc} onChange={(v) => set("statusQc", v ?? "Released")} isDisabled={dariQc} />
        </div>
      </div>
      {lot && !dariQc && lot.stokAwal !== lot.stokSisa && (
        <p className="text-[11px] text-gray-500 mb-0">
          Sudah keluar {(lot.stokAwal - lot.stokSisa).toLocaleString("id-ID")} {lot.satuan}; stok sisa disesuaikan otomatis bila stok awal diubah.
        </p>
      )}
      <div>
        <label htmlFor="lot-ket" className={labelClass}>Keterangan</label>
        <textarea id="lot-ket" rows={2} className={inputClass} value={form.keterangan ?? ""} onChange={(e) => set("keterangan", e.target.value)} />
      </div>
      {error && (
        <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}
    </CrudModal>
  );
}
