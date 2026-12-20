"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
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
  History,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  ScanLine,
  Search,
  SlidersHorizontal,
  Trash2,
  UserCheck,
} from 'lucide-react';
import stokOpnameService from '@/app/services/stokOpnameService';
import {
  OpnameGudangOption,
  OpnameRakOption,
  StokOpname,
  StokOpnameRiwayat,
  StokOpnameStats,
} from '@/app/types/stokOpname';
import ModalDetailOpname from './component/ModalDetailOpname';

const WORKFLOW_STEPS = [
  {
    title: 'Buat Opname',
    desc: 'Tentukan jenis, gudang dan rak spesifik',
    icon: ClipboardList,
  },
  {
    title: 'Hitung Fisik',
    desc: 'Lakukan penghitungan fisik di rak',
    icon: ScanLine,
  },
  {
    title: 'Verifikasi',
    desc: 'Periksa hasil dan selisih stok',
    icon: ClipboardCheck,
  },
  {
    title: 'Approval',
    desc: 'Persetujuan pengawas opname',
    icon: UserCheck,
  },
  {
    title: 'Penyesuaian Stok',
    desc: 'Update saldo stok lot otomatis',
    icon: SlidersHorizontal,
  },
  {
    title: 'Selesai',
    desc: 'Hasil tersimpan & terdokumentasi',
    icon: CheckCircle2,
  },
];

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Draft: 'border-slate-200 bg-slate-100 text-slate-700',
    'Dalam Proses': 'border-indigo-200 bg-indigo-50 text-indigo-700',
    Verifikasi: 'border-sky-200 bg-sky-50 text-sky-700',
    'Menunggu Approval': 'border-amber-200 bg-amber-50 text-amber-800',
    Selesai: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    Ditolak: 'border-rose-200 bg-rose-50 text-rose-700',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
        styles[status] || 'border-gray-200 bg-gray-50 text-gray-700'
      }`}
    >
      {status}
    </span>
  );
}

const formatTanggal = (iso?: string | null) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const formatDateTime = (iso?: string | null) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function StockOpnamePage() {
  const router = useRouter();

  const [activeMainTab, setActiveMainTab] = useState<'daftar' | 'riwayat'>('daftar');
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [stats, setStats] = useState<StokOpnameStats>({
    totalOpname: 0,
    draft: 0,
    dalamProses: 0,
    verifikasi: 0,
    menungguApproval: 0,
    selesai: 0,
    ditolak: 0,
  });

  const [opnames, setOpnames] = useState<StokOpname[]>([]);
  const [gudangs, setGudangs] = useState<OpnameGudangOption[]>([]);
  const [raks, setRaks] = useState<OpnameRakOption[]>([]);

  // Filters
  const [search, setSearch] = useState('');
  const [filterGudangId, setFilterGudangId] = useState('Semua');
  const [filterRakId, setFilterRakId] = useState('Semua');
  const [filterStatus, setFilterStatus] = useState('Semua Status');
  const [filterPeriode, setFilterPeriode] = useState('Semua Periode');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;

  // Riwayat tab state
  const [riwayatList, setRiwayatList] = useState<StokOpnameRiwayat[]>([]);
  const [riwayatSearch, setRiwayatSearch] = useState('');
  const [riwayatPage, setRiwayatPage] = useState(1);
  const [riwayatTotalPages, setRiwayatTotalPages] = useState(1);
  const [riwayatTotal, setRiwayatTotal] = useState(0);
  const [riwayatLoading, setRiwayatLoading] = useState(false);

  // Detail / Hitung / Approval Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'detail' | 'hitung' | 'riwayat'>('detail');
  const [selectedOpname, setSelectedOpname] = useState<StokOpname | null>(null);

  const filteredRakOptions = useMemo(() => {
    if (filterGudangId === 'Semua') return raks;
    return raks.filter((r) => r.gudangId === filterGudangId);
  }, [raks, filterGudangId]);

  const loadMetadata = useCallback(async () => {
    try {
      const [optRes, statsRes] = await Promise.all([
        stokOpnameService.getOptions(),
        stokOpnameService.getStats(),
      ]);
      if (optRes?.data) {
        setGudangs(optRes.data.gudangs || []);
        setRaks(optRes.data.raks || []);
      }
      if (statsRes?.data) {
        setStats(statsRes.data);
      }
    } catch (err) {
      console.error('Failed to load opname metadata:', err);
    }
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await stokOpnameService.getList({
        search: search || undefined,
        gudangId: filterGudangId !== 'Semua' ? filterGudangId : undefined,
        rakId: filterRakId !== 'Semua' ? filterRakId : undefined,
        status: filterStatus !== 'Semua Status' ? filterStatus : undefined,
        periode: filterPeriode !== 'Semua Periode' ? filterPeriode : undefined,
        page: currentPage,
        pageSize,
      });
      setOpnames(res.data || []);
      setTotalItems(res.pagination?.totalItems || 0);
      setTotalPages(res.pagination?.totalPages || 1);
    } catch (err: any) {
      console.error('Failed to load stock opname list:', err);
      toast.error(err?.response?.data?.message || 'Gagal memuat daftar stock opname');
    } finally {
      setLoading(false);
    }
  }, [search, filterGudangId, filterRakId, filterStatus, filterPeriode, currentPage]);

  const loadRiwayat = useCallback(async () => {
    setRiwayatLoading(true);
    try {
      const res = await stokOpnameService.getRiwayatAll({
        page: riwayatPage,
        pageSize: 15,
        search: riwayatSearch || undefined,
      });
      setRiwayatList(res.data || []);
      setRiwayatTotal(res.pagination?.totalItems || 0);
      setRiwayatTotalPages(res.pagination?.totalPages || 1);
    } catch (err) {
      console.error('Failed to load riwayat:', err);
    } finally {
      setRiwayatLoading(false);
    }
  }, [riwayatPage, riwayatSearch]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (activeMainTab === 'riwayat') {
      loadRiwayat();
    }
  }, [activeMainTab, loadRiwayat]);

  const handleOpenDetail = async (id: string, tab: 'detail' | 'hitung' | 'riwayat' = 'detail') => {
    try {
      const res = await stokOpnameService.getById(id);
      if (res?.data) {
        setSelectedOpname(res.data);
        setModalTab(tab);
        setModalOpen(true);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal mengambil detail stock opname');
    }
  };

  const handleSaveCounts = async (
    id: string,
    payload: {
      items: { id: string; stokFisik: number | null; catatanItem?: string | null; sudahDihitung?: boolean }[];
      nextStatus?: string;
      catatan?: string | null;
    }
  ) => {
    setIsSubmitting(true);
    try {
      const res = await stokOpnameService.updateCounts(id, payload);
      toast.success(res.message || 'Hasil hitung fisik berhasil disimpan');
      setSelectedOpname(res.data);
      if (payload.nextStatus === 'Menunggu Approval' || payload.nextStatus === 'Verifikasi') {
        setModalTab('detail');
      }
      await Promise.all([loadList(), loadMetadata()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal menyimpan perhitungan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleProcessAction = async (
    id: string,
    payload: {
      action: 'VERIFIKASI' | 'AJUKAN_APPROVAL' | 'APPROVE' | 'REJECT' | 'RECOUNT';
      catatan?: string | null;
      pelakuNama?: string | null;
    }
  ) => {
    setIsSubmitting(true);
    try {
      const res = await stokOpnameService.processAction(id, payload);
      toast.success(res.message || 'Status stock opname berhasil diperbarui');
      setSelectedOpname(res.data);
      await Promise.all([loadList(), loadMetadata()]);
      if (activeMainTab === 'riwayat') {
        await loadRiwayat();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal memproses tindakan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (op: StokOpname) => {
    if (!window.confirm(`Hapus Stock Opname ${op.noOpname} (${op.kodeRak || op.namaGudang})?`)) return;
    try {
      await stokOpnameService.delete(op.id);
      toast.success(`Stock Opname ${op.noOpname} berhasil dihapus`);
      await Promise.all([loadList(), loadMetadata()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal menghapus stock opname');
    }
  };

  const handleExportCsv = async (opnameOrId: StokOpname) => {
    try {
      const detail = opnameOrId.items
        ? opnameOrId
        : (await stokOpnameService.getById(opnameOrId.id)).data;

      const headers = [
        'No Opname',
        'Tanggal',
        'Gudang',
        'Kode Rak',
        'Nama Rak',
        'Pengawas',
        'Peran Pengawas',
        'Kode Barang',
        'Nama Barang',
        'No Lot',
        'Stok Sistem',
        'Stok Fisik',
        'Selisih',
        'Satuan',
        'Status Item',
      ];
      const rows = (detail.items || []).map((it) => [
        detail.noOpname,
        formatTanggal(detail.tanggal),
        detail.namaGudang,
        it.kodeRak || detail.kodeRak || '',
        it.namaRak || detail.namaRak || '',
        detail.pengawasNama || '',
        detail.pengawasPeranNama || '',
        it.kodeBarang,
        it.namaBarang,
        it.noLot,
        it.stokSistem,
        it.stokFisik ?? '',
        it.selisih,
        it.satuan,
        it.disesuaikan ? 'Disesuaikan' : it.sudahDihitung ? 'Terhitung' : 'Menunggu',
      ]);

      const csv = [headers, ...rows]
        .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\n');

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${detail.noOpname}_${detail.kodeRak || 'opname'}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Gagal mengunduh laporan CSV');
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setFilterGudangId('Semua');
    setFilterRakId('Semua');
    setFilterStatus('Semua Status');
    setFilterPeriode('Semua Periode');
    setCurrentPage(1);
  };

  const getSelisihDisplay = (val: number) => {
    if (val === 0) return { text: '0', cls: 'font-medium text-slate-600' };
    const formatted = Math.abs(val).toLocaleString('id-ID', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    });
    if (val < 0) return { text: `-${formatted}`, cls: 'font-semibold text-rose-600' };
    return { text: `+${formatted}`, cls: 'font-semibold text-emerald-700' };
  };

  const summaryCards = [
    {
      title: 'Total Opname',
      value: String(stats.totalOpname),
      subtitle: 'Transaksi per rak',
      icon: ClipboardList,
      cardCls: 'bg-emerald-50/70 border-emerald-100',
      iconWrapCls: 'bg-emerald-100 text-emerald-700',
    },
    {
      title: 'Dalam Proses',
      value: String(stats.dalamProses),
      subtitle: 'Draft & Hitung Fisik',
      icon: Clock,
      cardCls: 'bg-slate-50 border-slate-200/80',
      iconWrapCls: 'bg-slate-200/70 text-slate-700',
    },
    {
      title: 'Verifikasi & Approval',
      value: String(stats.menungguApproval),
      subtitle: 'Menunggu persetujuan',
      icon: FileCheck2,
      cardCls: 'bg-amber-50/70 border-amber-100',
      iconWrapCls: 'bg-amber-100 text-amber-700',
    },
    {
      title: 'Selesai',
      value: String(stats.selesai),
      subtitle: 'Stok sudah disesuaikan',
      icon: CheckCircle2,
      cardCls: 'bg-indigo-50/60 border-indigo-100',
      iconWrapCls: 'bg-indigo-100 text-indigo-600',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 text-slate-800">
      <ToastContainer position="top-right" autoClose={3000} />

      <div className="mx-auto space-y-5">
        {/* Header & Primary Action */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500">Gudang & Inventori &rarr; Stock Opname</div>
            <h1 className="text-xl font-bold text-slate-900">Stock Opname Per Rak</h1>
            <p className="text-xs text-slate-500">
              Pencocokan stok fisik per rak gudang dengan penunjukan pengawas sesuai Master Peran dan penyesuaian saldo otomatis saat disetujui.
            </p>
          </div>

          <button
            onClick={() => router.push('/gudang/stok-opname/tambah')}
            type="button"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0d6832] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-900 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Buat Stock Opname
          </button>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryCards.map((card) => {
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
                  <div className="text-xs font-medium text-slate-600">{card.title}</div>
                  <div className="text-2xl font-bold text-slate-900 leading-tight">{card.value}</div>
                  <div className="text-xs text-slate-500">{card.subtitle}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveMainTab('daftar')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeMainTab === 'daftar'
                ? 'bg-[#0d6832] text-white shadow-sm'
                : 'border border-gray-200 bg-white text-slate-600 hover:bg-gray-50'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            Daftar Stock Opname
          </button>
          <button
            type="button"
            onClick={() => setActiveMainTab('riwayat')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeMainTab === 'riwayat'
                ? 'bg-[#0d6832] text-white shadow-sm'
                : 'border border-gray-200 bg-white text-slate-600 hover:bg-gray-50'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Riwayat Penyesuaian & Log
          </button>
        </div>

        {/* TAB 1: DAFTAR STOCK OPNAME */}
        {activeMainTab === 'daftar' && (
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            {/* Search & Filters */}
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari no. opname, rak, gudang, pengawas..."
                  className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-700 placeholder:text-gray-400 focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <select
                value={filterGudangId}
                onChange={(e) => {
                  setFilterGudangId(e.target.value);
                  setFilterRakId('Semua');
                  setCurrentPage(1);
                }}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-700 focus:outline-none"
              >
                <option value="Semua">Semua Gudang</option>
                {gudangs.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.kodeGudang} — {g.namaGudang}
                  </option>
                ))}
              </select>

              <select
                value={filterRakId}
                onChange={(e) => {
                  setFilterRakId(e.target.value);
                  setCurrentPage(1);
                }}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-700 focus:outline-none"
              >
                <option value="Semua">Semua Rak</option>
                {filteredRakOptions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.kodeRak} — {r.namaRak}
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setCurrentPage(1);
                }}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-700 focus:outline-none"
              >
                <option value="Semua Status">Semua Status</option>
                <option value="Draft">Draft</option>
                <option value="Dalam Proses">Dalam Proses</option>
                <option value="Verifikasi">Verifikasi</option>
                <option value="Menunggu Approval">Menunggu Approval</option>
                <option value="Selesai">Selesai</option>
                <option value="Ditolak">Ditolak</option>
              </select>

              <div className="relative flex items-center">
                <Calendar className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-500" />
                <select
                  value={filterPeriode}
                  onChange={(e) => {
                    setFilterPeriode(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="rounded-lg border border-gray-300 bg-white py-2 pl-8 pr-4 text-xs font-medium text-slate-700 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="Semua Periode">Semua Periode</option>
                  <option value="Bulan Ini">Bulan Ini</option>
                  <option value="Bulan Lalu">Bulan Lalu</option>
                  <option value="3 Bulan Terakhir">3 Bulan Terakhir</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                title="Reset filter"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reset
              </button>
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
                    <th className="px-3 py-3 font-semibold">Rak</th>
                    <th className="px-3 py-3 font-semibold">Pengawas (Peran)</th>
                    <th className="px-3 py-3 text-center font-semibold">Item</th>
                    <th className="px-3 py-3 text-right font-semibold">Selisih</th>
                    <th className="px-3 py-3 text-center font-semibold">Status</th>
                    <th className="px-3 py-3 text-center font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="py-10 text-center text-slate-400">
                        Memuat data stock opname...
                      </td>
                    </tr>
                  ) : opnames.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-10 text-center text-gray-400">
                        Tidak ada data stock opname yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    opnames.map((row) => {
                      const sel = getSelisihDisplay(row.totalSelisihQty);
                      const canCount = row.status === 'Draft' || row.status === 'Dalam Proses';
                      const canApprove =
                        row.status === 'Verifikasi' || row.status === 'Menunggu Approval';
                      const canDelete = row.status === 'Draft' || row.status === 'Ditolak';

                      return (
                        <tr key={row.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-3 font-semibold text-slate-800 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(row.id, 'detail')}
                              className="hover:text-emerald-700 hover:underline"
                            >
                              {row.noOpname}
                            </button>
                          </td>
                          <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                            {formatTanggal(row.tanggal)}
                          </td>
                          <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                            <div>{row.jenisOpname}</div>
                            <div className="text-[10px] text-slate-400">{row.metodeHitung}</div>
                          </td>
                          <td className="px-3 py-3 text-slate-700">
                            <div className="font-medium">{row.namaGudang}</div>
                            {row.kodeGudang && (
                              <div className="text-[10px] text-slate-400">{row.kodeGudang}</div>
                            )}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            {row.kodeRak ? (
                              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50/70 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                <Layers className="h-3 w-3" />
                                {row.kodeRak}
                              </span>
                            ) : (
                              '-'
                            )}
                            {row.namaRak && (
                              <div className="mt-0.5 text-[10px] text-slate-500">{row.namaRak}</div>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <div className="font-medium text-slate-800">
                              {row.pengawasNama || '-'}
                            </div>
                            {row.pengawasPeranNama && (
                              <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                {row.pengawasPeranNama}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-center font-semibold text-slate-700">
                            {row.totalItem}
                          </td>
                          <td className={`px-3 py-3 text-right whitespace-nowrap ${sel.cls}`}>
                            {sel.text}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <StatusBadge status={row.status} />
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenDetail(row.id, 'detail')}
                                title="Lihat Detail & Riwayat"
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-slate-600 hover:bg-gray-50"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>

                              {canCount && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenDetail(row.id, 'hitung')}
                                  title="Input Hitung Fisik"
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              )}

                              {canApprove && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenDetail(row.id, 'detail')}
                                  title="Verifikasi & Approval"
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleExportCsv(row)}
                                title="Unduh Laporan CSV"
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-slate-600 hover:bg-gray-50"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </button>

                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(row)}
                                  title="Hapus"
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-500">
              <span>
                Menampilkan {opnames.length} dari {totalItems} transaksi
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-slate-600 hover:bg-gray-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold ${
                      currentPage === page
                        ? 'bg-[#0d6832] text-white'
                        : 'text-slate-600 hover:bg-gray-100'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-slate-600 hover:bg-gray-50 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: RIWAYAT PENYESUAIAN & LOG */}
        {activeMainTab === 'riwayat' && (
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Riwayat Stock Opname & Penyesuaian Saldo Stok
                </h2>
                <p className="text-xs text-slate-500">
                  Catatan kronologis pembuatan, perhitungan fisik, verifikasi, approval pengawas, serta penyesuaian lot di sistem stok.
                </p>
              </div>
              <div className="relative w-72">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={riwayatSearch}
                  onChange={(e) => {
                    setRiwayatSearch(e.target.value);
                    setRiwayatPage(1);
                  }}
                  placeholder="Cari no. opname, rak, pelaku..."
                  className="w-full rounded-lg border border-gray-300 py-1.5 pl-8 pr-3 text-xs focus:border-emerald-700 focus:outline-none"
                />
              </div>
            </div>

            {riwayatLoading ? (
              <div className="py-10 text-center text-xs text-slate-400">Memuat riwayat...</div>
            ) : riwayatList.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Belum ada riwayat transaksi stock opname.
              </div>
            ) : (
              <div className="space-y-3">
                {riwayatList.map((rw) => {
                  let adjustments: any[] = [];
                  if (rw.detailPenyesuaian) {
                    try {
                      adjustments = JSON.parse(rw.detailPenyesuaian);
                    } catch {
                      adjustments = [];
                    }
                  }

                  return (
                    <div
                      key={rw.id}
                      className="rounded-xl border border-gray-200 bg-slate-50/40 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => rw.stokOpname && handleOpenDetail(rw.stokOpname.id, 'detail')}
                            className="text-xs font-bold text-emerald-800 hover:underline"
                          >
                            {rw.stokOpname?.noOpname || '-'}
                          </button>
                          {rw.stokOpname?.kodeRak && (
                            <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                              {rw.stokOpname.kodeRak}
                            </span>
                          )}
                          <span className="text-xs font-semibold text-slate-800">{rw.aksi}</span>
                          <span className="rounded-full bg-white border border-gray-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {rw.statusSebelum ? `${rw.statusSebelum} → ` : ''}
                            {rw.statusSesudah}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          Pelaku: <strong className="text-slate-700">{rw.pelaku}</strong> •{' '}
                          {formatDateTime(rw.createdAt)}
                        </span>
                      </div>

                      {rw.catatan && <p className="text-xs text-slate-600">{rw.catatan}</p>}

                      {adjustments.length > 0 && (
                        <div className="overflow-x-auto rounded-lg border border-emerald-100 bg-white">
                          <table className="w-full text-left text-[11px]">
                            <thead>
                              <tr className="border-b border-emerald-100 bg-emerald-50/50 text-emerald-900">
                                <th className="px-2.5 py-1.5 font-semibold">No. Lot</th>
                                <th className="px-2.5 py-1.5 font-semibold">Barang</th>
                                <th className="px-2.5 py-1.5 font-semibold">Rak</th>
                                <th className="px-2.5 py-1.5 text-right font-semibold">Stok Sebelum</th>
                                <th className="px-2.5 py-1.5 text-right font-semibold">Stok Fisik</th>
                                <th className="px-2.5 py-1.5 text-right font-semibold">Selisih</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {adjustments.map((adj, idx) => (
                                <tr key={idx}>
                                  <td className="px-2.5 py-1.5 font-medium">{adj.noLot}</td>
                                  <td className="px-2.5 py-1.5">{adj.namaBarang}</td>
                                  <td className="px-2.5 py-1.5">{adj.kodeRak || '-'}</td>
                                  <td className="px-2.5 py-1.5 text-right">
                                    {adj.stokSebelum} {adj.satuan}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right font-bold">
                                    {adj.stokFisik} {adj.satuan}
                                  </td>
                                  <td
                                    className={`px-2.5 py-1.5 text-right font-bold ${
                                      adj.selisih < 0
                                        ? 'text-rose-600'
                                        : adj.selisih > 0
                                        ? 'text-emerald-700'
                                        : 'text-slate-500'
                                    }`}
                                  >
                                    {adj.selisih > 0 ? '+' : ''}
                                    {adj.selisih} {adj.satuan}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
              <span>Total {riwayatTotal} log aktivitas</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={riwayatPage <= 1}
                  onClick={() => setRiwayatPage((p) => Math.max(1, p - 1))}
                  className="rounded border border-gray-200 px-2.5 py-1 hover:bg-gray-50 disabled:opacity-40"
                >
                  Prev
                </button>
                <span>
                  Hal {riwayatPage} / {riwayatTotalPages}
                </span>
                <button
                  type="button"
                  disabled={riwayatPage >= riwayatTotalPages}
                  onClick={() => setRiwayatPage((p) => Math.min(riwayatTotalPages, p + 1))}
                  className="rounded border border-gray-200 px-2.5 py-1 hover:bg-gray-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Workflow Card */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-5 text-base font-bold text-slate-800">Alur Proses Stock Opname</h2>

          <div className="flex flex-col items-center justify-between gap-4 lg:flex-row lg:items-start">
            {WORKFLOW_STEPS.map((stepItem, idx) => {
              const Icon = stepItem.icon;
              return (
                <React.Fragment key={stepItem.title}>
                  <div className="flex flex-1 flex-col items-center text-center">
                    <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="text-xs font-bold text-slate-800">{stepItem.title}</div>
                    <p className="mt-1 max-w-[145px] text-[11px] leading-snug text-slate-500">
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

      <ModalDetailOpname
        isOpen={modalOpen}
        opname={selectedOpname}
        initialTab={modalTab}
        isSubmitting={isSubmitting}
        onClose={() => setModalOpen(false)}
        onSaveCounts={handleSaveCounts}
        onProcessAction={handleProcessAction}
        onExportCsv={handleExportCsv}
      />
    </div>
  );
}
