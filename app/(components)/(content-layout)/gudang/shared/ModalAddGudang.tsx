"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Warehouse, X } from "lucide-react";
import { toast } from "react-toastify";
import gudangService from "@/app/services/gudangService";

export interface CreatedGudangData {
  id: string;
  kodeGudang: string;
  namaGudang: string;
  kategori: string;
  status: string;
}

interface ModalAddGudangProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (gudang: CreatedGudangData) => void;
  existingGudangs?: { kodeGudang: string }[];
  defaultKategori?: string;
}

const GUDANG_CATEGORIES = [
  { value: "benih", label: "Gudang Benih" },
  { value: "packing", label: "Gudang Packing" },
  { value: "treatment", label: "Gudang Bahan Treatment" },
  { value: "umum", label: "Gudang Umum" },
  { value: "karantina", label: "Gudang Karantina" },
];

const suggestNextGudangKode = (existing: { kodeGudang: string }[] = []) => {
  let maxNum = 0;
  for (const g of existing) {
    const match = g.kodeGudang?.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    }
  }
  return `GDN-${String(maxNum + 1).padStart(3, "0")}`;
};

export default function ModalAddGudang({
  isOpen,
  onClose,
  onSuccess,
  existingGudangs = [],
  defaultKategori = "benih",
}: ModalAddGudangProps) {
  const [kodeGudang, setKodeGudang] = useState("");
  const [namaGudang, setNamaGudang] = useState("");
  const [kategori, setKategori] = useState(defaultKategori);
  const [status, setStatus] = useState("Aktif");
  const [submitting, setSubmitting] = useState(false);
  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      setKodeGudang(suggestNextGudangKode(existingGudangs));
      setNamaGudang("");
      setKategori(defaultKategori || "benih");
      setStatus("Aktif");
    }
    prevOpenRef.current = isOpen;
  }, [isOpen, existingGudangs, defaultKategori]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKode = kodeGudang.trim().toUpperCase();
    const cleanNama = namaGudang.trim();

    if (!cleanKode) {
      toast.warning("Kode Gudang wajib diisi");
      return;
    }
    if (!cleanNama) {
      toast.warning("Nama Gudang wajib diisi");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("kodeGudang", cleanKode);
      formData.append("namaGudang", cleanNama);
      formData.append("kategori", kategori);
      formData.append("status", status);

      const res: any = await gudangService.createGudang(formData);
      if (res?.status === "error") {
        throw new Error(res?.message || "Gagal menambahkan gudang");
      }

      const created: CreatedGudangData = res?.data;
      toast.success(res?.message || `Gudang ${cleanNama} berhasil ditambahkan`);
      onSuccess(created);
      onClose();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || err?.message || "Gagal menambahkan gudang"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 bg-emerald-700 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
              <Warehouse className="h-4 w-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white leading-tight">
                Tambah Gudang Baru
              </h3>
              <p className="text-[11px] text-emerald-100">
                Gudang baru akan langsung tersedia untuk dipilih
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-lg p-1 text-white/80 hover:bg-white/15 hover:text-white disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 p-5 text-xs">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">
                  Kode Gudang <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={kodeGudang}
                  onChange={(e) => setKodeGudang(e.target.value.toUpperCase())}
                  placeholder="Contoh: GDN-011"
                  required
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 font-mono text-xs font-semibold text-slate-800 uppercase focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">
                  Kategori Gudang <span className="text-red-500">*</span>
                </label>
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                >
                  {GUDANG_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-semibold text-slate-700">
                Nama Gudang <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={namaGudang}
                onChange={(e) => setNamaGudang(e.target.value)}
                placeholder="Contoh: Gudang Benih Utama Blok B"
                required
                disabled={submitting}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-semibold text-slate-700">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={submitting}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
              >
                <option value="Aktif">Aktif</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Tidak Aktif">Tidak Aktif</option>
              </select>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-gray-200 bg-gray-50 px-5 py-3.5">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-gray-100 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {submitting ? "Menyimpan..." : "Simpan Gudang"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
