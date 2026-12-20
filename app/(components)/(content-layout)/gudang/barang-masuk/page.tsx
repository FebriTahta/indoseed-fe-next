"use client";

import React, { useEffect, useState } from 'react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import useTerimaBarang from '@/app/hooks/useTerimaBarang';
import { barangMasukService } from '@/app/services/terimaBarangService';
import KomposisiStokDonut from './component/KomposisiStokDonut';
import RingkasanStatusWidget from './component/RingkasanStatusWidget';
import ManajemenStokDetailModal from './component/ManajemenStokDetailModal';
import KartuStokModal from './component/KartuStokModal';
import LaporanStokModal from './component/LaporanStokModal';
import { ManajemenStokTab, StokBenihBersihItem } from '@/app/types/manajemenStok';
import MenungguPenerimaan from './component/MenungguPenerimaan';
import RiwayatPenerimaan from './component/RiwayatPenerimaan';
import TerimaBarangModal from './component/TerimaBarangModal';

const tabs = [
  { id: "menunggu", label: "Menunggu Penerimaan" },
  { id: "riwayat", label: "Riwayat Penerimaan" },
];

export default function TerimaBarangPage() {
  const {
    activeTab,
    handleTabChange,
    benihList,
    nonBenihList,
    stats,
    loading,
    // Filters
    searchQuery,
    setSearchQuery,
    filterGudang,
    setFilterGudang,
    filterLokasi,
    setFilterLokasi,
    filterStatusQc,
    setFilterStatusQc,
    filterVarietas,
    setFilterVarietas,
    handleApplyFilters,
    handleResetFilters,
    // Pagination
    currentPage,
    setCurrentPage,
    totalRecords,
    totalPages,
    // Selection
    selectedLots,
    handleSelectAll,
    handleSelectRow,
    // Modals
    isDetailModalOpen,
    selectedItem,
    handleOpenDetailModal,
    handleCloseDetailModal,
    isKartuStokModalOpen,
    kartuStokLot,
    kartuStokHistory,
    loadingKartuStok,
    handleOpenKartuStok,
    handleCloseKartuStok,
    isLaporanModalOpen,
    setIsLaporanModalOpen,
    isTerimaBarangModalOpen,
    setIsTerimaBarangModalOpen,
    handleExportCsv,
  } = useTerimaBarang();

  // Active menu dropdown id
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const [activeTabLv1, setactiveTabLv1] = useState("menunggu");
  const [refreshKey, setRefreshKey] = useState(0);
  const [bmStats, setBmStats] = useState({
    menungguPenerimaan: 0,
    penerimaanHariIni: 0,
    parsial: 0,
    menungguQc: 0,
    selesaiBulanIni: 0,
  });

  useEffect(() => {
    barangMasukService
      .getStats()
      .then((res) => {
        if (res?.data) setBmStats(res.data);
      })
      .catch(() => {});
  }, [refreshKey]);

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'Lolos QC':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
            <i className="ri-checkbox-circle-fill text-emerald-500 text-xs"></i>
            Lolos QC
          </span>
        );
      case 'Karantina':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
            <i className="ri-shield-line text-amber-500 text-xs"></i>
            Karantina
          </span>
        );
      case 'Ditahan':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-800 border border-rose-200">
            <i className="ri-lock-line text-rose-500 text-xs"></i>
            Ditahan
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-gray-50 text-gray-700 border border-gray-200">
            {status}
          </span>
        );
    }
  };

  const renderNonBenihStatusBadge = (status: string) => {
    switch (status) {
      case 'Aman':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Aman
          </span>
        );
      case 'Menipis':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            Menipis
          </span>
        );
      case 'Kritis':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
            Kritis
          </span>
        );
      default:
        return <span>{status}</span>;
    }
  };

  return (
    <div className="space-y-5 pb-12 text-xs">
      <ToastContainer position="top-right" autoClose={3000} />
      {/* Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div>
          <div className="flex items-center gap-1.5 text-xs mb-1">
            <span className="text-[#0d6832] font-semibold">Gudang &amp; Inventori</span>
            <span className="text-gray-400">&gt;</span>
            <span className="text-gray-600 font-medium">Barang Masuk</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-300 text-[#0d6832] flex items-center justify-center font-bold text-2xl shadow-xs">
              <i className="ri-inbox-archive-line"></i>
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-gray-900 leading-tight">Barang Masuk</h1>
              <p className="text-xs text-gray-500">
                Gudang & Inventory / Barang Masuk
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Menunggu Penerimaan */}
        <div className="bg-white border border-gray-200/80 rounded-xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl flex-shrink-0 border border-emerald-100">
            <i className="ri-box-3-line"></i>
          </div>
          <div>
            <span className="text-[11px] text-gray-500 font-medium block">Menunggu Penerimaan</span>
            <span className="text-xl font-extrabold text-gray-900 leading-tight">
              {bmStats.menungguPenerimaan} <span className="text-xs font-semibold text-gray-500">Dokumen</span>
            </span>
          </div>
        </div>

        {/* Card 2: Penerimaan Hari ini */}
        <div className="bg-white border border-gray-200/80 rounded-xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl flex-shrink-0 border border-blue-100">
            <i className="ri-calendar-line"></i>
          </div>
          <div>
            <span className="text-[11px] text-gray-500 font-medium block">Penerimaan Hari ini</span>
            <span className="text-xl font-extrabold text-gray-900 leading-tight">
              {bmStats.penerimaanHariIni} <span className="text-xs font-semibold text-gray-500">Dokumen</span>
            </span>
          </div>
        </div>

        {/* Card 3: Parsial */}
        <div className="bg-white border border-gray-200/80 rounded-xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl flex-shrink-0 border border-amber-100">
            <i className="ri-stack-line"></i>
          </div>
          <div>
            <span className="text-[11px] text-gray-500 font-medium block">Parsial</span>
            <span className="text-xl font-extrabold text-gray-900 leading-tight">
              {bmStats.parsial} <span className="text-xs font-semibold text-gray-500">Dokumen</span>
            </span>
          </div>
        </div>

        {/* Card 4: Menunggu QC */}
        <div className="bg-white border border-gray-200/80 rounded-xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl flex-shrink-0 border border-rose-100">
            <i className="ri-shield-check-line"></i>
          </div>
          <div>
            <span className="text-[11px] text-gray-500 font-medium block">Menunggu QC</span>
            <span className="text-xl font-extrabold text-gray-900 leading-tight">
              {bmStats.menungguQc} <span className="text-xs font-semibold text-gray-500">Dokumen</span>
            </span>
          </div>
        </div>

        {/* Card 4: Selesai Bulan Ini */}
        <div className="bg-white border border-gray-200/80 rounded-xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl flex-shrink-0 border border-rose-100">
            <i className="ri-checkbox-line"></i>
          </div>
          <div>
            <span className="text-[11px] text-gray-500 font-medium block">Selesai Bulan ini</span>
            <span className="text-xl font-extrabold text-gray-900 leading-tight">
              {bmStats.selesaiBulanIni} <span className="text-xs font-semibold text-gray-500">Dokumen</span>
            </span>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-emerald-800 leading-relaxed">
        Data penerimaan terintegrasi dari Produk, Pembelian, dan Customer, sehingga tidak ada double input stok 
      </p>

      <div className="w-full">
        {/* Header Tab */}
        <div className="flex items-center border-b border-gray-200">
          {tabs.map((tab) => {
            const isActive = activeTabLv1 === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setactiveTabLv1(tab.id)}
                className={`-mb-px px-5 py-2.5 text-sm transition-colors duration-150 rounded-t-lg border-b-2 ${
                  isActive
                    ? "bg-green-50/80 text-green-700 font-semibold border-green-700"
                    : "text-slate-800 font-medium border-transparent hover:text-green-700 hover:bg-gray-50"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Konten Tab */}
        <div className="py-4">
          {activeTabLv1 === "menunggu" ? (
            <MenungguPenerimaan
              refreshKey={refreshKey}
              onModalTerimaBarang={setIsTerimaBarangModalOpen}
            />
          ) : (
            <RiwayatPenerimaan refreshKey={refreshKey} />
          )}
        </div>
      </div>

      {/* Modals */}
      <ManajemenStokDetailModal
        isOpen={isDetailModalOpen}
        onClose={handleCloseDetailModal}
        item={selectedItem}
        onOpenKartuStok={(item) => handleOpenKartuStok(item)}
      />

      <KartuStokModal
        isOpen={isKartuStokModalOpen}
        onClose={handleCloseKartuStok}
        lot={kartuStokLot}
        history={kartuStokHistory}
        loading={loadingKartuStok}
      />

      <LaporanStokModal
        isOpen={isLaporanModalOpen}
        onClose={() => setIsLaporanModalOpen(false)}
        stats={stats}
        onExportCsv={handleExportCsv}
      />

      <TerimaBarangModal
        isOpen={isTerimaBarangModalOpen}
        onClose={() => setIsTerimaBarangModalOpen(false)}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />

    </div>
  );
}

