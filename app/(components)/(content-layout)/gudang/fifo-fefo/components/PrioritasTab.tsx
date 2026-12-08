"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import DataTable from "@/app/(components)/(content-layout)/shared/DataTable";
import StatsWidgets, { StatItem } from "@/app/(components)/(content-layout)/shared/StatsWidgets";
import FilterRow, { FilterSelectConfig } from "@/app/(components)/(content-layout)/shared/FilterRow";
import { ViewIconButton } from "@/app/(components)/(content-layout)/shared/ActionButtons";
import { buttonClass } from "@/app/(components)/(content-layout)/shared/buttonStyles";
import QcCard from "../../../qc/shared/QcCard";
import QcStatusBadge from "../../../qc/shared/QcStatusBadge";
import { fifoFefoService } from "@/app/services/fifoFefoService";
import { usePaginatedList } from "@/app/hooks/usePaginatedList";
import { FifoFefoMeta, LotDetail, LotPrioritas, PrioritasParams, RingkasanFifo } from "@/app/types/fifoFefo";
import { formatDate, getErrorMessage } from "@/app/lib/format";
import BarangKeluarModal from "./BarangKeluarModal";
import LotDetailModal from "./LotDetailModal";
import LotFormModal from "./LotFormModal";
import TransaksiDetailModal from "./TransaksiDetailModal";
import {
  csvDate,
  downloadCsv,
  formatQty,
  GudangOption,
  KeluarkanIconButton,
  MetodeBadge,
  MetodeLegend,
  Option,
  PrioritasBadge,
  SisaUmurBadge,
  toOption,
} from "./shared";

type Filters = Required<Pick<PrioritasParams, "search" | "gudangId" | "kategori" | "metode">> & { termasukTerblokir: boolean };

const INITIAL: Filters = { search: "", gudangId: "", kategori: "", metode: "", termasukTerblokir: false };
const HEADERS = ["Prioritas", "Kode Barang", "Nama Barang", "Varietas", "No. Lot", "Lokasi", "Tgl. Masuk", "Expired", "Stok Tersedia", "Sisa Umur", "Metode", "Status QC", "Aksi"];
const METODE_OPTIONS: Option[] = [
  { value: "FEFO", label: "FEFO (Expired Terdekat)" },
  { value: "FIFO", label: "FIFO (Masuk Terawal)" },
];

interface Props {
  meta: FifoFefoMeta | null;
  kategoriOptions: Option[];
  gudangOptions: GudangOption[];
  canManage: boolean;
  canApprove: boolean;
  username?: string;
  /** Navigasi tab halaman, tampil di antara KPI dan daftar. */
  tabs: React.ReactNode;
}

export default function PrioritasTab({ meta, kategoriOptions, gudangOptions, canManage, canApprove, username, tabs }: Props) {
  const [ringkasan, setRingkasan] = useState<RingkasanFifo | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [keluarOpen, setKeluarOpen] = useState(false);
  const [lotKeluar, setLotKeluar] = useState<LotPrioritas | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [lotEdit, setLotEdit] = useState<LotDetail | null>(null);
  const [transaksiId, setTransaksiId] = useState<string | null>(null);

  const list = usePaginatedList<LotPrioritas, Filters>((params) => fifoFefoService.getPrioritas(params), INITIAL);
  const { filters, items, loading, setFilters, resetFilters, reload } = list;

  const loadRingkasan = useCallback(() => {
    fifoFefoService
      .getRingkasan()
      .then((res) => setRingkasan(res.data))
      .catch((err) => console.error("Gagal memuat ringkasan FIFO / FEFO:", err));
  }, []);

  useEffect(() => {
    loadRingkasan();
  }, [loadRingkasan]);

  const refreshAll = () => {
    reload();
    loadRingkasan();
  };

  const statItems: StatItem[] = useMemo(
    () => [
      { title: "Total Lot Aktif", value: ringkasan?.totalLotAktif ?? 0, subtitle: `${ringkasan?.lotSiapKeluar ?? 0} lot siap keluar`, icon: "ri-stack-line", bgColor: "bg-emerald-50", textColor: "text-emerald-600" },
      { title: "Prioritas FEFO", value: ringkasan?.prioritasFefo ?? 0, subtitle: "Lot (expired terdekat)", icon: "ri-calendar-event-line", bgColor: "bg-amber-50", textColor: "text-amber-600" },
      { title: "Prioritas FIFO", value: ringkasan?.prioritasFifo ?? 0, subtitle: "Lot (masuk terawal)", icon: "ri-arrow-up-down-line", bgColor: "bg-sky-50", textColor: "text-sky-600" },
      { title: "Mendekati Expired", value: ringkasan?.mendekatiExpired ?? 0, subtitle: `Sisa umur ≤ ${ringkasan?.setting.hariPeringatan ?? 30} hari`, icon: "ri-alarm-warning-line", bgColor: "bg-orange-50", textColor: "text-orange-600" },
      { title: "Penyimpangan", value: ringkasan?.penyimpanganBulanIni ?? 0, subtitle: `Bulan ini • ${ringkasan?.menungguApproval ?? 0} menunggu approval`, icon: "ri-error-warning-line", bgColor: "bg-rose-50", textColor: "text-rose-600" },
    ],
    [ringkasan]
  );

  const filterConfig: FilterSelectConfig[] = [
    { value: toOption(gudangOptions, filters.gudangId), onChange: (v: Option | null) => setFilters({ gudangId: v?.value || "" }), options: gudangOptions, placeholder: "Semua Gudang", widthClass: "sm:w-52" },
    { value: toOption(kategoriOptions, filters.kategori), onChange: (v: Option | null) => setFilters({ kategori: v?.value || "" }), options: kategoriOptions, placeholder: "Semua Kategori", widthClass: "sm:w-40" },
    { value: toOption(METODE_OPTIONS, filters.metode), onChange: (v: Option | null) => setFilters({ metode: v?.value || "" }), options: METODE_OPTIONS, placeholder: "Semua Metode", widthClass: "sm:w-48" },
  ];

  const exportCsv = async () => {
    try {
      const res = await fifoFefoService.getPrioritas({ ...filters, page: 1, pageSize: 500 });
      downloadCsv(
        `prioritas-fifo-fefo-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Prioritas", "Kode Barang", "Nama Barang", "Kategori", "Varietas", "No. Lot", "Gudang", "Lokasi", "Tgl. Masuk", "Expired", "Stok Sisa", "Ditahan", "Tersedia", "Satuan", "Sisa Umur (hari)", "Status Umur", "Metode", "Status QC", "Keterangan Blokir"],
        res.data.map((l) => [l.prioritas ?? "Terblokir", l.kodeBarang, l.namaBarang, l.namaKategori, l.varietas, l.noLot, l.namaGudang, l.lokasi, csvDate(l.tanggalMasuk), csvDate(l.tanggalExpired), l.stokSisa, l.dipesan, l.tersedia, l.satuan, l.sisaUmurHari, l.statusUmur, l.metode, l.statusQc, l.blokir])
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mengekspor data"));
    }
  };

  const bukaKeluar = (lot: LotPrioritas | null) => {
    setLotKeluar(lot);
    setKeluarOpen(true);
  };

  const renderRow = (l: LotPrioritas) => (
    <tr key={l.id} className={`border-b border-defaultborder text-xs ${l.prioritas === null ? "bg-rose-50/30" : "hover:bg-gray-50"}`}>
      <td className="p-3 text-center"><PrioritasBadge lot={l} /></td>
      <td className="p-3 whitespace-nowrap font-medium">{l.kodeBarang}</td>
      <td className="p-3 whitespace-nowrap">{l.namaBarang}</td>
      <td className="p-3 whitespace-nowrap">{l.varietas || "-"}</td>
      <td className="p-3 whitespace-nowrap font-semibold text-emerald-700">
        {l.noLot}
        {l.blokir && <div className="text-[10px] font-normal text-rose-600">{l.blokir}</div>}
      </td>
      <td className="p-3 whitespace-nowrap" title={l.namaGudang ?? undefined}>{l.lokasi || l.namaGudang || "-"}</td>
      <td className="p-3 whitespace-nowrap">{formatDate(l.tanggalMasuk)}</td>
      <td className="p-3 whitespace-nowrap">{formatDate(l.tanggalExpired)}</td>
      <td className="p-3 whitespace-nowrap text-right">
        {formatQty(l.tersedia, l.satuan)}
        {l.dipesan > 0 && <div className="text-[10px] text-amber-600">ditahan {formatQty(l.dipesan)}</div>}
      </td>
      <td className="p-3"><SisaUmurBadge lot={l} /></td>
      <td className="p-3"><MetodeBadge metode={l.metode} /></td>
      <td className="p-3"><QcStatusBadge status={l.statusQc} /></td>
      <td className="p-3">
        <div className="flex items-center gap-1.5">
          <ViewIconButton onClick={() => setDetailId(l.id)} />
          <KeluarkanIconButton onClick={() => bukaKeluar(l)} disabled={Boolean(l.blokir)} />
        </div>
      </td>
    </tr>
  );

  return (
    <div className="space-y-4">
      <StatsWidgets items={statItems} columns={5} />
      {(ringkasan?.peringatan.length ?? 0) > 0 && (
        <div className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-xs text-orange-900">
          <div className="font-semibold mb-1 flex items-center gap-1.5">
            <i className="ri-alarm-warning-line"></i> Stok mendekati expired (≤ {ringkasan?.setting.hariPeringatan} hari)
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {ringkasan!.peringatan.map((p) => (
              <button key={p.id} type="button" onClick={() => setDetailId(p.id)} className="hover:underline text-left">
                <b>{p.noLot}</b> {p.namaBarang} — {p.sisaUmurHari} hari, {formatQty(p.tersedia, p.satuan)}
              </button>
            ))}
          </div>
        </div>
      )}
      {tabs}


      <QcCard
        title="Daftar Prioritas Pengeluaran Stok"
        icon="ri-stack-line"
        bodyClassName="space-y-3"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={exportCsv} className={buttonClass("outline")}>
              <i className="ri-download-2-line"></i> Export
            </button>
            {canManage && (
              <button type="button" onClick={() => { setLotEdit(null); setFormOpen(true); }} className={buttonClass("secondary")}>
                <i className="ri-add-line"></i> Tambah Lot
              </button>
            )}
            <button type="button" onClick={() => bukaKeluar(null)} className={buttonClass("primary")}>
              <i className="ri-logout-box-r-line"></i> Barang Keluar
            </button>
          </div>
        }
      >
        <FilterRow
          search={filters.search}
          onSearchChange={(val) => setFilters({ search: val })}
          searchPlaceholder="Cari kode barang, nama barang, atau no. lot..."
          selectFilters={filterConfig}
          onReset={resetFilters}
        />
        <label className="inline-flex items-center gap-2 text-xs text-gray-600 cursor-pointer -mt-3">
          <input type="checkbox" checked={filters.termasukTerblokir} onChange={(e) => setFilters({ termasukTerblokir: e.target.checked })} />
          Tampilkan juga lot terblokir (expired / hold / karantina / reject)
          {ringkasan && ringkasan.terblokir > 0 && <span className="rounded-full bg-rose-100 px-2 text-rose-700 font-semibold">{ringkasan.terblokir}</span>}
        </label>
        <DataTable
          headers={HEADERS}
          items={items}
          renderRow={renderRow}
          currentPage={list.page}
          pageSize={list.pageSize}
          totalPages={list.totalPages}
          totalRecords={list.total}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
          headerTextSize="11px"
          bodyTextSize="11px"
          isLoading={loading}
          emptyMessage="Tidak ada lot persediaan yang sesuai filter."
        />
        <MetodeLegend />
      </QcCard>

      <LotDetailModal
        lotId={detailId}
        canManage={canManage}
        onClose={() => setDetailId(null)}
        onKeluarkan={(lot) => {
          setDetailId(null);
          bukaKeluar(lot);
        }}
        onEdit={(lot) => {
          setDetailId(null);
          setLotEdit(lot);
          setFormOpen(true);
        }}
        onDeleted={() => {
          setDetailId(null);
          refreshAll();
        }}
        onLihatTransaksi={setTransaksiId}
      />

      <TransaksiDetailModal
        transaksiId={transaksiId}
        canApprove={canApprove}
        username={username}
        onClose={() => setTransaksiId(null)}
        onChanged={refreshAll}
      />

      <BarangKeluarModal
        open={keluarOpen}
        lotAwal={lotKeluar}
        setting={meta?.setting ?? ringkasan?.setting}
        onClose={() => setKeluarOpen(false)}
        onSaved={() => {
          setKeluarOpen(false);
          refreshAll();
        }}
      />

      <LotFormModal
        open={formOpen}
        lot={lotEdit}
        meta={meta}
        gudangOptions={gudangOptions}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          refreshAll();
        }}
      />
    </div>
  );
}
