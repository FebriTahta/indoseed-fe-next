"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, CheckCircle2, Clock, Layers, Search, ShieldAlert } from "lucide-react";
import { barangMasukService } from "@/app/services/terimaBarangService";

const FALLBACK_HISTORY = [
  {
    id: "hist-1",
    waktu: "14/06/2024 14:32",
    noBm: "BM-2406-003",
    kategori: "Packing",
    sumber: "Pembelian Packing Internal",
    noReferensi: "PO-2406-015",
    aktivitas: "Verifikasi fisik",
    statusType: "parsial",
    keterangan: "Verifikasi qty 1.500 m (parsial), menunggu kiriman sisa 1.500 m.",
    pic: "Siti Rahayu (Gudang)",
  },
  {
    id: "hist-2",
    waktu: "14/06/2024 11:20",
    noBm: "BM-2406-002",
    kategori: "Packing",
    sumber: "Hasil Packing",
    noReferensi: "PKG-2406-008",
    aktivitas: "Kirim ke QC",
    statusType: "qc",
    keterangan: "Barang dikirim ke QC untuk pemeriksaan mutu.",
    pic: "Budi Santoso (QC)",
  },
  {
    id: "hist-3",
    waktu: "13/06/2024 16:45",
    noBm: "BM-2406-007",
    kategori: "Benih",
    sumber: "Retur Penjualan",
    noReferensi: "RET-2406-002",
    aktivitas: "Penerimaan selesai",
    statusType: "done",
    keterangan: "Penerimaan 1.000 kg, status Terposting.",
    pic: "Rina Amalia (Gudang)",
  },
  {
    id: "hist-4",
    waktu: "13/06/2024 10:18",
    noBm: "BM-2406-006",
    kategori: "Stok Umum",
    sumber: "Barang Umum",
    noReferensi: "PO-2406-017",
    aktivitas: "Penerimaan selesai",
    statusType: "done",
    keterangan: "Penerimaan 20 rim, status Terposting.",
    pic: "Andi Pratama (Gudang)",
  },
  {
    id: "hist-5",
    waktu: "12/06/2024 15:07",
    noBm: "BM-2406-005",
    kategori: "Bahan Treatment",
    sumber: "Pembelian Bahan Treatment",
    noReferensi: "PO-2406-016",
    aktivitas: "Dalam pemeriksaan",
    statusType: "inspect",
    keterangan: "Pemeriksaan kelengkapan dokumen (COA, MSDS).",
    pic: "Dewi Lestari (QC)",
  },
];

export default function RiwayatPenerimaan({ refreshKey = 0 }: { refreshKey?: number }) {
  const [search, setSearch] = useState("");
  const [dbHistory, setDbHistory] = useState<typeof FALLBACK_HISTORY>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    barangMasukService
      .getList({ pageSize: 100 })
      .then((res) => {
        const rows = res?.data || [];
        const mapped = rows.map((b: any) => {
          const dt = new Date(b.createdAt || b.tanggal);
          const waktu = isNaN(dt.getTime())
            ? "-"
            : dt.toLocaleString("id-ID", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });

          const isDone = b.statusPenerimaan === "Terposting";
          const isParsial = b.statusPenerimaan === "Parsial";

          return {
            id: b.id,
            waktu,
            noBm: b.noBm,
            kategori: b.kategori,
            sumber: b.sumber,
            noReferensi: b.noReferensi,
            aktivitas: isDone
              ? "Penerimaan selesai"
              : isParsial
              ? "Penerimaan parsial"
              : "Simpan draft",
            statusType: isDone ? "done" : isParsial ? "parsial" : "draft",
            keterangan: `${b.namaBarang || b.varietas || b.noReferensi} — diterima ${Number(
              b.qtyDiterima || 0
            ).toLocaleString("id-ID")} ${b.satuan || "kg"} ke ${b.namaGudang}${
              b.kodeRak ? ` (${b.kodeRak})` : ""
            }${b.catatan ? `. ${b.catatan}` : ""}`,
            pic: b.dibuatOleh || "Admin",
          };
        });
        setDbHistory(mapped);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [refreshKey]);

  const combinedHistory = useMemo(() => {
    if (dbHistory.length > 0) return [...dbHistory, ...FALLBACK_HISTORY];
    return FALLBACK_HISTORY;
  }, [dbHistory]);

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return combinedHistory;
    return combinedHistory.filter(
      (item) =>
        item.noBm.toLowerCase().includes(q) ||
        item.aktivitas.toLowerCase().includes(q) ||
        item.keterangan.toLowerCase().includes(q) ||
        item.pic.toLowerCase().includes(q) ||
        item.noReferensi.toLowerCase().includes(q)
    );
  }, [combinedHistory, search]);

  const renderActivityIcon = (type: string) => {
    switch (type) {
      case "done":
        return <Check className="h-4 w-4 text-green-600" />;
      case "parsial":
        return <Layers className="h-4 w-4 text-sky-600" />;
      case "qc":
        return <ShieldAlert className="h-4 w-4 text-amber-500" />;
      case "inspect":
        return <Search className="h-4 w-4 text-sky-600" />;
      default:
        return <CheckCircle2 className="h-4 w-4 text-slate-500" />;
    }
  };

  return (
    <div className="w-full rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-green-700" />
          <div>
            <h2 className="text-base font-semibold text-slate-800">
              Riwayat Penerimaan Terbaru
            </h2>
            <p className="text-xs text-slate-500">
              Log lengkap aktivitas penerimaan barang masuk ke gudang dan status postingnya.
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari No. BM, referensi, keterangan, PIC..."
            className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-700 placeholder:text-gray-400 focus:border-green-700 focus:outline-none"
          />
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="bg-green-50/70 text-slate-700">
              <th className="rounded-l-md px-3 py-2.5 font-semibold">Waktu</th>
              <th className="px-3 py-2.5 font-semibold">No. BM</th>
              <th className="px-3 py-2.5 font-semibold">Kategori / Sumber</th>
              <th className="px-3 py-2.5 font-semibold">Referensi</th>
              <th className="px-3 py-2.5 font-semibold">Aktivitas</th>
              <th className="px-3 py-2.5 font-semibold">Keterangan</th>
              <th className="rounded-r-md px-3 py-2.5 font-semibold">PIC / User</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && dbHistory.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  Memuat riwayat penerimaan...
                </td>
              </tr>
            ) : filteredHistory.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  Tidak ada riwayat penerimaan yang sesuai pencarian.
                </td>
              </tr>
            ) : (
              filteredHistory.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80">
                  <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                    {item.waktu}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                    {item.noBm}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="font-medium text-slate-800">{item.kategori}</div>
                    <div className="text-[11px] text-slate-500">{item.sumber}</div>
                  </td>
                  <td className="px-3 py-2.5 font-medium text-slate-700 whitespace-nowrap">
                    {item.noReferensi}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      {renderActivityIcon(item.statusType)}
                      {item.aktivitas}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-700">{item.keterangan}</td>
                  <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                    {item.pic}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
