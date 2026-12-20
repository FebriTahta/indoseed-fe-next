"use client";

import { buttonClass } from "@/app/(components)/(content-layout)/shared/buttonStyles";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import DataTable from "@/app/(components)/(content-layout)/shared/DataTable";
import StatsWidgets, { StatItem } from "@/app/(components)/(content-layout)/shared/StatsWidgets";
import FilterRow, { FilterSelectConfig } from "@/app/(components)/(content-layout)/shared/FilterRow";
import { ViewIconButton } from "@/app/(components)/(content-layout)/shared/ActionButtons";
import QcCard from "../../shared/QcCard";
import QcStatusBadge from "../../shared/QcStatusBadge";
import QcReasonModal from "../../shared/QcReasonModal";
import QcTabs, { QcTabItem } from "../../shared/QcTabs";
import StatusDonut from "../../shared/karantina/StatusDonut";
import AlertList from "../../shared/karantina/AlertList";
import { RIWAYAT_LIMIT_MAX, RiwayatAktivitasTable } from "../../shared/karantina/RiwayatAktivitasTable";
import { SumberDataNote } from "../../shared/karantina/KarantinaPageHeader";
import { karantinaService } from "@/app/services/karantinaService";
import { usePaginatedList } from "@/app/hooks/usePaginatedList";
import { useKomoditasOptions } from "@/app/hooks/useQcReference";
import { useCurrentUser } from "@/app/hooks/useCurrentUser";
import { KARANTINA_STATUS, KarantinaBenih, KarantinaListParams, ReleaseSummary } from "@/app/types/qc";
import { formatDate, formatNumber, getErrorMessage } from "@/app/lib/format";

type Option = { value: string; label: string };
type Filters = Pick<KarantinaListParams, "search" | "status" | "komoditas">;

const INITIAL_FILTERS: Filters = { search: "", status: "", komoditas: "" };
const HEADERS = ["No. Release", "Batch/Lot", "Varietas", "Stok Fisik", "Lokasi", "No. Pengujian", "Status Uji", "Expired", "Status Release", "Kode Barang", "Aksi"];

type TabKey = "daftar" | "riwayat";

const TABS: QcTabItem<TabKey>[] = [
  { key: "daftar", label: "Daftar Release Benih", icon: "ri-seedling-line" },
  { key: "riwayat", label: "Riwayat Aktivitas Release", icon: "ri-history-line" },
];

const STATUS_OPTIONS: Option[] = [KARANTINA_STATUS.SIAP_RELEASE, KARANTINA_STATUS.RELEASED].map((v) => ({ value: v, label: v }));
const HARI_MS = 24 * 60 * 60 * 1000;

const toOption = (options: Option[], value?: string) => (value ? options.find((o) => o.value === value) || { value, label: value } : null);

/** Syarat release yang dihitung dari data batch terpilih. */
const checklist = (item: KarantinaBenih) => {
  const expired = item.tanggalExpired ? new Date(item.tanggalExpired) : null;
  return [
    { label: "Hasil uji lengkap & lulus (QC & Lab)", ok: item.hasilQc === "Lulus" },
    { label: "Hasil disetujui supervisor QC", ok: Boolean(item.permintaan.direviewOleh) },
    { label: "Batas kedaluwarsa ditetapkan", ok: Boolean(expired) },
    { label: "Belum melewati batas kedaluwarsa", ok: Boolean(expired && expired.getTime() > Date.now()) },
    { label: "Approval release", ok: item.status === KARANTINA_STATUS.RELEASED },
  ];
};

const ReleaseBenihList = () => {
  const router = useRouter();
  const { canRelease, canReview, isPenguji } = useCurrentUser();
  // Detail pemeriksaan hanya terbuka bagi penguji yang berperan Approve Hasil.
  const bolehLihatPemeriksaan = !isPenguji || canReview;
  const { options: komoditasOptions } = useKomoditasOptions();
  const [summary, setSummary] = useState<ReleaseSummary | null>(null);
  const [selected, setSelected] = useState<KarantinaBenih | null>(null);
  const [approveTarget, setApproveTarget] = useState<KarantinaBenih | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [tab, setTab] = useState<TabKey>("daftar");

  const list = usePaginatedList<KarantinaBenih, Filters>(
    (params) => karantinaService.getList({ ...params, scope: "release" }),
    INITIAL_FILTERS
  );
  const { filters, items, loading, setFilters, resetFilters, reload } = list;

  const loadSummary = useCallback(() => {
    karantinaService
      .getReleaseSummary()
      .then((res) => setSummary(res.data))
      .catch((err) => console.error("Gagal memuat ringkasan release:", err));
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  // Pertahankan pilihan setelah daftar dimuat ulang; default ke baris teratas.
  useEffect(() => {
    if (loading) return;
    setSelected((prev) => items.find((i) => i.id === prev?.id) || items[0] || null);
  }, [items, loading]);

  const approve = async (catatan: string) => {
    if (!approveTarget) return;
    try {
      const res = await karantinaService.approveRelease(approveTarget.id, catatan || undefined);
      toast.success(res.message || "Release disetujui");
      setApproveTarget(null);
      reload();
      loadSummary();
      setRefreshKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal menyetujui release"));
    }
  };

  const statItems: StatItem[] = useMemo(
    () => [
      { title: "Menunggu Approval", value: `${summary?.menungguApproval ?? 0} Batch`, subtitle: "Siap release", icon: "ri-hourglass-line", bgColor: "bg-amber-50", textColor: "text-amber-600" },
      { title: "Released Bulan Ini", value: `${summary?.releasedBulanIni ?? 0} Batch`, subtitle: "Kode barang terbit", icon: "ri-checkbox-circle-line", bgColor: "bg-emerald-50", textColor: "text-emerald-600" },
      { title: "Total Released", value: `${summary?.released ?? 0} Batch`, subtitle: `Dari ${summary?.total ?? 0} batch lulus`, icon: "ri-inbox-unarchive-line", bgColor: "bg-lime-50", textColor: "text-lime-700" },
      { title: "Approval Tertunda", value: `${summary?.approvalTertunda ?? 0} Batch`, subtitle: `Menunggu > ${summary?.batasApprovalHari ?? 2} hari`, icon: "ri-time-line", bgColor: "bg-orange-50", textColor: "text-orange-600" },
      { title: "Expired < 30 Hari", value: `${summary?.expiredDekat ?? 0} Batch`, subtitle: "Belum di-release", icon: "ri-alarm-warning-line", bgColor: "bg-rose-50", textColor: "text-rose-600" },
    ],
    [summary]
  );

  const filterConfig: FilterSelectConfig[] = [
    { value: toOption(STATUS_OPTIONS, filters.status), onChange: (v: Option | null) => setFilters({ status: v?.value || "" }), options: STATUS_OPTIONS, placeholder: "Status Release", widthClass: "sm:w-40" },
    { value: toOption(komoditasOptions, filters.komoditas), onChange: (v: Option | null) => setFilters({ komoditas: v?.value || "" }), options: komoditasOptions, placeholder: "Komoditas", widthClass: "sm:w-36" },
  ];

  const renderRow = (item: KarantinaBenih) => {
    const isSelected = selected?.id === item.id;
    const expired = item.tanggalExpired ? new Date(item.tanggalExpired) : null;
    const expiredDekat = expired && expired.getTime() - Date.now() < 30 * HARI_MS && item.status !== KARANTINA_STATUS.RELEASED;
    return (
      <tr
        key={item.id}
        onClick={() => setSelected(item)}
        aria-selected={isSelected}
        className={`border-b border-defaultborder cursor-pointer text-xs transition-colors ${isSelected ? "bg-emerald-50/60" : "hover:bg-gray-50"}`}
      >
        <td className="p-3 font-semibold text-emerald-700 whitespace-nowrap">{item.noRelease || "-"}</td>
        <td className="p-3 whitespace-nowrap">{item.kodeBatch}</td>
        <td className="p-3 whitespace-nowrap">{item.varietas || "-"}</td>
        <td className="p-3 whitespace-nowrap">{formatNumber(item.stokFisikKg)} kg</td>
        <td className="p-3 whitespace-nowrap">{item.lokasiGudang || "-"}</td>
        <td className="p-3 whitespace-nowrap">{item.permintaan.noPengujian || "-"}</td>
        <td className="p-3">
          <QcStatusBadge status={item.hasilQc} />
        </td>
        <td className="p-3 whitespace-nowrap">
          <span className={expiredDekat ? "font-semibold text-rose-600" : ""}>{formatDate(item.tanggalExpired)}</span>
        </td>
        <td className="p-3">
          <QcStatusBadge status={item.status} />
        </td>
        <td className="p-3 whitespace-nowrap font-medium">{item.kodeBarang || "-"}</td>
        <td className="p-3" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-1.5">
            {bolehLihatPemeriksaan && <ViewIconButton onClick={() => router.push(`/qc/pemeriksaan-pengujian/${item.permintaanId}`)} />}
            {canRelease && item.status === KARANTINA_STATUS.SIAP_RELEASE && (
              <button type="button" onClick={() => setApproveTarget(item)} className={buttonClass("primary", "sm")}>
                Approve
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-4">
      <StatsWidgets items={statItems} columns={5} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-9 min-w-0 bg-white rounded-xl shadow-sm border border-gray-100">
          <QcTabs<TabKey>
            tabs={TABS}
            active={tab}
            onChange={setTab}
            embedded
            action={
              tab === "daftar" &&
              canRelease && (
                <button
                  type="button"
                  disabled={selected?.status !== KARANTINA_STATUS.SIAP_RELEASE}
                  onClick={() => selected && setApproveTarget(selected)}
                  className={buttonClass("primary", "md")}
                >
                  <i className="ri-check-line"></i> Approve Release
                </button>
              )
            }
          />
          {tab === "daftar" && (
            <div className="p-4 space-y-3">
              <SumberDataNote />
              <FilterRow
                search={filters.search || ""}
                onSearchChange={(val) => setFilters({ search: val })}
                searchPlaceholder="Cari batch, varietas, no. release, kode barang..."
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
                emptyMessage="Belum ada batch yang lulus QC."
              />
            </div>
          )}
          {tab === "riwayat" && (
            <div className="p-4">
              <RiwayatAktivitasTable scope="release" refreshKey={refreshKey} limit={RIWAYAT_LIMIT_MAX} />
            </div>
          )}
        </div>

        <div className="xl:col-span-3 space-y-4">
          <QcCard title="Ringkasan Status Release" icon="ri-pie-chart-2-line">
            <StatusDonut
              unit="Batch"
              segments={[
                { label: "Menunggu Approval", value: summary?.menungguApproval ?? 0, color: "#facc15" },
                { label: "Released", value: summary?.released ?? 0, color: "#16a34a" },
              ]}
            />
          </QcCard>

          <QcCard title={selected ? `Checklist — ${selected.kodeBatch}` : "Checklist Persyaratan"} icon="ri-list-check-3">
            {!selected ? (
              <p className="text-xs text-gray-500">Pilih batch untuk melihat persyaratan release.</p>
            ) : (
              <ul className="space-y-2">
                {checklist(selected).map((c) => (
                  <li key={c.label} className="flex items-center gap-2 text-xs text-gray-700">
                    <i className={c.ok ? "ri-checkbox-fill text-emerald-600 text-base" : "ri-checkbox-blank-line text-gray-400 text-base"}></i>
                    <span className="flex-1">{c.label}</span>
                    {!c.ok && <QcStatusBadge status="Menunggu" />}
                  </li>
                ))}
              </ul>
            )}
          </QcCard>

          <QcCard title="Peringatan Release" icon="ri-alarm-warning-line">
            <AlertList
              items={[
                { tone: "warning", count: summary?.approvalTertunda ?? 0, text: `batch menunggu approval > ${summary?.batasApprovalHari ?? 2} hari.` },
                { tone: "danger", count: summary?.expiredDekat ?? 0, text: "batch siap release mendekati batas kedaluwarsa (< 30 hari)." },
                { tone: "info", count: summary?.menungguApproval ?? 0, text: "batch siap release." },
              ]}
            />
          </QcCard>
        </div>
      </div>

      <QcReasonModal
        isOpen={approveTarget !== null}
        title="Approve Release Batch?"
        description="Batch keluar dari gudang karantina dan mendapat kode barang untuk dicatat sebagai barang masuk."
        tone="success"
        icon="ri-checkbox-circle-line"
        details={
          approveTarget && (
            <div className="space-y-1">
              <div className="flex justify-between gap-2">
                <span className="font-semibold">{approveTarget.noRelease}</span>
                <span>{approveTarget.kodeBatch}</span>
              </div>
              <div className="flex justify-between gap-2 text-gray-500">
                <span>{formatNumber(approveTarget.stokFisikKg)} kg</span>
                <span>Expired {formatDate(approveTarget.tanggalExpired)}</span>
              </div>
            </div>
          )
        }
        label="Catatan release (opsional)"
        submitText="Ya, Release"
        onClose={() => setApproveTarget(null)}
        onSubmit={approve}
      />
    </div>
  );
};

export default ReleaseBenihList;
