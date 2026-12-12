"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Download,
  Eye,
  FileCheck2,
  Pencil,
  Plus,
  ScanLine,
  Search,
  SlidersHorizontal,
  UserCheck,
} from "lucide-react";

const SUMMARY_CARDS = [
  {
    title: "Total Opname",
    value: "24",
    subtitle: "Transaksi",
    icon: ClipboardList,
    cardCls: "bg-green-50/70 border-green-100",
    iconWrapCls: "bg-green-100 text-green-700",
  },
  {
    title: "Dalam Proses",
    value: "3",
    subtitle: "Transaksi",
    icon: Clock,
    cardCls: "bg-slate-50 border-slate-200/80",
    iconWrapCls: "bg-slate-200/70 text-slate-600",
  },
  {
    title: "Menunggu Approval",
    value: "2",
    subtitle: "Transaksi",
    icon: FileCheck2,
    cardCls: "bg-amber-50/70 border-amber-100",
    iconWrapCls: "bg-amber-100 text-amber-600",
  },
  {
    title: "Selesai",
    value: "19",
    subtitle: "Transaksi",
    icon: CheckCircle2,
    cardCls: "bg-indigo-50/60 border-indigo-100",
    iconWrapCls: "bg-indigo-100 text-indigo-600",
  },
];

const OPNAME_DATA = [
  {
    noOpname: "SO-2611-006",
    tanggal: "27/11/2026",
    jenis: "Berkala (Bulanan)",
    gudang: "Gudang Benih A",
    kategori: "Benih",
    itemDiperiksa: 42,
    selisih: "-2,00 kg",
    selisihType: "minus",
    status: "Dalam Proses",
    actions: ["view", "edit"],
  },
  {
    noOpname: "SO-2611-005",
    tanggal: "26/11/2026",
    jenis: "Cycle Count",
    gudang: "Gudang Packing",
    kategori: "Packing",
    itemDiperiksa: 28,
    selisih: "0",
    selisihType: "zero",
    status: "Menunggu Approval",
    actions: ["view"],
  },
  {
    noOpname: "SO-2611-004",
    tanggal: "25/11/2026",
    jenis: "Khusus",
    gudang: "Gudang Treatment",
    kategori: "Treatment",
    itemDiperiksa: 15,
    selisih: "+1,50 kg",
    selisihType: "plus",
    status: "Verifikasi",
    actions: ["view"],
  },
  {
    noOpname: "SO-2611-003",
    tanggal: "24/11/2026",
    jenis: "Berkala (Bulanan)",
    gudang: "Gudang Umum",
    kategori: "Umum",
    itemDiperiksa: 32,
    selisih: "-0,50 pcs",
    selisihType: "minus",
    status: "Selesai",
    actions: ["view", "download"],
  },
  {
    noOpname: "SO-2611-002",
    tanggal: "23/11/2026",
    jenis: "Berkala (Bulanan)",
    gudang: "Gudang Benih B",
    kategori: "Benih",
    itemDiperiksa: 36,
    selisih: "0",
    selisihType: "zero",
    status: "Selesai",
    actions: ["view", "download"],
  },
  {
    noOpname: "SO-2611-001",
    tanggal: "20/11/2026",
    jenis: "Cycle Count",
    gudang: "Gudang Benih A",
    kategori: "Benih",
    itemDiperiksa: 20,
    selisih: "+2,00 kg",
    selisihType: "plus",
    status: "Selesai",
    actions: ["view", "download"],
  },
];

const WORKFLOW_STEPS = [
  {
    title: "Buat Opname",
    desc: "Tentukan jenis, gudang dan ruang lingkup",
    icon: ClipboardList,
  },
  {
    title: "Hitung Fisik",
    desc: "Lakukan penghitungan di lokasi",
    icon: ScanLine,
  },
  {
    title: "Verifikasi",
    desc: "Periksa hasil dan selisih stok",
    icon: ClipboardCheck,
  },
  {
    title: "Approval",
    desc: "Persetujuan hasil opname",
    icon: UserCheck,
  },
  {
    title: "Penyesuaian Stok",
    desc: "Posting koreksi persediaan",
    icon: SlidersHorizontal,
  },
  {
    title: "Selesai",
    desc: "Hasil tersimpan & terdokumentasi",
    icon: CheckCircle2,
  },
];

function StatusBadge({ status }) {
  const styles = {
    "Dalam Proses": "border-amber-200 bg-amber-50 text-amber-800",
    "Menunggu Approval": "border-amber-200 bg-amber-50 text-amber-800",
    Verifikasi: "border-blue-200 bg-blue-50 text-blue-700",
    Selesai: "border-green-200 bg-green-50 text-green-700",
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
        styles[status] || "border-gray-200 bg-gray-50 text-gray-700"
      }`}
    >
      {status}
    </span>
  );
}

export default function StockOpnamePage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [gudang, setGudang] = useState("Semua Gudang");
  const [kategori, setKategori] = useState("Semua Kategori");
  const [status, setStatus] = useState("Semua Status");
  const [periode, setPeriode] = useState("Bulan Ini");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredData = useMemo(() => {
    return OPNAME_DATA.filter((row) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        row.noOpname.toLowerCase().includes(q) ||
        row.gudang.toLowerCase().includes(q) ||
        row.jenis.toLowerCase().includes(q) ||
        row.kategori.toLowerCase().includes(q);
      const matchGudang = gudang === "Semua Gudang" || row.gudang === gudang;
      const matchKategori =
        kategori === "Semua Kategori" || row.kategori === kategori;
      const matchStatus = status === "Semua Status" || row.status === status;

      return matchSearch && matchGudang && matchKategori && matchStatus;
    });
  }, [search, gudang, kategori, status]);

  const getSelisihClass = (type) => {
    if (type === "minus") return "font-semibold text-red-600";
    if (type === "plus") return "font-semibold text-green-600";
    return "font-medium text-slate-700";
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 text-slate-800">
      <div className="mx-auto space-y-5">
        {/* Top Action Button */}
        <div className="flex justify-end">
          <button
            onClick={() => router.push('/gudang/stok-opname/tambah')}
            type="button"
            className="inline-flex items-center gap-2 rounded-lg bg-green-800 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-green-900"
          >
            <Plus className="h-4 w-4" />
            Stock Opname
          </button>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SUMMARY_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className={`flex items-center gap-4 rounded-xl border p-4 shadow-sm ${card.cardCls}`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${card.iconWrapCls}`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-600">
                    {card.title}
                  </div>
                  <div className="text-2xl font-bold text-slate-900 leading-tight">
                    {card.value}
                  </div>
                  <div className="text-xs text-slate-500">{card.subtitle}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Main Table Card */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h1 className="mb-4 text-base font-bold text-slate-800">
            Daftar Stock Opname
          </h1>

          {/* Search & Filters */}
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[240px] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nomor opname, gudang, atau keterangan..."
                className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-700 placeholder:text-gray-400 focus:border-green-700 focus:outline-none"
              />
            </div>

            <select
              value={gudang}
              onChange={(e) => setGudang(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-green-700 focus:outline-none"
            >
              <option>Semua Gudang</option>
              <option>Gudang Benih A</option>
              <option>Gudang Benih B</option>
              <option>Gudang Packing</option>
              <option>Gudang Treatment</option>
              <option>Gudang Umum</option>
            </select>

            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-green-700 focus:outline-none"
            >
              <option>Semua Kategori</option>
              <option>Benih</option>
              <option>Packing</option>
              <option>Treatment</option>
              <option>Umum</option>
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-green-700 focus:outline-none"
            >
              <option>Semua Status</option>
              <option>Dalam Proses</option>
              <option>Menunggu Approval</option>
              <option>Verifikasi</option>
              <option>Selesai</option>
            </select>

            <div className="relative flex items-center">
              <Calendar className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-500" />
              <select
                value={periode}
                onChange={(e) => setPeriode(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white py-2 pl-8 pr-4 text-xs font-medium text-slate-700 focus:border-green-700 focus:outline-none"
              >
                <option>Bulan Ini</option>
                <option>Bulan Lalu</option>
                <option>3 Bulan Terakhir</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-slate-50 text-slate-700">
                  <th className="px-3 py-3 font-semibold">No. Opname</th>
                  <th className="px-3 py-3 font-semibold">Tanggal</th>
                  <th className="px-3 py-3 font-semibold">Jenis Opname</th>
                  <th className="px-3 py-3 font-semibold">Gudang</th>
                  <th className="px-3 py-3 font-semibold">Kategori</th>
                  <th className="px-3 py-3 text-center font-semibold">Item Diperiksa</th>
                  <th className="px-3 py-3 text-center font-semibold">Selisih</th>
                  <th className="px-3 py-3 text-center font-semibold">Status</th>
                  <th className="px-3 py-3 text-center font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredData.map((row) => (
                  <tr key={row.noOpname} className="hover:bg-slate-50/70">
                    <td className="px-3 py-3 font-semibold text-slate-800 whitespace-nowrap">
                      {row.noOpname}
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                      {row.tanggal}
                    </td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                      {row.jenis}
                    </td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                      {row.gudang}
                    </td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                      {row.kategori}
                    </td>
                    <td className="px-3 py-3 text-center font-medium text-slate-700">
                      {row.itemDiperiksa}
                    </td>
                    <td
                      className={`px-3 py-3 text-center whitespace-nowrap ${getSelisihClass(
                        row.selisihType
                      )}`}
                    >
                      {row.selisih}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        {row.actions.includes("view") && (
                          <button
                            type="button"
                            title="Lihat Detail"
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-slate-600 hover:bg-gray-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {row.actions.includes("edit") && (
                          <button
                            type="button"
                            title="Edit Opname"
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-slate-600 hover:bg-gray-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {row.actions.includes("download") && (
                          <button
                            type="button"
                            title="Unduh Laporan"
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-slate-600 hover:bg-gray-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredData.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-gray-400">
                      Tidak ada data stock opname yang sesuai filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-500">
            <span>Menampilkan 1 - {filteredData.length} dari 24 data</span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-slate-600 hover:bg-gray-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {[1, 2, 3, 4].map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold ${
                    currentPage === page
                      ? "bg-green-800 text-white"
                      : "text-slate-600 hover:bg-gray-100"
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(4, p + 1))}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-slate-600 hover:bg-gray-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Workflow Card */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-5 text-base font-bold text-slate-800">
            Alur Proses Stock Opname
          </h2>

          <div className="flex flex-col items-center justify-between gap-4 lg:flex-row lg:items-start">
            {WORKFLOW_STEPS.map((stepItem, idx) => {
              const Icon = stepItem.icon;
              return (
                <React.Fragment key={stepItem.title}>
                  <div className="flex flex-1 flex-col items-center text-center">
                    <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-700">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="text-xs font-bold text-slate-800">
                      {stepItem.title}
                    </div>
                    <p className="mt-1 max-w-[140px] text-[11px] leading-snug text-slate-500">
                      {stepItem.desc}
                    </p>
                  </div>

                  {idx < WORKFLOW_STEPS.length - 1 && (
                    <ArrowRight className="hidden h-4 w-4 shrink-0 text-gray-400 lg:mt-4 lg:block" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}