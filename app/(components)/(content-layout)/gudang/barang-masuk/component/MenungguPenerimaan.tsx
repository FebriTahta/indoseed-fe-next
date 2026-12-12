import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Box,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Layers,
  MoreVertical,
  Package,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  ShoppingCart,
  Sprout,
  Users,
} from "lucide-react";

const CATEGORY_TABS = ["Semua", "Benih", "Packing", "Bahan Treatment", "Stok Umum"];

const INITIAL_DATA = [
  {
    noBm: "BM-2406-001",
    tanggal: "14/06/2024",
    sumber: "Hasil Produksi Benih",
    sumberType: "produksi",
    kategori: "Benih",
    barang: "Inpari 32 (Benih Dasar)",
    batch: "PRD-2406-001",
    qtyDikirim: "5.000 kg",
    qtyDiterima: "-",
    statusMutu: "-",
    lokasi: "Gudang Benih A",
    statusPenerimaan: "Menunggu",
  },
  {
    noBm: "BM-2406-002",
    tanggal: "14/06/2024",
    sumber: "Hasil Packing",
    sumberType: "packing",
    kategori: "Packing",
    barang: "Kemasan 5 kg",
    batch: "PKG-2406-008",
    qtyDikirim: "10.000 pcs",
    qtyDiterima: "-",
    statusMutu: "-",
    lokasi: "Gudang Packing",
    statusPenerimaan: "Menunggu QC",
  },
  {
    noBm: "BM-2406-003",
    tanggal: "13/06/2024",
    sumber: "Pembelian Packing Internal",
    sumberType: "pembelian",
    kategori: "Packing",
    barang: "Plastik PE 0,08 mm",
    batch: "PO-2406-015",
    qtyDikirim: "3.000 m",
    qtyDiterima: "1.500 m",
    statusMutu: "Lulus",
    lokasi: "Gudang Packing",
    statusPenerimaan: "Parsial",
  },
  {
    noBm: "BM-2406-004",
    tanggal: "13/06/2024",
    sumber: "Titipan Packing Customer",
    sumberType: "customer",
    kategori: "Packing",
    barang: "Karung 25 kg (Customer)",
    batch: "CST-2406-003",
    qtyDikirim: "2.000 pcs",
    qtyDiterima: "2.000 pcs",
    statusMutu: "Lulus",
    lokasi: "Gudang Customer",
    statusPenerimaan: "Terposting",
  },
  {
    noBm: "BM-2406-005",
    tanggal: "12/06/2024",
    sumber: "Pembelian Bahan Treatment",
    sumberType: "pembelian",
    kategori: "Bahan Treatment",
    barang: "Fungisida Benih A",
    batch: "PO-2406-016",
    qtyDikirim: "50 kg",
    qtyDiterima: "-",
    statusMutu: "-",
    lokasi: "Gudang Treatment",
    statusPenerimaan: "Dalam Pemeriksaan",
  },
  {
    noBm: "BM-2406-006",
    tanggal: "12/06/2024",
    sumber: "Barang Umum",
    sumberType: "umum",
    kategori: "Stok Umum",
    barang: "Office Paper A4",
    batch: "PO-2406-017",
    qtyDikirim: "20 rim",
    qtyDiterima: "20 rim",
    statusMutu: "Lulus",
    lokasi: "Gudang Umum",
    statusPenerimaan: "Terposting",
  },
  {
    noBm: "BM-2406-007",
    tanggal: "11/06/2024",
    sumber: "Retur Penjualan",
    sumberType: "retur",
    kategori: "Benih",
    barang: "Ciherang (Benih Pokok)",
    batch: "RET-2406-002",
    qtyDikirim: "1.000 kg",
    qtyDiterima: "1.000 kg",
    statusMutu: "Lulus",
    lokasi: "Gudang Benih A",
    statusPenerimaan: "Terposting",
  },
  {
    noBm: "BM-2406-008",
    tanggal: "11/06/2024",
    sumber: "Transfer Antargudang",
    sumberType: "transfer",
    kategori: "Benih",
    barang: "Mekongga (Benih Dasar)",
    batch: "TRF-2406-004",
    qtyDikirim: "2.500 kg",
    qtyDiterima: "-",
    statusMutu: "-",
    lokasi: "Gudang Benih B",
    statusPenerimaan: "Menunggu",
  },
];

const RECENT_HISTORY = [
  {
    waktu: "14/06/2024 14:32",
    noBm: "BM-2406-003",
    aktivitas: "Verifikasi fisik",
    icon: CheckCircle2,
    iconColor: "text-green-600",
    keterangan: "Verifikasi qty 1.500 m (parsial), menunggu kiriman sisa 1.500 m.",
    pic: "Siti Rahayu (Gudang)",
  },
  {
    waktu: "14/06/2024 11:20",
    noBm: "BM-2406-002",
    aktivitas: "Kirim ke QC",
    icon: ShieldAlert,
    iconColor: "text-amber-500",
    keterangan: "Barang dikirim ke QC untuk pemeriksaan mutu.",
    pic: "Budi Santoso (QC)",
  },
  {
    waktu: "13/06/2024 16:45",
    noBm: "BM-2406-007",
    aktivitas: "Penerimaan selesai",
    icon: Check,
    iconColor: "text-green-600",
    keterangan: "Penerimaan 1.000 kg, status Terposting.",
    pic: "Rina Amalia (Gudang)",
  },
  {
    waktu: "13/06/2024 10:18",
    noBm: "BM-2406-006",
    aktivitas: "Penerimaan selesai",
    icon: Check,
    iconColor: "text-green-600",
    keterangan: "Penerimaan 20 rim, status Terposting.",
    pic: "Andi Pratama (Gudang)",
  },
  {
    waktu: "12/06/2024 15:07",
    noBm: "BM-2406-005",
    aktivitas: "Dalam pemeriksaan",
    icon: Search,
    iconColor: "text-sky-600",
    keterangan: "Pemeriksaan kelengkapan dokumen (COA, MSDS).",
    pic: "Dewi Lestari (QC)",
  },
];

function SourceIcon({ type }) {
  const cls = "h-4 w-4 shrink-0";
  switch (type) {
    case "produksi":
      return <Sprout className={`${cls} text-green-600`} />;
    case "packing":
      return <Package className={`${cls} text-teal-600`} />;
    case "pembelian":
      return <ShoppingCart className={`${cls} text-sky-600`} />;
    case "customer":
      return <Users className={`${cls} text-slate-600`} />;
    case "retur":
      return <RotateCcw className={`${cls} text-slate-600`} />;
    case "transfer":
      return <ArrowLeftRight className={`${cls} text-slate-600`} />;
    default:
      return <Box className={`${cls} text-teal-600`} />;
  }
}

function StatusBadge({ status }) {
  const styles = {
    Menunggu: {
      wrap: "bg-slate-100 text-slate-700 border-slate-200",
      icon: <Clock className="h-3.5 w-3.5 text-slate-500" />,
    },
    "Menunggu QC": {
      wrap: "bg-amber-50 text-amber-700 border-amber-200",
      icon: <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />,
    },
    Parsial: {
      wrap: "bg-sky-50 text-sky-700 border-sky-200",
      icon: <Layers className="h-3.5 w-3.5 text-sky-500" />,
    },
    Terposting: {
      wrap: "bg-green-50 text-green-700 border-green-200",
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />,
    },
    "Dalam Pemeriksaan": {
      wrap: "bg-blue-50 text-blue-700 border-blue-200",
      icon: <Search className="h-3.5 w-3.5 text-blue-500" />,
    },
  };

  const current = styles[status] || styles.Menunggu;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${current.wrap}`}
    >
      {current.icon}
      {status}
    </span>
  );
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <div className="relative min-w-[140px]">
      <span className="absolute -top-2 left-2.5 bg-white px-1 text-[11px] font-medium text-gray-500">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 focus:border-green-700 focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function DaftarBarangMasukPage({onModalTerimaBarang}) {
  const [activeTab, setActiveTab] = useState("Semua");
  const [search, setSearch] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState("Semua Kategori");
  const [sumberFilter, setSumberFilter] = useState("Semua Sumber");
  const [statusFilter, setStatusFilter] = useState("Semua Status");
  const [lokasiFilter, setLokasiFilter] = useState("Semua Lokasi");

  const filteredData = useMemo(() => {
    return INITIAL_DATA.filter((row) => {
      const matchTab = activeTab === "Semua" || row.kategori === activeTab;
      const matchKategori =
        kategoriFilter === "Semua Kategori" || row.kategori === kategoriFilter;
      const matchSumber =
        sumberFilter === "Semua Sumber" || row.sumber === sumberFilter;
      const matchStatus =
        statusFilter === "Semua Status" || row.statusPenerimaan === statusFilter;
      const matchLokasi =
        lokasiFilter === "Semua Lokasi" || row.lokasi === lokasiFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        row.noBm.toLowerCase().includes(q) ||
        row.barang.toLowerCase().includes(q) ||
        row.batch.toLowerCase().includes(q) ||
        row.sumber.toLowerCase().includes(q);

      return (
        matchTab &&
        matchKategori &&
        matchSumber &&
        matchStatus &&
        matchLokasi &&
        matchSearch
      );
    });
  }, [activeTab, kategoriFilter, sumberFilter, statusFilter, lokasiFilter, search]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 text-slate-800">
      {/* Top Category Pills */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {CATEGORY_TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-green-700 text-white shadow-sm"
                  : "border border-gray-300 bg-white text-slate-700 hover:bg-gray-100"
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Main Content */}
        <div className="space-y-5 xl:col-span-9">
          {/* Card 1: Daftar Barang Masuk */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            {/* Header & Action Buttons */}
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Box className="h-5 w-5 text-green-700" />
                <h1 className="text-base font-semibold text-slate-800">
                  Daftar Barang Masuk
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-green-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-green-800"
                  onClick={() => onModalTerimaBarang(true)}
                >
                  <Plus className="h-4 w-4" />
                  Terima Barang
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-gray-50"
                >
                  <Check className="h-4 w-4 text-green-700" />
                  Verifikasi
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-gray-50"
                >
                  <Download className="h-4 w-4 text-green-700" />
                  Export
                </button>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="relative min-w-[240px] flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari No. BM, barang, batch, atau supplier..."
                  className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-700 placeholder:text-gray-400 focus:border-green-700 focus:outline-none"
                />
              </div>

              <FilterSelect
                label="Kategori"
                value={kategoriFilter}
                onChange={setKategoriFilter}
                options={["Semua Kategori", "Benih", "Packing", "Bahan Treatment", "Stok Umum"]}
              />
              <FilterSelect
                label="Sumber"
                value={sumberFilter}
                onChange={setSumberFilter}
                options={[
                  "Semua Sumber",
                  "Hasil Produksi Benih",
                  "Hasil Packing",
                  "Pembelian Packing Internal",
                  "Titipan Packing Customer",
                  "Pembelian Bahan Treatment",
                  "Barang Umum",
                  "Retur Penjualan",
                  "Transfer Antargudang",
                ]}
              />
              <FilterSelect
                label="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  "Semua Status",
                  "Menunggu",
                  "Menunggu QC",
                  "Parsial",
                  "Terposting",
                  "Dalam Pemeriksaan",
                ]}
              />
              <FilterSelect
                label="Lokasi Gudang"
                value={lokasiFilter}
                onChange={setLokasiFilter}
                options={[
                  "Semua Lokasi",
                  "Gudang Benih A",
                  "Gudang Benih B",
                  "Gudang Packing",
                  "Gudang Customer",
                  "Gudang Treatment",
                  "Gudang Umum",
                ]}
              />
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-green-50/70 text-slate-700">
                    <th className="rounded-l-md px-3 py-2.5 font-semibold">No. BM / Ref</th>
                    <th className="px-3 py-2.5 font-semibold">Tanggal</th>
                    <th className="px-3 py-2.5 font-semibold">Sumber</th>
                    <th className="px-3 py-2.5 font-semibold">Kategori</th>
                    <th className="px-3 py-2.5 font-semibold">Barang</th>
                    <th className="px-3 py-2.5 font-semibold">Batch/Lot</th>
                    <th className="px-3 py-2.5 font-semibold">Qty Dikirim</th>
                    <th className="px-3 py-2.5 font-semibold">Qty Diterima</th>
                    <th className="px-3 py-2.5 font-semibold">Status Mutu</th>
                    <th className="px-3 py-2.5 font-semibold">Lokasi</th>
                    <th className="px-3 py-2.5 font-semibold">Status Penerimaan</th>
                    <th className="rounded-r-md px-3 py-2.5 text-center font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredData.map((row) => (
                    <tr key={row.noBm} className="hover:bg-slate-50/80">
                      <td className="px-3 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                        {row.noBm}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                        {row.tanggal}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <SourceIcon type={row.sumberType} />
                          <span className="text-slate-700">{row.sumber}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                        {row.kategori}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-800 whitespace-nowrap">
                        {row.barang}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                        {row.batch}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                        {row.qtyDikirim}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                        {row.qtyDiterima}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {row.statusMutu === "Lulus" ? (
                          <span className="inline-flex items-center gap-1 font-medium text-green-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Lulus
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                        {row.lokasi}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <StatusBadge status={row.statusPenerimaan} />
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredData.length === 0 && (
                    <tr>
                      <td colSpan={12} className="py-8 text-center text-gray-400">
                        Tidak ada data barang masuk yang sesuai filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card 2: Riwayat Penerimaan Terbaru */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-green-700" />
              <h2 className="text-base font-semibold text-slate-800">
                Riwayat Penerimaan Terbaru
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-green-50/70 text-slate-700">
                    <th className="rounded-l-md px-3 py-2.5 font-semibold">Waktu</th>
                    <th className="px-3 py-2.5 font-semibold">No. BM</th>
                    <th className="px-3 py-2.5 font-semibold">Aktivitas</th>
                    <th className="px-3 py-2.5 font-semibold">Keterangan</th>
                    <th className="rounded-r-md px-3 py-2.5 font-semibold">PIC / User</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {RECENT_HISTORY.map((item, idx) => {
                    const IconComp = item.icon;
                    return (
                      <tr key={idx} className="hover:bg-slate-50/80">
                        <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                          {item.waktu}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                          {item.noBm}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                            <IconComp className={`h-4 w-4 ${item.iconColor}`} />
                            {item.aktivitas}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-slate-700">{item.keterangan}</td>
                        <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                          {item.pic}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-5 py-2.5 text-xs font-medium text-white shadow-sm hover:bg-green-800"
            >
              <Plus className="h-4 w-4 rounded-full border border-white/70 p-0.5" />
              Terima Barang
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-xs font-medium text-slate-700 hover:bg-gray-50"
            >
              <Check className="h-4 w-4 text-green-700" />
              Verifikasi Fisik
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-xs font-medium text-slate-700 hover:bg-gray-50"
            >
              <Printer className="h-4 w-4 text-green-700" />
              Cetak Bukti
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-xs font-medium text-slate-700 hover:bg-gray-50"
            >
              <ArrowLeftRight className="h-4 w-4 text-green-700" />
              Transfer ke Karantina
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-xs font-medium text-slate-700 hover:bg-gray-50"
            >
              <Download className="h-4 w-4 text-green-700" />
              Export Laporan
            </button>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-5 xl:col-span-3">
          {/* Sidebar Card 1: Ringkasan Penerimaan */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Box className="h-5 w-5 text-green-700" />
              <h2 className="text-sm font-semibold text-slate-800">
                Ringkasan Penerimaan
              </h2>
            </div>
            <div className="divide-y divide-gray-100 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 text-slate-600">
                  <FileText className="h-4 w-4 text-slate-500" />
                  Total Dokumen
                </span>
                <span className="font-semibold text-slate-800">74</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 text-slate-600">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Selesai (Terposting)
                </span>
                <span className="font-semibold text-slate-800">46</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 text-slate-600">
                  <Layers className="h-4 w-4 text-sky-600" />
                  Parsial
                </span>
                <span className="font-semibold text-slate-800">7</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 text-slate-600">
                  <Clock className="h-4 w-4 text-slate-500" />
                  Menunggu Penerimaan
                </span>
                <span className="font-semibold text-slate-800">12</span>
              </div>
            </div>
          </div>

          {/* Sidebar Card 2: Peringatan Penerimaan */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <h2 className="text-sm font-semibold text-slate-800">
                Peringatan Penerimaan
              </h2>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-red-50 text-red-600">
                  <AlertTriangle className="h-3.5 w-3.5" />
                </span>
                <p className="leading-relaxed text-slate-700">
                  2 dokumen menunggu verifikasi penerimaan.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-600">
                  <AlertTriangle className="h-3.5 w-3.5" />
                </span>
                <p className="leading-relaxed text-slate-700">
                  1 bahan treatment perlu COA (Certificate of Analysis).
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-600">
                  <AlertTriangle className="h-3.5 w-3.5" />
                </span>
                <p className="leading-relaxed text-slate-700">
                  1 dokumen terdapat selisih penerimaan (qty tidak sesuai).
                </p>
              </div>
            </div>
          </div>

          {/* Sidebar Card 3: Sumber Barang Masuk */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Users className="h-5 w-5 text-green-700" />
              <h2 className="text-sm font-semibold text-slate-800">
                Sumber Barang Masuk
              </h2>
            </div>
            <div className="divide-y divide-gray-100 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 text-slate-600">
                  <Sprout className="h-4 w-4 text-green-600" />
                  Produksi
                </span>
                <span className="font-semibold text-slate-800">18</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 text-slate-600">
                  <ShoppingCart className="h-4 w-4 text-green-600" />
                  Pembelian
                </span>
                <span className="font-semibold text-slate-800">23</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 text-slate-600">
                  <Users className="h-4 w-4 text-green-600" />
                  Customer (Titipan)
                </span>
                <span className="font-semibold text-slate-800">8</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 text-slate-600">
                  <RotateCcw className="h-4 w-4 text-green-600" />
                  Retur
                </span>
                <span className="font-semibold text-slate-800">4</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 text-slate-600">
                  <ArrowLeftRight className="h-4 w-4 text-green-600" />
                  Transfer
                </span>
                <span className="font-semibold text-slate-800">11</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}