"use client";

import React, { useEffect, useRef } from "react";
import { toast } from "react-toastify";
import DataTable from "@/app/(components)/(content-layout)/shared/DataTable";
import FilterRow, { FilterSelectConfig } from "@/app/(components)/(content-layout)/shared/FilterRow";
import { ViewIconButton } from "@/app/(components)/(content-layout)/shared/ActionButtons";
import { buttonClass, iconButtonClass } from "@/app/(components)/(content-layout)/shared/buttonStyles";
import QcCard from "../../../qc/shared/QcCard";
import { monitoringExpiredService } from "@/app/services/monitoringExpiredService";
import { usePaginatedList } from "@/app/hooks/usePaginatedList";
import { LotExpired, LotExpiredParams, StatusExpired } from "@/app/types/monitoringExpired";
import { formatDate, getErrorMessage } from "@/app/lib/format";
import {
  csvDate,
  downloadCsv,
  formatQty,
  GudangOption,
  Option,
  SisaUmur,
  STATUS_EXPIRED_OPTIONS,
  StatusExpiredBadge,
  TindakanChip,
  toOption,
} from "./shared";

type Filters = Required<Pick<LotExpiredParams, "search" | "gudangId" | "kategori" | "status">>;

const INITIAL: Filters = { search: "", gudangId: "", kategori: "", status: "" };
const HEADERS = ["No.", "Nama Barang", "No. Lot", "Gudang", "Stok", "Expired", "Sisa Umur", "Status", "Tindak Lanjut", "Aksi"];

interface Props {
  kategoriOptions: Option[];
  gudangOptions: GudangOption[];
  /** Filter status dari timeline. */
  status: StatusExpired | "";
  onStatusChange: (status: StatusExpired | "") => void;
  refreshKey: number;
  onLihat: (lot: LotExpired) => void;
  onAjukan: (lot: LotExpired) => void;
  onLihatTindakLanjut: (id: string) => void;
}

/** Tombol ikon "ajukan tindak lanjut". */
export function AjukanIconButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} title="Ajukan tindak lanjut" aria-label="Ajukan tindak lanjut" className={iconButtonClass("amber")}>
      <i className="ri-task-line"></i>
    </button>
  );
}

export default function DaftarLotTab({ kategoriOptions, gudangOptions, status, onStatusChange, refreshKey, onLihat, onAjukan, onLihatTindakLanjut }: Props) {
  const list = usePaginatedList<LotExpired, Filters>((params) => monitoringExpiredService.getLots(params), { ...INITIAL, status });
  const { filters, items, loading, setFilters, reload } = list;

  // Sinkron filter status dengan timeline.
  useEffect(() => {
    if (filters.status !== status) setFilters({ status });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const filterConfig: FilterSelectConfig[] = [
    { value: toOption(gudangOptions, filters.gudangId), onChange: (v: Option | null) => setFilters({ gudangId: v?.value || "" }), options: gudangOptions, placeholder: "Semua Gudang", widthClass: "sm:w-48" },
    { value: toOption(kategoriOptions, filters.kategori), onChange: (v: Option | null) => setFilters({ kategori: v?.value || "" }), options: kategoriOptions, placeholder: "Semua Kategori", widthClass: "sm:w-40" },
    {
      value: toOption(STATUS_EXPIRED_OPTIONS, filters.status),
      onChange: (v: Option | null) => {
        const s = (v?.value || "") as StatusExpired | "";
        setFilters({ status: s });
        onStatusChange(s);
      },
      options: STATUS_EXPIRED_OPTIONS,
      placeholder: "Semua Status",
      widthClass: "sm:w-36",
    },
  ];

  const exportCsv = async () => {
    try {
      const res = await monitoringExpiredService.getLots({ ...filters, page: 1, pageSize: 500 });
      downloadCsv(
        `monitoring-expired-lot-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Kode Barang", "Nama Barang", "Kategori", "Varietas", "No. Lot", "Gudang", "Stok", "Satuan", "Tgl. Masuk", "Expired", "Sisa Umur (hari)", "Status", "Status QC", "Rekomendasi", "Tindak Lanjut", "Status Pengajuan"],
        res.data.map((l) => [
          l.kodeBarang,
          l.namaBarang,
          l.namaKategori,
          l.varietas,
          l.noLot,
          l.namaGudang,
          l.stokSisa,
          l.satuan,
          csvDate(l.tanggalMasuk),
          csvDate(l.tanggalExpired),
          l.sisaUmurHari,
          l.status,
          l.statusQc,
          l.rekomendasi,
          l.statusPengajuan !== "Belum Diajukan" ? l.tindakLanjut?.jenisTindakan : "",
          l.statusPengajuan,
        ])
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mengekspor data"));
    }
  };

  const renderRow = (l: LotExpired, i: number) => (
    <tr key={l.id} className={`border-b border-defaultborder text-xs hover:bg-gray-50 ${l.status === "Expired" ? "bg-rose-50/30" : ""}`}>
      <td className="p-3 text-center">{(list.page - 1) * list.pageSize + i + 1}</td>
      <td className="p-3 min-w-[170px]">
        <div className="font-semibold text-gray-800">{l.namaBarang}</div>
        <div className="text-[10px] text-gray-500">
          {l.kodeBarang} • {l.namaKategori}
          {l.statusQc !== "Released" && <span className="ml-1 rounded bg-gray-100 px-1 text-gray-600">QC {l.statusQc}</span>}
        </div>
      </td>
      <td className="p-3 whitespace-nowrap font-medium">{l.noLot}</td>
      <td className="p-3 whitespace-nowrap">{l.namaGudang || "-"}</td>
      <td className="p-3 whitespace-nowrap text-right">{formatQty(l.stokSisa, l.satuan)}</td>
      <td className="p-3 whitespace-nowrap">{formatDate(l.tanggalExpired)}</td>
      <td className="p-3">
        <SisaUmur hari={l.sisaUmurHari} status={l.status} />
      </td>
      <td className="p-3">
        <StatusExpiredBadge status={l.status} />
      </td>
      <td className="p-3">
        {l.tindakLanjutAktif && l.tindakLanjut ? (
          <button type="button" onClick={() => onLihatTindakLanjut(l.tindakLanjut!.id)} title={`${l.tindakLanjut.noTindakLanjut} • ${l.tindakLanjut.status}`}>
            <TindakanChip jenis={l.tindakLanjut.jenisTindakan} />
          </button>
        ) : (
          <TindakanChip jenis={l.rekomendasi} variant="saran" />
        )}
      </td>
      <td className="p-3">
        <div className="flex items-center gap-1.5">
          <ViewIconButton onClick={() => onLihat(l)} />
          {!l.tindakLanjutAktif && l.status !== "Aman" && <AjukanIconButton onClick={() => onAjukan(l)} />}
        </div>
      </td>
    </tr>
  );

  return (
    <QcCard
      title="Daftar Lot"
      icon="ri-calendar-event-line"
      bodyClassName="space-y-3"
      action={
        <button type="button" onClick={exportCsv} className={buttonClass("outline")}>
          <i className="ri-download-2-line"></i> Export
        </button>
      }
    >
      <FilterRow
        search={filters.search}
        onSearchChange={(val) => setFilters({ search: val })}
        searchPlaceholder="Cari no. lot / nama barang..."
        selectFilters={filterConfig}
        onReset={() => {
          setFilters(INITIAL);
          onStatusChange("");
        }}
      />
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
        emptyMessage="Tidak ada lot ber-tanggal expired yang sesuai filter."
      />
    </QcCard>
  );
}
