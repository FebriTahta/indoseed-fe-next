"use client";

import React, { useEffect, useRef } from "react";
import { toast } from "react-toastify";
import DataTable from "@/app/(components)/(content-layout)/shared/DataTable";
import FilterRow, { FilterSelectConfig } from "@/app/(components)/(content-layout)/shared/FilterRow";
import { ViewIconButton } from "@/app/(components)/(content-layout)/shared/ActionButtons";
import { buttonClass } from "@/app/(components)/(content-layout)/shared/buttonStyles";
import QcCard from "../../../qc/shared/QcCard";
import { monitoringExpiredService } from "@/app/services/monitoringExpiredService";
import { usePaginatedList } from "@/app/hooks/usePaginatedList";
import { PaginatedResponse } from "@/app/types/qc";
import { RiwayatExpiredParams, TindakLanjutExpired } from "@/app/types/monitoringExpired";
import { formatDate, getErrorMessage } from "@/app/lib/format";
import { csvDate, downloadCsv, GudangOption, Option, Periode, PERIODE_OPTIONS, rentangPeriode, StatusPengajuanBadge, TindakanChip, toOption } from "./shared";

type Filters = Required<Pick<RiwayatExpiredParams, "search" | "gudangId" | "jenisTindakan" | "status">> & { periode: Periode };

const INITIAL: Filters = { search: "", gudangId: "", jenisTindakan: "", status: "", periode: "semua" };
const HEADERS = ["No.", "No. Tindak Lanjut", "Tanggal", "Nama Barang", "Varietas", "No. Lot", "Tindakan", "Hasil / Keputusan", "Status", "Aksi"];
const STATUS_OPTIONS: Option[] = ["Menunggu Approval", "Diproses", "Selesai", "Ditolak"].map((v) => ({ value: v, label: v }));

const toParams = ({ periode, ...f }: Filters & { page?: number; pageSize?: number }): RiwayatExpiredParams => ({ ...f, ...rentangPeriode(periode) });

/** Ringkasan hasil untuk kolom tabel: hasil penanganan, alasan penolakan, atau status berjalan. */
const hasilSingkat = (t: TindakLanjutExpired) => {
  if (t.hasil) return t.hasil;
  if (t.status === "Ditolak") return `Ditolak: ${t.catatanApproval ?? "-"}`;
  if (t.status === "Menunggu Approval") return "Menunggu approval atasan";
  return `Sedang ditangani ${t.pic}`;
};

interface Props {
  gudangOptions: GudangOption[];
  tindakanOptions: Option[];
  refreshKey: number;
  onLihatTindakLanjut: (id: string) => void;
}

export default function RiwayatTab({ gudangOptions, tindakanOptions, refreshKey, onLihatTindakLanjut }: Props) {
  const list = usePaginatedList<TindakLanjutExpired, Filters>(
    async (params) => (await monitoringExpiredService.getRiwayat(toParams(params))) as PaginatedResponse<TindakLanjutExpired>,
    INITIAL
  );
  const { filters, items, loading, setFilters, resetFilters, reload } = list;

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
    { value: toOption(gudangOptions, filters.gudangId), onChange: (v: Option | null) => setFilters({ gudangId: v?.value || "" }), options: gudangOptions, placeholder: "Semua Gudang", widthClass: "sm:w-44" },
    { value: toOption(tindakanOptions, filters.jenisTindakan), onChange: (v: Option | null) => setFilters({ jenisTindakan: v?.value || "" }), options: tindakanOptions, placeholder: "Semua Tindakan", widthClass: "sm:w-44" },
    { value: toOption(STATUS_OPTIONS, filters.status), onChange: (v: Option | null) => setFilters({ status: v?.value || "" }), options: STATUS_OPTIONS, placeholder: "Semua Status", widthClass: "sm:w-44" },
    { value: toOption(PERIODE_OPTIONS, filters.periode), onChange: (v: Option | null) => setFilters({ periode: (v?.value as Periode) || "semua" }), options: PERIODE_OPTIONS, placeholder: "Periode Tanggal", widthClass: "sm:w-48" },
  ];

  const exportCsv = async () => {
    try {
      const res = await monitoringExpiredService.getRiwayat(toParams({ ...filters, page: 1, pageSize: 500 }));
      downloadCsv(
        `riwayat-penanganan-expired-${new Date().toISOString().slice(0, 10)}.csv`,
        ["No. Tindak Lanjut", "Tanggal", "Kode Barang", "Nama Barang", "Varietas", "No. Lot", "Gudang", "Status Lot Saat Diajukan", "Sisa Umur (hari)", "Tindakan", "PIC", "Deadline", "Jumlah", "Satuan", "Status", "Hasil / Keputusan", "Diajukan Oleh", "Diputuskan Oleh", "Diselesaikan Oleh"],
        res.data.map((t) => [
          t.noTindakLanjut,
          csvDate(t.tanggal),
          t.kodeBarang,
          t.namaBarang,
          t.varietas,
          t.noLot,
          t.namaGudang,
          t.statusExpired,
          t.sisaUmurHari,
          t.jenisTindakan,
          t.pic,
          csvDate(t.deadline),
          t.jumlah,
          t.satuan,
          t.status,
          hasilSingkat(t),
          t.dibuatOleh,
          t.disetujuiOleh,
          t.diselesaikanOleh,
        ])
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mengekspor data"));
    }
  };

  const renderRow = (t: TindakLanjutExpired, i: number) => (
    <tr key={t.id} className="border-b border-defaultborder text-xs hover:bg-gray-50">
      <td className="p-3 text-center">{(list.page - 1) * list.pageSize + i + 1}</td>
      <td className="p-3 whitespace-nowrap font-medium">{t.noTindakLanjut}</td>
      <td className="p-3 whitespace-nowrap">{formatDate(t.tanggal)}</td>
      <td className="p-3 min-w-[140px]">{t.namaBarang}</td>
      <td className="p-3 whitespace-nowrap">{t.varietas || "-"}</td>
      <td className="p-3 whitespace-nowrap">{t.noLot}</td>
      <td className="p-3">
        <TindakanChip jenis={t.jenisTindakan} />
      </td>
      <td className="p-3 min-w-[200px] whitespace-normal">{hasilSingkat(t)}</td>
      <td className="p-3">
        <StatusPengajuanBadge status={t.status} />
      </td>
      <td className="p-3">
        <ViewIconButton onClick={() => onLihatTindakLanjut(t.id)} />
      </td>
    </tr>
  );

  return (
    <QcCard
      title="Riwayat Penanganan Expired"
      icon="ri-history-line"
      bodyClassName="space-y-3"
      action={
        <button type="button" onClick={exportCsv} className={buttonClass("outline")}>
          <i className="ri-download-2-line"></i> Export
        </button>
      }
    >
      <p className="text-xs text-gray-500 -mt-2 mb-0">Riwayat lengkap tindakan terhadap lot yang mendekati atau melewati masa berlaku.</p>
      <FilterRow
        search={filters.search}
        onSearchChange={(val) => setFilters({ search: val })}
        searchPlaceholder="Cari nama barang, varietas, atau no. lot..."
        selectFilters={filterConfig}
        onReset={resetFilters}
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
        emptyMessage="Belum ada riwayat penanganan."
      />
    </QcCard>
  );
}
