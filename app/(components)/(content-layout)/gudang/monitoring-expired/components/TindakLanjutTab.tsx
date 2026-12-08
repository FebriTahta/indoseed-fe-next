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
import { LotExpired, RingkasanExpired, TindakLanjutParams } from "@/app/types/monitoringExpired";
import { getErrorMessage } from "@/app/lib/format";
import {
  csvDate,
  DeadlineText,
  downloadCsv,
  GudangOption,
  Option,
  SisaUmur,
  STATUS_EXPIRED_OPTIONS,
  StatusExpiredBadge,
  StatusPengajuanBadge,
  TindakanChip,
  toOption,
} from "./shared";

type Filters = Required<Pick<TindakLanjutParams, "search" | "gudangId" | "kategori" | "status" | "statusPengajuan" | "jenisTindakan">>;

const INITIAL: Filters = { search: "", gudangId: "", kategori: "", status: "", statusPengajuan: "", jenisTindakan: "" };
const HEADERS = ["No.", "Nama Barang", "No. Lot", "Sisa Umur", "Status", "Rekomendasi", "Tindak Lanjut", "PIC", "Deadline", "Status Pengajuan", "Aksi"];
const PENGAJUAN_OPTIONS: Option[] = ["Belum Diajukan", "Menunggu Approval", "Diproses", "Selesai", "Ditolak"].map((v) => ({ value: v, label: v }));

interface Props {
  kategoriOptions: Option[];
  gudangOptions: GudangOption[];
  tindakanOptions: Option[];
  ringkasan: RingkasanExpired | null;
  refreshKey: number;
  onAjukan: (lot: LotExpired) => void;
  onLihatTindakLanjut: (id: string) => void;
}

function KartuRingkas({ icon, tone, label, value, sub }: { icon: string; tone: string; label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className={`flex items-center gap-3 rounded-xl border p-4 ${tone}`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/80 text-xl">
        <i className={icon}></i>
      </span>
      <div>
        <div className="text-xs font-medium text-gray-700">{label}</div>
        <div className="text-xl font-bold text-gray-900 leading-tight">{value}</div>
        {sub && <div className="text-[11px] text-gray-500">{sub}</div>}
      </div>
    </div>
  );
}

export default function TindakLanjutTab({ kategoriOptions, gudangOptions, tindakanOptions, ringkasan, refreshKey, onAjukan, onLihatTindakLanjut }: Props) {
  const list = usePaginatedList<LotExpired, Filters>((params) => monitoringExpiredService.getTindakLanjut(params), INITIAL);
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
    { value: toOption(kategoriOptions, filters.kategori), onChange: (v: Option | null) => setFilters({ kategori: v?.value || "" }), options: kategoriOptions, placeholder: "Semua Kategori", widthClass: "sm:w-44" },
    { value: toOption(STATUS_EXPIRED_OPTIONS, filters.status), onChange: (v: Option | null) => setFilters({ status: v?.value || "" }), options: STATUS_EXPIRED_OPTIONS, placeholder: "Semua Status", widthClass: "sm:w-40" },
    { value: toOption(PENGAJUAN_OPTIONS, filters.statusPengajuan), onChange: (v: Option | null) => setFilters({ statusPengajuan: v?.value || "" }), options: PENGAJUAN_OPTIONS, placeholder: "Status Pengajuan", widthClass: "sm:w-48" },
    { value: toOption(tindakanOptions, filters.jenisTindakan), onChange: (v: Option | null) => setFilters({ jenisTindakan: v?.value || "" }), options: tindakanOptions, placeholder: "Semua Jenis Tindakan", widthClass: "sm:w-52" },
  ];

  const exportCsv = async () => {
    try {
      const res = await monitoringExpiredService.getTindakLanjut({ ...filters, page: 1, pageSize: 500 });
      downloadCsv(
        `tindak-lanjut-expired-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Nama Barang", "Kategori", "No. Lot", "Gudang", "Expired", "Sisa Umur (hari)", "Status", "Rekomendasi", "No. Tindak Lanjut", "Tindak Lanjut", "PIC", "Deadline", "Status Pengajuan"],
        res.data.map((l) => {
          const tl = l.statusPengajuan !== "Belum Diajukan" ? l.tindakLanjut : null;
          return [l.namaBarang, l.namaKategori, l.noLot, l.namaGudang, csvDate(l.tanggalExpired), l.sisaUmurHari, l.status, l.rekomendasi, tl?.noTindakLanjut, tl?.jenisTindakan, tl?.pic, csvDate(tl?.deadline), l.statusPengajuan];
        })
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mengekspor data"));
    }
  };

  const renderRow = (l: LotExpired, i: number) => {
    const tl = l.statusPengajuan !== "Belum Diajukan" ? l.tindakLanjut : null;
    return (
      <tr key={l.id} className={`border-b border-defaultborder text-xs hover:bg-gray-50 ${l.perluTindakLanjut ? "bg-amber-50/30" : ""}`}>
        <td className="p-3 text-center">{(list.page - 1) * list.pageSize + i + 1}</td>
        <td className="p-3 min-w-[150px]">
          <div className="font-semibold text-gray-800">{l.namaBarang}</div>
          <div className="text-[10px] text-gray-500">{l.namaKategori}</div>
        </td>
        <td className="p-3 whitespace-nowrap font-medium">{l.noLot}</td>
        <td className="p-3">
          <SisaUmur hari={l.sisaUmurHari} status={l.status} />
        </td>
        <td className="p-3">
          <StatusExpiredBadge status={l.status} />
        </td>
        <td className="p-3 whitespace-nowrap">{l.rekomendasi || "-"}</td>
        <td className="p-3">{tl ? <TindakanChip jenis={tl.jenisTindakan} /> : <span className="text-gray-400">-</span>}</td>
        <td className="p-3 whitespace-nowrap">{tl?.pic || "-"}</td>
        <td className="p-3">
          <DeadlineText deadline={tl?.deadline} aktif={l.tindakLanjutAktif} />
        </td>
        <td className="p-3">
          <StatusPengajuanBadge status={l.statusPengajuan} />
        </td>
        <td className="p-3">
          <div className="flex items-center gap-1.5">
            {tl && <ViewIconButton onClick={() => onLihatTindakLanjut(tl.id)} />}
            {!l.tindakLanjutAktif && (l.perluTindakLanjut || l.statusPengajuan === "Ditolak") && (
              <button type="button" onClick={() => onAjukan(l)} className={buttonClass("primary", "sm")}>
                <i className="ri-task-line"></i> Ajukan
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  };

  const t = ringkasan?.tindakLanjut;

  return (
    <div className="space-y-4">
      <QcCard
        title="Daftar Tindak Lanjut"
        icon="ri-task-line"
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
          emptyMessage="Tidak ada lot yang perlu atau sedang ditindaklanjuti."
        />
      </QcCard>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KartuRingkas icon="ri-error-warning-line text-rose-600" tone="border-rose-100 bg-rose-50/60" label="Perlu ditindaklanjuti" value={`${t?.perluDitindaklanjuti ?? 0} lot`} sub="Belum ada penanganan yang berlaku" />
        <KartuRingkas icon="ri-file-list-3-line text-amber-600" tone="border-amber-100 bg-amber-50/60" label="Menunggu approval" value={t?.menungguApproval ?? 0} sub={`${t?.diproses ?? 0} sedang diproses`} />
        <KartuRingkas icon="ri-check-line text-emerald-600" tone="border-emerald-100 bg-emerald-50/60" label="Selesai ditangani" value={t?.selesai ?? 0} sub={`${t?.ditolak ?? 0} pengajuan ditolak`} />
      </div>
    </div>
  );
}
