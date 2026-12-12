"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Calendar,
  Check,
  ChevronLeft,
  ClipboardList,
  Clock,
  Info,
  Layers,
  LayoutGrid,
  Pencil,
  Save,
  Search,
  Users,
} from "lucide-react";

const STEPS = [
  { id: 1, label: "Informasi Opname" },
  { id: 2, label: "Ruang Lingkup" },
  { id: 3, label: "Petugas Opname" },
  { id: 4, label: "Konfirmasi" },
];

const INITIAL_ITEMS = [
  {
    id: 1,
    kode: "BN-ML-001",
    nama: "Benih Melon F1",
    varietas: "Melon F1",
    lot: "MLN-2611-001",
    kategori: "Benih",
    lokasi: "A-01-01",
    stokSistem: 12500,
    satuan: "kg",
    status: "Released",
  },
  {
    id: 2,
    kode: "BN-SM-002",
    nama: "Benih Semangka F1",
    varietas: "Semangka F1",
    lot: "SMK-2610-005",
    kategori: "Benih",
    lokasi: "A-01-02",
    stokSistem: 8000,
    satuan: "kg",
    status: "Karantina",
  },
  {
    id: 3,
    kode: "BN-CB-003",
    nama: "Benih Cabai F1",
    varietas: "Cabai F1",
    lot: "CBI-2610-008",
    kategori: "Benih",
    lokasi: "A-02-01",
    stokSistem: 5250,
    satuan: "kg",
    status: "Released",
  },
  {
    id: 4,
    kode: "BN-MT-004",
    nama: "Benih Mentimun F1",
    varietas: "Mentimun F1",
    lot: "MTM-2611-003",
    kategori: "Benih",
    lokasi: "A-02-02",
    stokSistem: 10750,
    satuan: "kg",
    status: "Released",
  },
  {
    id: 5,
    kode: "BN-TM-005",
    nama: "Benih Tomat F1",
    varietas: "Tomat F1",
    lot: "TMT-2609-007",
    kategori: "Benih",
    lokasi: "A-03-01",
    stokSistem: 7500,
    satuan: "kg",
    status: "Hold",
  },
  {
    id: 6,
    kode: "BN-JG-006",
    nama: "Benih Jagung Manis",
    varietas: "Jagung Manis",
    lot: "JGM-2610-002",
    kategori: "Benih",
    lokasi: "A-03-02",
    stokSistem: 15000,
    satuan: "kg",
    status: "Released",
  },
];

function ItemStatusBadge({ status }) {
  const map = {
    Released: "bg-green-100 text-green-700",
    Karantina: "bg-amber-100 text-amber-700",
    Hold: "bg-red-100 text-red-700",
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium ${
        map[status] || "bg-gray-100 text-gray-700"
      }`}
    >
      {status}
    </span>
  );
}

export default function TambahStockOpnamePage({ onBack = () => {} }) {
  const [step, setStep] = useState(1);

  // Step 1: Informasi Opname
  const [noOpname] = useState("SO-2611-007");
  const [jenisOpname, setJenisOpname] = useState("Berkala (Bulanan)");
  const [tanggalPelaksanaan, setTanggalPelaksanaan] = useState("27/11/2026");
  const [gudang, setGudang] = useState("Gudang Benih A");
  const [kategoriBarang, setKategoriBarang] = useState("Semua Kategori");
  const [ruangLokasi, setRuangLokasi] = useState("");
  const [metodeHitung, setMetodeHitung] = useState(
    "Blind Count (Tanpa melihat stok sistem)"
  );
  const [adjustments, setAdjustments] = useState({});
  const [cutOff, setCutOff] = useState("26/11/2026 23:59");
  const [keterangan, setKeterangan] = useState(
    "Pelaksanaan stock opname rutin bulanan untuk verifikasi kesesuaian stok fisik dan sistem."
  );

  // Step 2: Ruang Lingkup
  const [scopeKategori, setScopeKategori] = useState("Benih");
  const [ruangArea, setRuangArea] = useState("Ruang Penyimpanan Benih");
  const [rakLokasi, setRakLokasi] = useState("Semua Rak");
  const [metodePilihItem, setMetodePilihItem] = useState("Berdasarkan stok aktif");
  const [rentangData, setRentangData] = useState("Semua lot aktif");
  const [itemSearch, setItemSearch] = useState("");
  const [itemStatusFilter, setItemStatusFilter] = useState("Semua Status");
  const [itemKatFilter, setItemKatFilter] = useState("Semua Kategori");
  const [selectedIds, setSelectedIds] = useState(INITIAL_ITEMS.map((i) => i.id));

  // Step 3: Petugas Opname
  const [penanggungJawab, setPenanggungJawab] = useState("Kepala Gudang");
  const [supervisor, setSupervisor] = useState("Supervisor Gudang");
  const [ketuaTim, setKetuaTim] = useState("Rina Wulandari");
  const [perwakilanQc, setPerwakilanQc] = useState("QC Benih");
  const [hitung1, setHitung1] = useState("Andi Saputra");
  const [hitung2, setHitung2] = useState("Budi Pratama");
  const [observer, setObserver] = useState("");
  const [jamMulai, setJamMulai] = useState("08:00");
  const [jamSelesai, setJamSelesai] = useState("16:00");

  const filteredItems = useMemo(() => {
    return INITIAL_ITEMS.filter((item) => {
      const q = itemSearch.trim().toLowerCase();
      const matchQ =
        !q ||
        item.varietas.toLowerCase().includes(q) ||
        item.lot.toLowerCase().includes(q) ||
        item.lokasi.toLowerCase().includes(q);
      const matchStatus =
        itemStatusFilter === "Semua Status" || item.status === itemStatusFilter;
      const matchKat =
        itemKatFilter === "Semua Kategori" || item.kategori === itemKatFilter;
      return matchQ && matchStatus && matchKat;
    });
  }, [itemSearch, itemStatusFilter, itemKatFilter]);

  const allSelected =
    filteredItems.length > 0 &&
    filteredItems.every((item) => selectedIds.includes(item.id));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredItems.map((i) => i.id));
    }
  };

  const toggleItem = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = () => {
    alert(`Stock Opname ${noOpname} berhasil dibuat!`);
    onBack();
  };

  const handleAdjustmentChange = (id, value) => {
    setAdjustments((prev) => ({ ...prev, [id]: value }));
  };

  const parseAngka = (val) => {
    if (!val) return 0;
    // Mengubah format angka Indonesia (koma sebagai desimal) ke float JS
    const normalized = String(val).replace(/\./g, "").replace(",", ".");
    const num = parseFloat(normalized);
    return Number.isNaN(num) ? 0 : num;
  };

  const formatAngka = (num) => {
    return num.toLocaleString("id-ID", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 text-slate-800">
      <div className="mx-auto  overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {/* Top Bar */}
        <div className="flex items-center gap-3 border-b border-gray-200 px-6 py-4">
          <button
            type="button"
            onClick={onBack}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-lg font-bold text-slate-900">
            Tambah Stock Opname
          </h1>
        </div>

        {/* Stepper */}
        <div className="border-b border-gray-100 px-6 py-5">
          <div className="mx-auto flex max-w-4xl items-center justify-between">
            {STEPS.map((s, idx) => {
              const isCompleted = step > s.id;
              const isActive = step === s.id;
              return (
                <React.Fragment key={s.id}>
                  <div className="flex flex-col items-center gap-2">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                        isActive || isCompleted
                          ? "bg-green-800 text-white"
                          : "border border-gray-300 bg-white text-slate-500"
                      }`}
                    >
                      {isCompleted ? <Check className="h-4 w-4" /> : s.id}
                    </div>
                    <span
                      className={`text-xs whitespace-nowrap ${
                        isActive
                          ? "font-bold text-green-800"
                          : isCompleted
                          ? "font-medium text-green-800"
                          : "text-slate-500"
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>

                  {idx < STEPS.length - 1 && (
                    <div
                      className={`-mt-6 h-[2px] flex-1 mx-3 ${
                        step > s.id ? "bg-green-800" : "bg-gray-200"
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Main Content */}
        <div className="p-6">
          {/* ================= STEP 1: INFORMASI OPNAME ================= */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Informasi Opname
                </h2>
                <p className="text-xs text-slate-500">
                  Lengkapi informasi dasar pelaksanaan stock opname.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Nomor Stock Opname <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={`${noOpname} (Otomatis)`}
                    className="w-full rounded-lg border border-gray-200 bg-slate-100 px-3.5 py-2 text-xs font-medium text-slate-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Jenis Stock Opname <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={jenisOpname}
                    onChange={(e) => setJenisOpname(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-green-700 focus:outline-none"
                  >
                    <option>Berkala (Bulanan)</option>
                    <option>Cycle Count</option>
                    <option>Khusus</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Tanggal Pelaksanaan <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={tanggalPelaksanaan}
                      onChange={(e) => setTanggalPelaksanaan(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-green-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Gudang <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={gudang}
                    onChange={(e) => setGudang(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-green-700 focus:outline-none"
                  >
                    <option>Gudang Benih A</option>
                    <option>Gudang Benih B</option>
                    <option>Gudang Packing</option>
                    <option>Gudang Treatment</option>
                    <option>Gudang Umum</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Kategori Barang <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={kategoriBarang}
                    onChange={(e) => setKategoriBarang(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-green-700 focus:outline-none"
                  >
                    <option>Semua Kategori</option>
                    <option>Benih</option>
                    <option>Packing</option>
                    <option>Bahan Treatment</option>
                    <option>Stok Umum</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Ruang / Lokasi
                  </label>
                  <select
                    value={ruangLokasi}
                    onChange={(e) => setRuangLokasi(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs text-slate-600 focus:border-green-700 focus:outline-none"
                  >
                    <option value="">Pilih ruang / lokasi (opsional)</option>
                    <option value="Ruang Penyimpanan Benih">
                      Ruang Penyimpanan Benih
                    </option>
                    <option value="Area Karantina">Area Karantina</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Metode Penghitungan <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={metodeHitung}
                    onChange={(e) => setMetodeHitung(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-green-700 focus:outline-none"
                  >
                    <option>Blind Count (Tanpa melihat stok sistem)</option>
                    <option>Open Count (Dengan melihat stok sistem)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Periode Data Stok (Cut Off) <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="relative flex-1">
                      <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={cutOff}
                        onChange={(e) => setCutOff(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-green-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-start gap-1.5 text-[11px] text-sky-700 max-w-[180px] leading-tight">
                      <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>Stok sistem akan diambil pada tanggal dan waktu ini.</span>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Tujuan / Keterangan <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  maxLength={500}
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 p-3 text-xs text-slate-800 focus:border-green-700 focus:outline-none"
                />
                <div className="mt-1 text-right text-[11px] text-slate-400">
                  {keterangan.length} / 500
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 2: RUANG LINGKUP ================= */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Ruang Lingkup
                </h2>
                <p className="text-xs text-slate-500">
                  Tentukan area dan item persediaan yang akan diperiksa pada stock opname ini.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Gudang <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={gudang}
                    onChange={(e) => setGudang(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option>Gudang Benih A</option>
                    <option>Gudang Benih B</option>
                    <option>Gudang Packing</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Kategori Barang <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={scopeKategori}
                    onChange={(e) => setScopeKategori(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option>Benih</option>
                    <option>Packing</option>
                    <option>Semua Kategori</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Ruang / Area <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={ruangArea}
                    onChange={(e) => setRuangArea(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option>Ruang Penyimpanan Benih</option>
                    <option>Area Karantina</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Rak / Lokasi <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={rakLokasi}
                    onChange={(e) => setRakLokasi(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option>Semua Rak</option>
                    <option>Rak A-01</option>
                    <option>Rak A-02</option>
                    <option>Rak A-03</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Metode Pemilihan Item <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={metodePilihItem}
                    onChange={(e) => setMetodePilihItem(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option>Berdasarkan stok aktif</option>
                    <option>Pilih item manual</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Rentang Data <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={rentangData}
                    onChange={(e) => setRentangData(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option>Semua lot aktif</option>
                    <option>Lot hampir kadaluarsa</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-800">
                <Info className="h-4 w-4 shrink-0 text-sky-600" />
                <span>Data diambil dari snapshot stok sesuai cut-off: {cutOff}.</span>
              </div>

              {/* Table Header & Filters */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <h3 className="text-sm font-bold text-slate-800">
                  Daftar Item yang Akan Diperiksa
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={itemSearch}
                      onChange={(e) => setItemSearch(e.target.value)}
                      placeholder="Cari varietas, lot, atau lokasi..."
                      className="rounded-lg border border-gray-300 py-1.5 pl-8 pr-3 text-xs focus:border-green-700 focus:outline-none"
                    />
                  </div>
                  <select
                    value={itemStatusFilter}
                    onChange={(e) => setItemStatusFilter(e.target.value)}
                    className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                  >
                    <option>Semua Status</option>
                    <option>Released</option>
                    <option>Karantina</option>
                    <option>Hold</option>
                  </select>
                  <select
                    value={itemKatFilter}
                    onChange={(e) => setItemKatFilter(e.target.value)}
                    className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                  >
                    <option>Semua Kategori</option>
                    <option>Benih</option>
                  </select>
                </div>
              </div>

              {/* Item Table */}
              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 bg-slate-50 text-slate-700">
                      <th className="px-3 py-2.5 font-semibold">
                        <label className="flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={toggleAll}
                            className="h-4 w-4 rounded accent-green-800"
                          />
                          <span>Pilih</span>
                        </label>
                      </th>
                      <th className="px-3 py-2.5 font-semibold">Varietas / Item</th>
                      <th className="px-3 py-2.5 font-semibold">No. Lot / Batch</th>
                      <th className="px-3 py-2.5 font-semibold">Kategori</th>
                      <th className="px-3 py-2.5 font-semibold">Lokasi</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Stok Sistem</th>
                      <th className="px-3 py-2.5 text-center font-semibold">Adjustment</th>
                      <th className="px-3 py-2.5 font-semibold">Satuan</th>
                      <th className="px-3 py-2.5 text-center font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredItems.map((item) => {
                      const checked = selectedIds.includes(item.id);
                      return (
                        <tr key={item.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleItem(item.id)}
                              className="h-4 w-4 rounded accent-green-800"
                            />
                          </td>
                          <td className="px-3 py-2.5 font-medium text-slate-800">
                            {item.varietas}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">{item.lot}</td>
                          <td className="px-3 py-2.5 text-slate-600">{item.kategori}</td>
                          <td className="px-3 py-2.5 text-slate-600">{item.lokasi}</td>
                          <td className="px-3 py-2.5 text-right font-semibold text-slate-800">
                            {formatAngka(item.stokSistem)}
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              value={adjustments[item.id] ?? ""}
                              onChange={(e) => handleAdjustmentChange(item.id, e.target.value)}
                              placeholder="0"
                              className="w-24 rounded-md border border-gray-300 px-2.5 py-1 text-right text-xs font-medium text-slate-800 focus:border-green-700 focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">{item.satuan}</td>
                          <td className="px-3 py-2.5 text-center">
                            <ItemStatusBadge status={item.status} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Summary Strip */}
              <div className="grid grid-cols-1 gap-3 rounded-xl bg-green-50/80 px-5 py-3 text-xs sm:grid-cols-3">
                <div className="flex items-center gap-2.5">
                  <Box className="h-5 w-5 text-green-700" />
                  <span className="text-slate-600">Total item terpilih:</span>
                  <span className="text-sm font-bold text-green-800">
                    {selectedIds.length === INITIAL_ITEMS.length ? 42 : selectedIds.length}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Layers className="h-5 w-5 text-green-700" />
                  <span className="text-slate-600">Total lot:</span>
                  <span className="text-sm font-bold text-green-800">58</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <LayoutGrid className="h-5 w-5 text-green-700" />
                  <span className="text-slate-600">Estimasi area diperiksa:</span>
                  <span className="text-sm font-bold text-green-800">6 rak</span>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 3: PETUGAS OPNAME ================= */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Petugas Opname
                </h2>
                <p className="text-xs text-slate-500">
                  Tentukan personel yang bertanggung jawab pada pelaksanaan stock opname ini.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Penanggung Jawab <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={penanggungJawab}
                    onChange={(e) => setPenanggungJawab(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option>Kepala Gudang</option>
                    <option>Manajer Operasional</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Supervisor Verifikasi <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={supervisor}
                    onChange={(e) => setSupervisor(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option>Supervisor Gudang</option>
                    <option>Supervisor QC</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Ketua Tim Opname <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={ketuaTim}
                    onChange={(e) => setKetuaTim(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option>Rina Wulandari</option>
                    <option>Siti Rahayu</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Perwakilan QC
                  </label>
                  <select
                    value={perwakilanQc}
                    onChange={(e) => setPerwakilanQc(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option>QC Benih</option>
                    <option>Ahmad Fauzi (QC)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Petugas Hitung 1 <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={hitung1}
                    onChange={(e) => setHitung1(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option>Andi Saputra</option>
                    <option>Dedi Kurniawan</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Petugas Hitung 2 <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={hitung2}
                    onChange={(e) => setHitung2(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option>Budi Pratama</option>
                    <option>Agus Setiawan</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Observer / Auditor Internal
                  </label>
                  <select
                    value={observer}
                    onChange={(e) => setObserver(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-600"
                  >
                    <option value="">Pilih observer / auditor (opsional)</option>
                    <option value="Internal Audit 1">Internal Audit 1</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tanggal Pelaksanaan <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={tanggalPelaksanaan}
                      onChange={(e) => setTanggalPelaksanaan(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-9 text-xs text-slate-800"
                    />
                    <Calendar className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Jam Mulai <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={jamMulai}
                      onChange={(e) => setJamMulai(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-9 text-xs text-slate-800"
                    />
                    <Clock className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Jam Selesai Estimasi
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={jamSelesai}
                      onChange={(e) => setJamSelesai(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-9 text-xs text-slate-800"
                    />
                    <Clock className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-800">
                <Info className="h-4 w-4 shrink-0 text-sky-600" />
                <span>
                  Pemisahan tugas disarankan: petugas hitung tidak boleh menjadi approver hasil opname.
                </span>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-bold text-slate-800">
                  Ringkasan Tim Opname
                </h3>
                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 bg-slate-50 text-slate-700">
                        <th className="px-3.5 py-2.5 font-semibold">Peran</th>
                        <th className="px-3.5 py-2.5 font-semibold">Nama</th>
                        <th className="px-3.5 py-2.5 font-semibold">Departemen</th>
                        <th className="px-3.5 py-2.5 font-semibold">Tugas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-slate-700">
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium">Kepala Gudang</td>
                        <td className="px-3.5 py-2.5">{penanggungJawab}</td>
                        <td className="px-3.5 py-2.5">Gudang</td>
                        <td className="px-3.5 py-2.5">
                          Penanggung jawab pelaksanaan stock opname.
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium">Supervisor Gudang</td>
                        <td className="px-3.5 py-2.5">{supervisor}</td>
                        <td className="px-3.5 py-2.5">Gudang</td>
                        <td className="px-3.5 py-2.5">
                          Supervisi, memastikan pelaksanaan sesuai prosedur.
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium">Ketua Tim Opname</td>
                        <td className="px-3.5 py-2.5">{ketuaTim}</td>
                        <td className="px-3.5 py-2.5">Gudang</td>
                        <td className="px-3.5 py-2.5">
                          Koordinasi tim dan kelancaran proses hitung.
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium">Petugas Hitung</td>
                        <td className="px-3.5 py-2.5">
                          {hitung1}, {hitung2}
                        </td>
                        <td className="px-3.5 py-2.5">Gudang</td>
                        <td className="px-3.5 py-2.5">
                          Melakukan perhitungan fisik dan pencatatan hasil.
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium">QC Benih</td>
                        <td className="px-3.5 py-2.5">{perwakilanQc}</td>
                        <td className="px-3.5 py-2.5">Quality Control</td>
                        <td className="px-3.5 py-2.5">
                          Verifikasi kesesuaian hasil hitung dan kualitas stok.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl bg-green-50/80 px-5 py-3 text-xs sm:grid-cols-3">
                <div className="flex items-center gap-2.5">
                  <Users className="h-5 w-5 text-green-700" />
                  <span className="text-slate-600">Total petugas:</span>
                  <span className="text-sm font-bold text-green-800">6</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Layers className="h-5 w-5 text-green-700" />
                  <span className="text-slate-600">Area diperiksa:</span>
                  <span className="text-sm font-bold text-green-800">6 rak</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Clock className="h-5 w-5 text-green-700" />
                  <span className="text-slate-600">Estimasi durasi:</span>
                  <span className="text-sm font-bold text-green-800">8 jam</span>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 4: KONFIRMASI ================= */}
          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Konfirmasi
                </h2>
                <p className="text-xs text-slate-500">
                  Periksa kembali seluruh informasi sebelum membuat Stock Opname.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Left: Informasi Opname */}
                <div className="rounded-xl border border-gray-200 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                      <ClipboardList className="h-4 w-4 text-green-700" />
                      Informasi Opname
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 hover:underline"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Ubah
                    </button>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="grid grid-cols-12">
                      <span className="col-span-5 text-slate-500">No. Stock Opname</span>
                      <span className="col-span-7 font-semibold text-slate-800">
                        : &nbsp; {noOpname}
                      </span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-5 text-slate-500">Jenis Opname</span>
                      <span className="col-span-7 font-semibold text-slate-800">
                        : &nbsp; {jenisOpname}
                      </span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-5 text-slate-500">Tanggal Pelaksanaan</span>
                      <span className="col-span-7 font-semibold text-slate-800">
                        : &nbsp; {tanggalPelaksanaan}
                      </span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-5 text-slate-500">Waktu Cut-off</span>
                      <span className="col-span-7 font-semibold text-slate-800">
                        : &nbsp; {cutOff}
                      </span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-5 text-slate-500">Metode Penghitungan</span>
                      <span className="col-span-7 font-semibold text-slate-800">
                        : &nbsp; {metodeHitung.split(" (")[0]}
                      </span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-5 text-slate-500">Pengendalian Transaksi</span>
                      <span className="col-span-7 font-semibold text-slate-800">
                        : &nbsp; Dibatasi (Hanya Approval)
                      </span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-5 text-slate-500">Tujuan / Keterangan</span>
                      <span className="col-span-7 font-medium text-slate-700 leading-relaxed">
                        : &nbsp; {keterangan}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Ruang Lingkup & Petugas Opname */}
                <div className="space-y-4">
                  <div className="rounded-xl border border-gray-200 p-4">
                    <div className="mb-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                        <Layers className="h-4 w-4 text-green-700" />
                        Ruang Lingkup
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 hover:underline"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Ubah
                      </button>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      <div className="grid grid-cols-12">
                        <span className="col-span-5 text-slate-500">Gudang</span>
                        <span className="col-span-7 font-semibold text-slate-800">
                          : &nbsp; {gudang}
                        </span>
                      </div>
                      <div className="grid grid-cols-12">
                        <span className="col-span-5 text-slate-500">Kategori Barang</span>
                        <span className="col-span-7 font-semibold text-slate-800">
                          : &nbsp; {scopeKategori}
                        </span>
                      </div>
                      <div className="grid grid-cols-12">
                        <span className="col-span-5 text-slate-500">Ruang / Lokasi</span>
                        <span className="col-span-7 font-semibold text-slate-800">
                          : &nbsp; {rakLokasi}
                        </span>
                      </div>
                      <div className="grid grid-cols-12">
                        <span className="col-span-5 text-slate-500">Metode Pemilihan</span>
                        <span className="col-span-7 font-semibold text-slate-800">
                          : &nbsp; {metodePilihItem}
                        </span>
                      </div>
                      <div className="grid grid-cols-12">
                        <span className="col-span-5 text-slate-500">Total Barang</span>
                        <span className="col-span-7 font-semibold text-slate-800">
                          : &nbsp; 42 item
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 p-4">
                    <div className="mb-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                        <Users className="h-4 w-4 text-green-700" />
                        Petugas Opname
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 hover:underline"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Ubah
                      </button>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      <div className="grid grid-cols-12">
                        <span className="col-span-5 text-slate-500">Penanggung Jawab</span>
                        <span className="col-span-7 font-semibold text-slate-800">
                          : &nbsp; {penanggungJawab}
                        </span>
                      </div>
                      <div className="grid grid-cols-12">
                        <span className="col-span-5 text-slate-500">Koordinator</span>
                        <span className="col-span-7 font-semibold text-slate-800">
                          : &nbsp; {ketuaTim} ({supervisor})
                        </span>
                      </div>
                      <div className="grid grid-cols-12">
                        <span className="col-span-5 text-slate-500">Tim Penghitung</span>
                        <span className="col-span-7 font-semibold text-slate-800">
                          : &nbsp; 3 orang
                        </span>
                      </div>
                      <div className="grid grid-cols-12">
                        <span className="col-span-5 text-slate-500">Verifikator</span>
                        <span className="col-span-7 font-semibold text-slate-800">
                          : &nbsp; {perwakilanQc}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Ringkasan Barang yang Diopname */}
              <div className="rounded-xl border border-gray-200 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                    <Box className="h-4 w-4 text-green-700" />
                    Ringkasan Barang yang Diopname
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    Total: 42 item
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 bg-slate-50 text-slate-700">
                        <th className="px-3 py-2 font-semibold">No.</th>
                        <th className="px-3 py-2 font-semibold">Kode Barang</th>
                        <th className="px-3 py-2 font-semibold">Nama Barang</th>
                        <th className="px-3 py-2 font-semibold">Varietas</th>
                        <th className="px-3 py-2 font-semibold">No. Lot</th>
                        <th className="px-3 py-2 font-semibold">Satuan</th>
                        <th className="px-3 py-2 text-right font-semibold">Stok Sistem</th>
                        <th className="px-3 py-2 text-right font-semibold">Adjustment</th>
                        <th className="px-3 py-2 text-right font-semibold">Setelah Opname</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-slate-700">
                      {INITIAL_ITEMS.slice(0, 5).map((item, idx) => {

                          const adjVal = parseAngka(adjustments[item.id]);
                          const setelahOpname = item.stokSistem + adjVal;

                          return (
                            <tr key={item.id}>
                              <td className="px-3 py-2">{idx + 1}</td>
                              <td className="px-3 py-2 font-medium">{item.kode}</td>
                              <td className="px-3 py-2">{item.nama}</td>
                              <td className="px-3 py-2">{item.varietas}</td>
                              <td className="px-3 py-2">{item.lot}</td>
                              <td className="px-3 py-2">{item.satuan}</td>
                              <td className="px-3 py-2 text-right font-semibold">
                                {formatAngka(item.stokSistem)}
                              </td>
                              <td
                                className={`px-3 py-2 text-right font-semibold ${
                                  adjVal < 0
                                    ? "text-red-600"
                                    : adjVal > 0
                                    ? "text-green-700"
                                    : "text-slate-500"
                                }`}
                              >
                                {adjVal > 0 ? `+${adjustments[item.id]}` : adjustments[item.id] || "0"}
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-slate-900">
                                {formatAngka(setelahOpname)}
                              </td>
                            </tr>
                          )
                        }
                      )}
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-green-700 hover:underline"
                >
                  Lihat Semua (42 item)
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-white px-6 py-4">
          <div>
            {step === 1 || step === 4 ? (
              <button
                type="button"
                onClick={onBack}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-gray-50"
              >
                Batal
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-gray-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Kembali
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {step < 4 ? (
              <>
                <button
                  type="button"
                  onClick={() => alert("Draft Stock Opname tersimpan!")}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium ${
                    step === 1
                      ? "border-gray-200 bg-slate-100 text-slate-500 hover:bg-slate-200"
                      : "border-gray-300 bg-white text-slate-700 hover:bg-gray-50"
                  }`}
                >
                  <Save className="h-4 w-4" />
                  Simpan Draft
                </button>
                <button
                  type="button"
                  onClick={() => setStep(step + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-green-800 px-5 py-2 text-xs font-semibold text-white hover:bg-green-900"
                >
                  Selanjutnya
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-gray-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-green-800 px-5 py-2 text-xs font-semibold text-white hover:bg-green-900"
                >
                  <Check className="h-4 w-4" />
                  Buat Stock Opname
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}