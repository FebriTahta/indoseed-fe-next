"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import DataTable from "@/app/(components)/(content-layout)/shared/DataTable";
import StatsWidgets, { StatItem } from "@/app/(components)/(content-layout)/shared/StatsWidgets";
import FilterRow, { FilterSelectConfig } from "@/app/(components)/(content-layout)/shared/FilterRow";
import { ViewIconButton } from "@/app/(components)/(content-layout)/shared/ActionButtons";
import QcCard from "../../shared/QcCard";
import QcStatusBadge from "../../shared/QcStatusBadge";
import QcTabs, { QcTabItem } from "../../shared/QcTabs";
import StatusDonut from "../../shared/karantina/StatusDonut";
import BarList from "../../shared/karantina/BarList";
import AlertList from "../../shared/karantina/AlertList";
import { RIWAYAT_LIMIT_MAX, RiwayatAktivitasTable } from "../../shared/karantina/RiwayatAktivitasTable";
import { SumberDataNote } from "../../shared/karantina/KarantinaPageHeader";
import { karantinaService } from "@/app/services/karantinaService";
import { usePaginatedList } from "@/app/hooks/usePaginatedList";
import { useKomoditasOptions, useQcMeta } from "@/app/hooks/useQcReference";
import { useCurrentUser } from "@/app/hooks/useCurrentUser";
import { KarantinaBenih, KarantinaListParams, MonitoringKarantinaSummary } from "@/app/types/qc";
import { formatDate, formatNumber } from "@/app/lib/format";

type Option = { value: string; label: string };
type TabKey = "daftar" | "riwayat";

const TABS: QcTabItem<TabKey>[] = [
  { key: "daftar", label: "Daftar Batch Karantina", icon: "ri-archive-2-line" },
  { key: "riwayat", label: "Riwayat Aktivitas Karantina", icon: "ri-history-line" },
];
type Filters = Pick<KarantinaListParams, "search" | "status" | "statusPengujian" | "komoditas" | "gudangId">;

const INITIAL_FILTERS: Filters = { search: "", status: "", statusPengujian: "", komoditas: "", gudangId: "" };
const HEADERS = ["Batch/Lot", "Varietas", "Asal Benih", "Tgl Masuk", "Stok Fisik", "Berat Sampel", "Lokasi", "Lama Karantina", "No. Pengujian", "Status Pengujian", "Status Karantina", "Aksi"];
const AGING_BAR = ["bg-emerald-300", "bg-emerald-500", "bg-emerald-700", "bg-amber-400"];

const toOptions = (values: string[]): Option[] => values.map((v) => ({ value: v, label: v }));
const toOption = (options: Option[], value?: string) => (value ? options.find((o) => o.value === value) || { value, label: value } : null);

const MonitoringKarantinaList = () => {
  const router = useRouter();
  const { canReview, isPenguji } = useCurrentUser();
  // Detail pemeriksaan hanya terbuka bagi penguji yang berperan Approve Hasil.
  const bolehLihatPemeriksaan = !isPenguji || canReview;
  const { meta } = useQcMeta();
  const { options: komoditasOptions } = useKomoditasOptions();
  const [summary, setSummary] = useState<MonitoringKarantinaSummary | null>(null);
  const [tab, setTab] = useState<TabKey>("daftar");

  const list = usePaginatedList<KarantinaBenih, Filters>(
    (params) => karantinaService.getList({ ...params, scope: "monitoring" }),
    INITIAL_FILTERS
  );
  const { filters, items, loading, setFilters, resetFilters } = list;

  const loadSummary = useCallback(() => {
    karantinaService
      .getMonitoringSummary()
      .then((res) => setSummary(res.data))
      .catch((err) => console.error("Gagal memuat ringkasan karantina:", err));
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const r = summary?.ringkasan;
  const statItems: StatItem[] = useMemo(
    () => [
      { title: "Total Batch Karantina", value: `${r?.total ?? 0} Lot`, subtitle: "Seluruh lot tercatat", icon: "ri-archive-2-line", bgColor: "bg-emerald-50", textColor: "text-emerald-600" },
      { title: "Menunggu Sampling", value: `${r?.menungguSampling ?? 0} Lot`, subtitle: "Belum diterima lab", icon: "ri-test-tube-line", bgColor: "bg-amber-50", textColor: "text-amber-600" },
      { title: "Dalam Pengujian", value: `${r?.dalamPengujian ?? 0} Lot`, subtitle: "Sedang diuji lab", icon: "ri-flask-line", bgColor: "bg-blue-50", textColor: "text-blue-600" },
      { title: "Menunggu Approval", value: `${r?.menungguApproval ?? 0} Lot`, subtitle: "Review hasil & release", icon: "ri-file-list-3-line", bgColor: "bg-orange-50", textColor: "text-orange-600" },
      { title: "Released", value: `${r?.released ?? 0} Lot`, subtitle: "Keluar karantina", icon: "ri-checkbox-circle-line", bgColor: "bg-lime-50", textColor: "text-lime-700" },
      { title: "Hold / Reject", value: `${r?.holdReject ?? 0} Lot`, subtitle: "Tidak lulus QC", icon: "ri-close-circle-line", bgColor: "bg-rose-50", textColor: "text-rose-600" },
    ],
    [r]
  );

  const gudangOptions = useMemo<Option[]>(
    () => (summary?.kondisiLokasi || []).map((g) => ({ value: g.id, label: g.namaGudang })),
    [summary]
  );
  const statusPengujianOptions = useMemo(() => toOptions(meta.statuses), [meta.statuses]);
  const statusKarantinaOptions = useMemo(() => toOptions(meta.karantinaStatuses), [meta.karantinaStatuses]);

  const selectFilter = (key: keyof Omit<Filters, "search">, options: Option[], placeholder: string, widthClass: string): FilterSelectConfig => ({
    value: key === "gudangId" ? options.find((o) => o.value === filters[key]) || null : toOption(options, filters[key]),
    onChange: (val: Option | null) => setFilters({ [key]: val?.value || "" }),
    options,
    placeholder,
    widthClass,
  });

  const filterConfig: FilterSelectConfig[] = [
    selectFilter("gudangId", gudangOptions, "Lokasi Gudang", "sm:w-44"),
    selectFilter("statusPengujian", statusPengujianOptions, "Status Pengujian", "sm:w-44"),
    selectFilter("status", statusKarantinaOptions, "Status Karantina", "sm:w-40"),
    selectFilter("komoditas", komoditasOptions, "Komoditas", "sm:w-36"),
  ];

  const p = summary?.peringatan;

  const renderRow = (item: KarantinaBenih) => {
    const lamaMerah = p && item.lamaKarantina > p.batasAgingHari && !item.tanggalRelease;
    return (
      <tr key={item.id} className="border-b border-defaultborder hover:bg-gray-50 text-xs">
        <td className="p-3 font-semibold text-gray-800 whitespace-nowrap">{item.kodeBatch}</td>
        <td className="p-3 whitespace-nowrap">
          {item.varietas || "-"}
          <span className="block text-[10px] text-gray-500">{item.komoditas || "-"}</span>
        </td>
        <td className="p-3">{item.asalBenih || "-"}</td>
        <td className="p-3 whitespace-nowrap">{formatDate(item.tanggalMasuk)}</td>
        <td className="p-3 whitespace-nowrap">{formatNumber(item.stokFisikKg)} kg</td>
        <td className="p-3 whitespace-nowrap">
          {formatNumber(item.beratSampel)} {item.satuanSampel || ""}
        </td>
        <td className="p-3 whitespace-nowrap">{item.lokasiGudang || "-"}</td>
        <td className="p-3 whitespace-nowrap">
          <span className={lamaMerah ? "rounded bg-rose-50 px-1.5 py-0.5 font-semibold text-rose-700" : ""}>{item.lamaKarantina} hari</span>
        </td>
        <td className="p-3 whitespace-nowrap">{item.permintaan.noPengujian || item.permintaan.noPermintaan}</td>
        <td className="p-3">
          <QcStatusBadge status={item.permintaan.status} />
        </td>
        <td className="p-3">
          <QcStatusBadge status={item.status} />
        </td>
        <td className="p-3">
          {bolehLihatPemeriksaan && <ViewIconButton onClick={() => router.push(`/qc/pemeriksaan-pengujian/${item.permintaanId}`)} />}
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-4">
      <StatsWidgets items={statItems} columns={6} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-9 min-w-0 bg-white rounded-xl shadow-sm border border-gray-100">
          <QcTabs<TabKey> tabs={TABS} active={tab} onChange={setTab} embedded />
          {tab === "daftar" && (
            <div className="p-4 space-y-3">
              <SumberDataNote />
              <FilterRow
                search={filters.search || ""}
                onSearchChange={(val) => setFilters({ search: val })}
                searchPlaceholder="Cari batch, varietas, atau no. pengujian..."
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
                emptyMessage="Belum ada batch di gudang karantina."
              />
            </div>
          )}
          {tab === "riwayat" && (
            <div className="p-4">
              <RiwayatAktivitasTable scope="monitoring" limit={RIWAYAT_LIMIT_MAX} />
            </div>
          )}
        </div>

        <div className="xl:col-span-3 space-y-4">
          <QcCard title="Ringkasan Status Karantina" icon="ri-pie-chart-2-line">
            <StatusDonut
              unit="Lot"
              segments={[
                { label: "Menunggu Sampling", value: r?.menungguSampling ?? 0, color: "#a3e635" },
                { label: "Dalam Pengujian", value: r?.dalamPengujian ?? 0, color: "#16a34a" },
                { label: "Menunggu Approval", value: r?.menungguApproval ?? 0, color: "#facc15" },
                { label: "Released", value: r?.released ?? 0, color: "#86efac" },
                { label: "Hold / Reject", value: r?.holdReject ?? 0, color: "#ef4444" },
              ]}
            />
          </QcCard>

          <QcCard title="Aging Karantina" icon="ri-hourglass-line">
            <BarList items={summary?.aging || []} unit="Lot" barClass={(i) => AGING_BAR[i] || "bg-emerald-500"} />
          </QcCard>

          <QcCard title="Peringatan Karantina" icon="ri-alarm-warning-line">
            <AlertList
              items={[
                { tone: "danger", count: p?.melewatiBatas ?? 0, text: `batch di karantina lebih dari ${p?.batasAgingHari ?? 14} hari.` },
                { tone: "warning", count: p?.hold ?? 0, text: "batch berstatus hold." },
                { tone: "warning", count: p?.approvalTertunda ?? 0, text: `batch menunggu approval > ${p?.batasApprovalHari ?? 2} hari.` },
                { tone: "info", count: p?.sampelBelumDiambil ?? 0, text: "lot sampelnya belum diterima lab." },
              ]}
            />
          </QcCard>

          <QcCard title="Kondisi Lokasi Karantina" icon="ri-building-line">
            {!summary?.kondisiLokasi.length ? (
              <p className="text-xs text-gray-500">Belum ada gudang karantina.</p>
            ) : (
              <ul className="space-y-3">
                {summary.kondisiLokasi.map((g) => (
                  <li key={g.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 min-w-0">
                      <i className="ri-community-line text-emerald-600 text-base"></i>
                      <span className="min-w-0">
                        <span className="block font-semibold text-gray-800 truncate">{g.namaGudang}</span>
                        <span className="text-[10px] text-gray-500">{g.jumlahLot} lot aktif</span>
                      </span>
                    </span>
                    {g.kondisi ? (
                      <span className="flex items-center gap-3 whitespace-nowrap text-gray-700">
                        <span>
                          <i className="ri-temp-cold-line text-gray-400"></i> {g.kondisi.suhu ?? "-"} °C
                        </span>
                        <span>
                          <i className="ri-drop-line text-gray-400"></i> {g.kondisi.rh ?? "-"} %RH
                        </span>
                      </span>
                    ) : (
                      <span className="text-[10px] text-gray-400">Belum ada data sensor</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </QcCard>
        </div>
      </div>
    </div>
  );
};

export default MonitoringKarantinaList;
