"use client";

import React, { useEffect, useRef, useState } from "react";
import { Layers, Loader2, Plus, X } from "lucide-react";
import { toast } from "react-toastify";
import rakService from "@/app/services/rakService";

export interface GudangSelectItem {
  id: string;
  kodeGudang: string;
  namaGudang: string;
  kategori?: string;
}

export interface CreatedRakData {
  id: string;
  kodeRak: string;
  namaRak: string;
  gudangId: string | null;
  kodeGudang?: string | null;
  namaGudang?: string | null;
  kategori: string;
  kapasitas?: number | null;
  baris?: string | null;
  kolom?: string | null;
  level?: string | null;
  status: string;
}

interface ModalAddRakProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (rak: CreatedRakData) => void;
  gudangOptions: GudangSelectItem[];
  defaultGudangId?: string;
  existingRaks?: { kodeRak: string }[];
  onRequestAddGudang?: () => void;
}

const RAK_CATEGORIES = [
  { value: "benih", label: "Rak Benih" },
  { value: "packing", label: "Rak Packing" },
  { value: "treatment", label: "Rak Bahan Treatment" },
  { value: "umum", label: "Rak Umum" },
];

const suggestNextRakKode = (kat: string, existing: { kodeRak: string }[] = []) => {
  const prefixMap: Record<string, string> = {
    benih: "RAK-BNH-",
    packing: "RAK-PCK-",
    treatment: "RAK-TRT-",
    umum: "RAK-UMM-",
  };
  const prefix = prefixMap[kat] || "RAK-";
  let maxNum = 0;
  for (const r of existing) {
    if (r.kodeRak?.startsWith(prefix)) {
      const match = r.kodeRak.match(/(\d+)$/);
      if (match) {
        const n = parseInt(match[1], 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(2, "0")}`;
};

const normalizeRakKategori = (gudangKategori?: string) => {
  if (!gudangKategori) return "benih";
  const k = gudangKategori.toLowerCase();
  if (k === "packing" || k === "treatment" || k === "umum" || k === "benih") return k;
  return "benih";
};

export default function ModalAddRak({
  isOpen,
  onClose,
  onSuccess,
  gudangOptions,
  defaultGudangId = "",
  existingRaks = [],
  onRequestAddGudang,
}: ModalAddRakProps) {
  const [gudangId, setGudangId] = useState(defaultGudangId);
  const [kategori, setKategori] = useState("benih");
  const [kodeRak, setKodeRak] = useState("");
  const [namaRak, setNamaRak] = useState("");
  const [kapasitas, setKapasitas] = useState("1000");
  const [baris, setBaris] = useState("A");
  const [kolom, setKolom] = useState("1");
  const [level, setLevel] = useState("1");
  const [status, setStatus] = useState("Aktif");
  const [keterangan, setKeterangan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      const targetGudang =
        gudangOptions.find((g) => g.id === defaultGudangId) || gudangOptions[0];
      const resolvedGudangId = targetGudang?.id || "";
      const resolvedKat = normalizeRakKategori(targetGudang?.kategori);
      setGudangId(resolvedGudangId);
      setKategori(resolvedKat);
      setKodeRak(suggestNextRakKode(resolvedKat, existingRaks));
      setNamaRak("");
      setKapasitas("1000");
      setBaris("A");
      setKolom("1");
      setLevel("1");
      setStatus("Aktif");
      setKeterangan("");
    }
    prevOpenRef.current = isOpen;
  }, [isOpen, defaultGudangId, gudangOptions, existingRaks]);

  // Update selected gudang if defaultGudangId changes (e.g. after creating a new gudang) while modal is open
  useEffect(() => {
    if (isOpen && defaultGudangId) {
      setGudangId(defaultGudangId);
    }
  }, [isOpen, defaultGudangId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKode = kodeRak.trim().toUpperCase();
    const cleanNama = namaRak.trim();

    if (!gudangId) {
      toast.warning("Gudang penempatan wajib dipilih");
      return;
    }
    if (!cleanKode) {
      toast.warning("Kode Rak wajib diisi");
      return;
    }
    if (!cleanNama) {
      toast.warning("Nama Rak wajib diisi");
      return;
    }

    const selectedGudang = gudangOptions.find((g) => g.id === gudangId);

    setSubmitting(true);
    try {
      const payload = {
        kodeRak: cleanKode,
        namaRak: cleanNama,
        gudangId: selectedGudang?.id || gudangId,
        kodeGudang: selectedGudang?.kodeGudang || null,
        namaGudang: selectedGudang?.namaGudang || null,
        kategori,
        kapasitas: Number(kapasitas) || 1000,
        baris: baris.trim().toUpperCase() || "A",
        kolom: kolom.trim() || "1",
        level: level.trim() || "1",
        status,
        keterangan: keterangan.trim() || null,
      };

      const res: any = await rakService.createRak(payload);
      if (res?.status === "error") {
        throw new Error(res?.message || "Gagal menambahkan rak");
      }

      const created: CreatedRakData = res?.data;
      toast.success(res?.message || `Rak ${cleanKode} berhasil ditambahkan`);
      onSuccess(created);
      onClose();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || err?.message || "Gagal menambahkan rak"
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
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 bg-emerald-700 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
              <Layers className="h-4 w-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white leading-tight">
                Tambah Rak Baru
              </h3>
              <p className="text-[11px] text-emerald-100">
                Rak baru akan langsung dipilih sebagai lokasi penyimpanan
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
          <div className="max-h-[75vh] space-y-4 overflow-y-auto p-5 text-xs">
            {/* Gudang Penempatan */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="font-semibold text-slate-700">
                  Gudang Penempatan <span className="text-red-500">*</span>
                </label>
                {onRequestAddGudang && (
                  <button
                    type="button"
                    onClick={onRequestAddGudang}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                  >
                    <Plus className="h-3 w-3" />
                    Tambah Gudang Baru
                  </button>
                )}
              </div>
              <select
                value={gudangId}
                onChange={(e) => {
                  const id = e.target.value;
                  setGudangId(id);
                  const found = gudangOptions.find((g) => g.id === id);
                  if (found?.kategori) {
                    const nextKat = normalizeRakKategori(found.kategori);
                    setKategori(nextKat);
                  }
                }}
                disabled={submitting}
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
              >
                <option value="">-- Pilih Gudang --</option>
                {gudangOptions.map((g) => (
                  <option key={g.id} value={g.id}>
                    [{g.kodeGudang}] {g.namaGudang}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">
                  Kode Rak <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={kodeRak}
                  onChange={(e) => setKodeRak(e.target.value.toUpperCase())}
                  placeholder="Contoh: RAK-BNH-05"
                  required
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 font-mono text-xs font-semibold text-slate-800 uppercase focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">
                  Kategori Rak <span className="text-red-500">*</span>
                </label>
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                >
                  {RAK_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-semibold text-slate-700">
                Nama Rak <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={namaRak}
                onChange={(e) => setNamaRak(e.target.value)}
                placeholder="Contoh: Rak Benih Padi A1"
                required
                disabled={submitting}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">
                  Kapasitas (kg)
                </label>
                <input
                  type="number"
                  min={0}
                  value={kapasitas}
                  onChange={(e) => setKapasitas(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">
                  Baris
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={baris}
                  onChange={(e) => setBaris(e.target.value.toUpperCase())}
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-center font-mono text-xs uppercase text-slate-800 focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">
                  Kolom
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={kolom}
                  onChange={(e) => setKolom(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-center font-mono text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">
                  Level
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-center font-mono text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">
                  Status Rak
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Penuh">Penuh</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Tidak Aktif">Tidak Aktif</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">
                  Keterangan
                </label>
                <input
                  type="text"
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Catatan tambahan (opsional)"
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                />
              </div>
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
              {submitting ? "Menyimpan..." : "Simpan Rak"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
