"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { iconButtonClass } from "@/app/(components)/(content-layout)/shared/buttonStyles";
import { fifoFefoService } from "@/app/services/fifoFefoService";
import gudangService from "@/app/services/gudangService";
import { FifoFefoMeta, LotPrioritas, MetodePengeluaran, StatusUmur } from "@/app/types/fifoFefo";

export type Option = { value: string; label: string };

export const toOption = (options: Option[], value?: string) =>
  value ? options.find((o) => o.value === value) || { value, label: value } : null;

/** "1.250,5 kg" */
export const formatQty = (n: number | null | undefined, satuan?: string) =>
  n === null || n === undefined ? "-" : `${n.toLocaleString("id-ID", { maximumFractionDigits: 3 })}${satuan ? ` ${satuan}` : ""}`;

// ---------- Data referensi ----------

/** Meta modul (metode, kategori, pengaturan) — dimuat ulang saat `refreshKey` berubah. */
export function useFifoMeta(refreshKey = 0) {
  const [meta, setMeta] = useState<FifoFefoMeta | null>(null);
  useEffect(() => {
    let active = true;
    fifoFefoService
      .getMeta()
      .then((res) => active && setMeta(res.data))
      .catch((err) => console.error("Gagal memuat meta FIFO / FEFO:", err));
    return () => {
      active = false;
    };
  }, [refreshKey]);
  const kategoriOptions: Option[] = (meta?.kategori ?? []).map((k) => ({ value: k.kode, label: k.nama }));
  return { meta, kategoriOptions };
}

export type GudangOption = Option & { kategori: string; status: string };

/** Gudang aktif selain gudang karantina QC (lot karantina dikelola modul QC). */
export function useGudangOptions() {
  const [options, setOptions] = useState<GudangOption[]>([]);
  useEffect(() => {
    gudangService
      .getGudangs()
      .then((res) =>
        setOptions(
          (res.data || [])
            .filter((g) => g.kategori !== "karantina" && g.status === "Aktif")
            .sort((a, b) => a.kodeGudang.localeCompare(b.kodeGudang))
            .map((g) => ({ value: g.id, label: `${g.kodeGudang} — ${g.namaGudang}`, kategori: g.kategori, status: g.status }))
        )
      )
      .catch((err) => console.error("Gagal memuat gudang:", err));
  }, []);
  return options;
}

// ---------- Badge ----------

export const METODE_STYLE: Record<MetodePengeluaran, string> = {
  FEFO: "bg-amber-50 text-amber-700 border-amber-200",
  FIFO: "bg-sky-50 text-sky-700 border-sky-200",
};

export function MetodeBadge({ metode }: { metode: MetodePengeluaran }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${METODE_STYLE[metode]}`}>
      <i className={metode === "FEFO" ? "ri-calendar-event-line" : "ri-arrow-up-down-line"}></i>
      {metode}
    </span>
  );
}

export function PrioritasBadge({ lot }: { lot: Pick<LotPrioritas, "prioritas" | "blokir"> }) {
  if (lot.prioritas === null) {
    return (
      <span title={lot.blokir ?? undefined} className="inline-flex w-7 h-7 items-center justify-center rounded-full bg-rose-50 text-rose-600 border border-rose-200">
        <i className="ri-forbid-line"></i>
      </span>
    );
  }
  const first = lot.prioritas === 1;
  return (
    <span
      className={`inline-flex w-7 h-7 items-center justify-center rounded-full border text-xs font-bold ${
        first ? "bg-emerald-600 text-white border-emerald-600" : "bg-emerald-50 text-emerald-700 border-emerald-200"
      }`}
      title={first ? "Keluarkan lebih dulu" : `Prioritas ke-${lot.prioritas}`}
    >
      {lot.prioritas}
    </span>
  );
}

const UMUR_STYLE: Record<StatusUmur, string> = {
  Expired: "bg-rose-100 text-rose-800 border-rose-300",
  Kritis: "bg-rose-50 text-rose-700 border-rose-200",
  "Mendekati Expired": "bg-amber-50 text-amber-700 border-amber-200",
  Aman: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Tanpa Expired": "bg-gray-50 text-gray-500 border-gray-200",
};

export function SisaUmurBadge({ lot }: { lot: Pick<LotPrioritas, "statusUmur" | "sisaUmurHari"> }) {
  const text =
    lot.statusUmur === "Expired" ? "Expired" : lot.statusUmur === "Tanpa Expired" ? "Tanpa expired" : `${lot.sisaUmurHari} hari`;
  return (
    <span title={lot.statusUmur} className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${UMUR_STYLE[lot.statusUmur]}`}>
      {text}
    </span>
  );
}

const KEPATUHAN_STYLE: Record<string, string> = {
  Sesuai: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Penyimpangan: "bg-rose-50 text-rose-700 border-rose-200",
};

export function KepatuhanBadge({ kepatuhan }: { kepatuhan: string }) {
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${KEPATUHAN_STYLE[kepatuhan] ?? ""}`}>
      {kepatuhan}
    </span>
  );
}

const STATUS_TRX_STYLE: Record<string, string> = {
  Selesai: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Menunggu Approval": "bg-amber-50 text-amber-700 border-amber-200",
  Ditolak: "bg-gray-100 text-gray-600 border-gray-300",
};

export function StatusTransaksiBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${STATUS_TRX_STYLE[status] ?? ""}`}>
      {status}
    </span>
  );
}

// ---------- Kontrol ----------

interface ToggleProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}

export function Toggle({ id, checked, onChange, disabled, label }: ToggleProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 disabled:opacity-60 disabled:cursor-not-allowed ${
        checked ? "bg-emerald-600" : "bg-gray-300"
      }`}
    >
      <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
  );
}

interface FifoModalProps {
  open: boolean;
  title: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
}

/** Modal tampilan (non-form) dengan header hijau seperti CrudModal. */
export function FifoModal({ open, title, onClose, children, footer, maxWidthClass = "max-w-3xl" }: FifoModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[9999] overflow-y-auto">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="flex min-h-full items-center justify-center p-4">
        <div role="dialog" aria-modal="true" className={`relative w-full ${maxWidthClass} rounded-lg bg-white shadow-xl overflow-hidden border border-defaultborder animate-slide-down`}>
          <div className="flex items-center justify-between p-4 border-b border-defaultborder bg-emerald-600 text-white">
            <h5 className="text-white font-bold mb-0 text-sm sm:text-base">{title}</h5>
            <button type="button" onClick={onClose} className="text-white/80 hover:text-white" aria-label="Tutup">
              <i className="ri-close-line text-2xl"></i>
            </button>
          </div>
          <div className="p-5 max-h-[72vh] overflow-y-auto">{children}</div>
          {footer && <div className="flex flex-wrap items-center justify-end gap-2 p-4 border-t border-defaultborder bg-gray-50">{footer}</div>}
        </div>
      </div>
    </div>,
    document.body
  );
}

export function KeluarkanIconButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} title="Keluarkan stok" aria-label="Keluarkan stok" className={iconButtonClass("amber")}>
      <i className="ri-logout-box-r-line"></i>
    </button>
  );
}

/** Keterangan singkat metode FIFO / FEFO. */
export function MetodeLegend() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2.5 text-[11px] text-sky-900">
      <i className="ri-information-line text-base text-sky-600 hidden sm:block"></i>
      <span>
        <b>FEFO</b>: prioritas pengeluaran berdasarkan tanggal kedaluwarsa terdekat.
      </span>
      <span className="hidden sm:inline text-sky-300">|</span>
      <span>
        <b>FIFO</b>: prioritas pengeluaran berdasarkan tanggal penerimaan paling awal.
      </span>
    </div>
  );
}

// ---------- Export ----------

/** Unduh CSV (UTF-8 BOM agar terbaca rapi di Excel). */
export function downloadCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers, ...rows].map((r) => r.map(esc).join(";")).join("\n");
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const csvDate = (v?: string | null) => (v ? new Date(v).toLocaleDateString("id-ID") : "");
