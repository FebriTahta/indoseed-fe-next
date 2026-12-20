"use client";

import React, { useEffect, useState } from "react";
import { monitoringExpiredService } from "@/app/services/monitoringExpiredService";
import { MonitoringExpiredMeta, RingkasanExpired, StatusExpired } from "@/app/types/monitoringExpired";
import { formatDate, toDateInputValue } from "@/app/lib/format";
import { Option } from "../../fifo-fefo/components/shared";

export {
  csvDate,
  downloadCsv,
  FifoModal as ExpiredModal,
  formatQty,
  toOption,
  Toggle,
  useGudangOptions,
} from "../../fifo-fefo/components/shared";
export type { GudangOption, Option } from "../../fifo-fefo/components/shared";

// ---------- Data referensi ----------

/** Meta modul (jenis tindakan, kategori, role, PIC) — dimuat ulang saat `refreshKey` berubah. */
export function useExpiredMeta(refreshKey = 0) {
  const [meta, setMeta] = useState<MonitoringExpiredMeta | null>(null);
  useEffect(() => {
    let active = true;
    monitoringExpiredService
      .getMeta()
      .then((res) => active && setMeta(res.data))
      .catch((err) => console.error("Gagal memuat meta Monitoring Expired:", err));
    return () => {
      active = false;
    };
  }, [refreshKey]);
  const kategoriOptions: Option[] = (meta?.kategori ?? []).map((k) => ({ value: k.kode, label: k.nama }));
  const tindakanOptions: Option[] = (meta?.jenisTindakan ?? []).map((j) => ({ value: j.kode, label: j.kode }));
  return { meta, kategoriOptions, tindakanOptions };
}

export const STATUS_EXPIRED_OPTIONS: Option[] = (["Expired", "Kritis", "Peringatan", "Aman"] as StatusExpired[]).map((v) => ({ value: v, label: v }));

// ---------- Badge ----------

const STATUS_STYLE: Record<StatusExpired, string> = {
  Expired: "bg-rose-100 text-rose-700 border-rose-200",
  Kritis: "bg-orange-50 text-orange-700 border-orange-200",
  Peringatan: "bg-amber-50 text-amber-700 border-amber-200",
  Aman: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export function StatusExpiredBadge({ status }: { status: StatusExpired }) {
  return (
    <span className={`inline-flex items-center justify-center min-w-[78px] rounded-md border px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[status] ?? ""}`}>
      {status}
    </span>
  );
}

/** "-7 hari" merah untuk yang sudah lewat. */
export function SisaUmur({ hari, status }: { hari: number | null | undefined; status?: StatusExpired }) {
  if (hari === null || hari === undefined) return <span className="text-gray-400">-</span>;
  const lewat = hari <= 0 || status === "Expired";
  return (
    <span className={`inline-flex rounded-md px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${lewat ? "bg-rose-50 text-rose-600" : "text-gray-700"}`}>
      {hari} hari
    </span>
  );
}

const PENGAJUAN_STYLE: Record<string, string> = {
  "Menunggu Approval": "bg-amber-50 text-amber-700 border-amber-200",
  Diproses: "bg-sky-50 text-sky-700 border-sky-200",
  Selesai: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Ditolak: "bg-rose-50 text-rose-600 border-rose-200",
  "Belum Diajukan": "bg-gray-100 text-gray-600 border-gray-200",
};

const PENGAJUAN_ICON: Record<string, string> = {
  "Menunggu Approval": "ri-time-line",
  Diproses: "ri-loader-2-line",
  Selesai: "ri-checkbox-circle-line",
  Ditolak: "ri-close-circle-line",
  "Belum Diajukan": "ri-subtract-line",
};

export function StatusPengajuanBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${PENGAJUAN_STYLE[status] ?? ""}`}>
      <i className={PENGAJUAN_ICON[status] ?? "ri-information-line"}></i>
      {status}
    </span>
  );
}

export const TINDAKAN_ICON: Record<string, string> = {
  Monitoring: "ri-eye-line",
  Evaluasi: "ri-clipboard-line",
  "Pengujian Ulang": "ri-flask-line",
  Karantina: "ri-archive-drawer-line",
  "Retur ke Pemasok": "ri-arrow-go-back-line",
  Pemusnahan: "ri-delete-bin-6-line",
  "Penyesuaian Stok": "ri-edit-2-line",
};

/** Chip tindakan; `variant="saran"` untuk rekomendasi yang belum diajukan. */
export function TindakanChip({ jenis, variant = "aktif" }: { jenis?: string | null; variant?: "aktif" | "saran" }) {
  if (!jenis) return <span className="text-gray-400">-</span>;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
        variant === "saran" ? "border-dashed border-gray-300 bg-white text-gray-600" : "border-gray-200 bg-gray-50 text-gray-800"
      }`}
      title={variant === "saran" ? "Rekomendasi sistem (belum diajukan)" : undefined}
    >
      <i className={`${TINDAKAN_ICON[jenis] ?? "ri-task-line"} text-gray-500`}></i>
      {jenis}
    </span>
  );
}

export function DeadlineText({ deadline, aktif }: { deadline?: string | null; aktif: boolean }) {
  if (!deadline) return <span className="text-gray-400">-</span>;
  const lewat = aktif && new Date(deadline) < new Date(new Date().toDateString());
  return (
    <span className={`whitespace-nowrap ${lewat ? "font-semibold text-rose-600" : ""}`} title={lewat ? "Melewati deadline" : undefined}>
      {formatDate(deadline)}
      {lewat && <i className="ri-alarm-warning-line ml-1"></i>}
    </span>
  );
}

// ---------- Timeline ----------

interface TimelineProps {
  ringkasan: RingkasanExpired | null;
  active?: StatusExpired | "";
  onSelect?: (status: StatusExpired) => void;
}

/** Garis waktu jumlah lot per status masa berlaku, berdasarkan batas global. */
export function TimelineExpired({ ringkasan, active, onSelect }: TimelineProps) {
  const b = ringkasan?.batas ?? { peringatan: 90, kritis: 30, blokir: 0 };
  const titik: { status: StatusExpired; jumlah: number; rentang: string; batas: string; text: string; badge: string; dot: string }[] = [
    { status: "Expired", jumlah: ringkasan?.expired ?? 0, rentang: b.blokir > 0 ? `(≤ ${b.blokir} hari)` : "(sudah lewat)", batas: `≤ ${b.blokir} hari`, text: "text-rose-600", badge: "bg-rose-100 text-rose-700", dot: "bg-rose-600" },
    { status: "Kritis", jumlah: ringkasan?.kritis ?? 0, rentang: `(${b.blokir + 1} – ${b.kritis} hari)`, batas: `≤ ${b.kritis} hari`, text: "text-orange-500", badge: "bg-orange-100 text-orange-700", dot: "bg-orange-500" },
    { status: "Peringatan", jumlah: ringkasan?.peringatan ?? 0, rentang: `(${b.kritis + 1} – ${b.peringatan} hari)`, batas: `≤ ${b.peringatan} hari`, text: "text-amber-500", badge: "bg-amber-100 text-amber-700", dot: "bg-amber-400" },
    { status: "Aman", jumlah: ringkasan?.aman ?? 0, rentang: `(> ${b.peringatan} hari)`, batas: `> ${b.peringatan} hari`, text: "text-emerald-700", badge: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-600" },
  ];
  const tanggal = ringkasan ? new Date(ringkasan.tanggal) : new Date();

  return (
    <div className="bg-white p-4 sm:p-5 rounded-xl shadow-sm border border-gray-100">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h6 className="font-semibold text-gray-800 text-sm mb-0 flex items-center gap-2">
          <i className="ri-timeline-view text-emerald-600"></i> Timeline Expired
        </h6>
        <span className="text-[11px] text-gray-500">Batas global • kategori dengan aturan khusus memakai batasnya sendiri</span>
      </div>
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        <div className="md:w-28 shrink-0">
          <div className="text-sm font-bold text-gray-800">Hari ini</div>
          <div className="text-xs text-gray-500">{tanggal.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</div>
          {ringkasan && (
            <div className="mt-2 text-[11px] text-gray-500">
              <b className="text-gray-800">{ringkasan.totalLot.toLocaleString("id-ID")}</b> lot
              {ringkasan.tanpaExpired > 0 && <span className="block">{ringkasan.tanpaExpired.toLocaleString("id-ID")} tanpa expired</span>}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="grid grid-cols-4 gap-1 text-center">
            {titik.map((t) => (
              <button
                key={t.status}
                type="button"
                onClick={() => onSelect?.(t.status)}
                disabled={!onSelect}
                className={`rounded-lg px-1 py-1.5 transition-colors ${onSelect ? "hover:bg-gray-50" : "cursor-default"} ${active === t.status ? "bg-gray-50 ring-1 ring-gray-200" : ""}`}
                title={onSelect ? `Tampilkan lot ${t.status}` : undefined}
              >
                <div className={`text-sm sm:text-base font-bold ${t.text}`}>{t.jumlah.toLocaleString("id-ID")} Lot</div>
                <span className={`inline-block mt-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${t.badge}`}>{t.status}</span>
                <div className="mt-1 text-[10px] sm:text-[11px] text-gray-500">{t.rentang}</div>
              </button>
            ))}
          </div>
          <div className="relative mt-3 mb-1 h-6">
            <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-600" />
            <div className="relative grid grid-cols-4 h-full">
              {titik.map((t) => (
                <div key={t.status} className="flex items-center justify-center">
                  <span className={`h-4 w-4 rounded-full border-[3px] border-white shadow ${t.dot}`} />
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-4 text-center text-[10px] sm:text-[11px] text-gray-600">
            {titik.map((t) => (
              <span key={t.status}>{t.batas}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Periode ----------

export type Periode = "bulan-ini" | "bulan-lalu" | "3-bulan" | "tahun-ini" | "semua";

export const PERIODE_OPTIONS: Option[] = [
  { value: "semua", label: "Semua Periode" },
  { value: "bulan-ini", label: "Bulan Ini" },
  { value: "bulan-lalu", label: "Bulan Lalu" },
  { value: "3-bulan", label: "3 Bulan Terakhir" },
  { value: "tahun-ini", label: "Tahun Ini" },
];

/** Rentang tanggal (YYYY-MM-DD) untuk pilihan periode. */
export const rentangPeriode = (p: Periode, now = new Date()): { startDate?: string; endDate?: string } => {
  const y = now.getFullYear();
  const m = now.getMonth();
  const range = (a: Date, b: Date) => ({ startDate: toDateInputValue(a), endDate: toDateInputValue(b) });
  switch (p) {
    case "bulan-ini":
      return range(new Date(y, m, 1), new Date(y, m + 1, 0));
    case "bulan-lalu":
      return range(new Date(y, m - 1, 1), new Date(y, m, 0));
    case "3-bulan":
      return range(new Date(y, m - 2, 1), new Date(y, m + 1, 0));
    case "tahun-ini":
      return range(new Date(y, 0, 1), new Date(y, 11, 31));
    default:
      return {};
  }
};

/** Deadline default sesuai tingkat urgensi. */
export const deadlineDefault = (status?: StatusExpired) => {
  const hari = status === "Expired" || status === "Kritis" ? 7 : status === "Peringatan" ? 14 : 30;
  return toDateInputValue(new Date(Date.now() + hari * 24 * 60 * 60 * 1000));
};
