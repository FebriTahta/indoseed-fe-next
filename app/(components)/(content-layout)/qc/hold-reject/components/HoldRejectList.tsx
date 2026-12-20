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
import BarList from "../../shared/karantina/BarList";
import AlertList from "../../shared/karantina/AlertList";
import { RIWAYAT_LIMIT_MAX, RiwayatAktivitasTable } from "../../shared/karantina/RiwayatAktivitasTable";
import { SumberDataNote } from "../../shared/karantina/KarantinaPageHeader";
import TindakLanjutModal from "./TindakLanjutModal";
import { karantinaService, TindakLanjutPayload } from "@/app/services/karantinaService";
import { pemeriksaanPengujianService } from "@/app/services/pemeriksaanPengujianService";
import { usePaginatedList } from "@/app/hooks/usePaginatedList";
import { useKomoditasOptions, useQcMeta } from "@/app/hooks/useQcReference";
import { useCurrentUser } from "@/app/hooks/useCurrentUser";
import { HoldRejectSummary, KARANTINA_STATUS, KarantinaBenih, KarantinaListParams, TINDAK_LANJUT_STATUS } from "@/app/types/qc";
import { formatDate, formatNumber, getErrorMessage } from "@/app/lib/format";

type Option = { value: string; label: string };
type Filters = Pick<KarantinaListParams, "search" | "status" | "statusTindakLanjut" | "komoditas">;
type Dialog = { type: "tindak-lanjut" | "selesai" | "retest"; item: KarantinaBenih } | null;

const INITIAL_FILTERS: Filters = { search: "", status: "", statusTindakLanjut: "", komoditas: "" };
const HEADERS = ["No. NCR", "Batch/Lot", "Varietas", "Qty", "Lokasi", "Ketidaksesuaian", "Keputusan", "Tindak Lanjut", "PIC", "Target", "Status", "Aksi"];

type TabKey = "daftar" | "riwayat";

const TABS: QcTabItem<TabKey>[] = [
  { key: "daftar", label: "Daftar Hold / Reject", icon: "ri-error-warning-line" },
  { key: "riwayat", label: "Riwayat Aktivitas Kasus", icon: "ri-history-line" },
];
const KEPUTUSAN_OPTIONS: Option[] = [KARANTINA_STATUS.HOLD, KARANTINA_STATUS.REJECT].map((v) => ({ value: v, label: v }));
const KATEGORI_BAR = ["bg-emerald-600", "bg-emerald-500", "bg-emerald-400", "bg-emerald-300", "bg-emerald-200", "bg-gray-300"];

const toOptions = (values: string[]): Option[] => values.map((v) => ({ value: v, label: v }));
const toOption = (options: Option[], value?: string) => (value ? options.find((o) => o.value === value) || { value, label: value } : null);

const lewatTarget = (item: KarantinaBenih) =>
  item.statusTindakLanjut !== TINDAK_LANJUT_STATUS.SELESAI &&
  item.targetTindakLanjut &&
  new Date(item.targetTindakLanjut) < new Date(new Date().toDateString());

const HoldRejectList = () => {
  const router = useRouter();
  const { meta } = useQcMeta();
  const { canRelease, canReview, isPenguji, username } = useCurrentUser();
  // Detail pemeriksaan hanya terbuka bagi penguji yang berperan Approve Hasil.
  const bolehLihatPemeriksaan = !isPenguji || canReview;
  const { options: komoditasOptions } = useKomoditasOptions();
  const [summary, setSummary] = useState<HoldRejectSummary | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [tab, setTab] = useState<TabKey>("daftar");

  const list = usePaginatedList<KarantinaBenih, Filters>(
    (params) => karantinaService.getList({ ...params, scope: "hold-reject" }),
    INITIAL_FILTERS
  );
  const { filters, items, loading, setFilters, resetFilters, reload } = list;

  const loadSummary = useCallback(() => {
    karantinaService
      .getHoldRejectSummary()
      .then((res) => setSummary(res.data))
      .catch((err) => console.error("Gagal memuat ringkasan hold / reject:", err));
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  /** Jalankan aksi, lalu segarkan daftar, ringkasan, dan riwayat. */
  const run = async (action: () => Promise<{ message?: string }>, success: string, failure: string) => {
    try {
      const res = await action();
      toast.success(res.message || success);
      reload();
      loadSummary();
      setRefreshKey((k) => k + 1);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, failure));
      return false;
    }
  };

  const simpanTindakLanjut = (payload: TindakLanjutPayload) =>
    run(() => karantinaService.tindakLanjut(dialog!.item.id, payload), "Tindak lanjut tersimpan", "Gagal menyimpan tindak lanjut");

  const statItems: StatItem[] = useMemo(
    () => [
      { title: "Kasus Aktif", value: `${summary?.kasusAktif ?? 0} Kasus`, subtitle: "Belum selesai", icon: "ri-stack-line", bgColor: "bg-emerald-50", textColor: "text-emerald-600" },
      { title: "Status Hold", value: `${summary?.hold ?? 0} Batch`, subtitle: "Menunggu perbaikan / retest", icon: "ri-hourglass-line", bgColor: "bg-amber-50", textColor: "text-amber-600" },
      { title: "Status Reject", value: `${summary?.reject ?? 0} Batch`, subtitle: "Disposisi", icon: "ri-close-circle-line", bgColor: "bg-rose-50", textColor: "text-rose-600" },
      { title: "Dalam Tindak Lanjut", value: `${summary?.dalamTindakLanjut ?? 0} Batch`, subtitle: `${summary?.menungguTindakLanjut ?? 0} belum ditindaklanjuti`, icon: "ri-tools-line", bgColor: "bg-blue-50", textColor: "text-blue-600" },
      { title: "Selesai Bulan Ini", value: `${summary?.selesaiBulanIni ?? 0} Kasus`, subtitle: "Kasus ditutup", icon: "ri-check-line", bgColor: "bg-lime-50", textColor: "text-lime-700" },
    ],
    [summary]
  );

  const tindakLanjutOptions = useMemo(() => toOptions(meta.tindakLanjutStatuses), [meta.tindakLanjutStatuses]);
  const filterConfig: FilterSelectConfig[] = [
    { value: toOption(KEPUTUSAN_OPTIONS, filters.status), onChange: (v: Option | null) => setFilters({ status: v?.value || "" }), options: KEPUTUSAN_OPTIONS, placeholder: "Keputusan", widthClass: "sm:w-36" },
    { value: toOption(tindakLanjutOptions, filters.statusTindakLanjut), onChange: (v: Option | null) => setFilters({ statusTindakLanjut: v?.value || "" }), options: tindakLanjutOptions, placeholder: "Status", widthClass: "sm:w-48" },
    { value: toOption(komoditasOptions, filters.komoditas), onChange: (v: Option | null) => setFilters({ komoditas: v?.value || "" }), options: komoditasOptions, placeholder: "Komoditas", widthClass: "sm:w-36" },
  ];

  const renderRow = (item: KarantinaBenih) => {
    const aktif = (item.status === KARANTINA_STATUS.HOLD || item.status === KARANTINA_STATUS.REJECT) && item.statusTindakLanjut !== TINDAK_LANJUT_STATUS.SELESAI;
    return (
      <tr key={item.id} className="border-b border-defaultborder hover:bg-gray-50 text-xs">
        <td className="p-3 font-semibold text-emerald-700 whitespace-nowrap">{item.noNcr}</td>
        <td className="p-3 whitespace-nowrap">{item.kodeBatch}</td>
        <td className="p-3 whitespace-nowrap">{item.varietas || "-"}</td>
        <td className="p-3 whitespace-nowrap">{formatNumber(item.stokFisikKg)} kg</td>
        <td className="p-3 whitespace-nowrap">{item.lokasiGudang || "-"}</td>
        <td className="p-3 min-w-[160px]">{item.ketidaksesuaian || "-"}</td>
        <td className="p-3">
          <QcStatusBadge status={item.keputusanNcr} />
        </td>
        <td className="p-3 whitespace-nowrap">{item.tindakLanjut || "-"}</td>
        <td className="p-3 whitespace-nowrap">{item.picTindakLanjut || "-"}</td>
        <td className="p-3 whitespace-nowrap">
          <span className={lewatTarget(item) ? "font-semibold text-rose-600" : ""}>{formatDate(item.targetTindakLanjut)}</span>
        </td>
        <td className="p-3">
          <QcStatusBadge status={item.statusTindakLanjut} />
        </td>
        <td className="p-3">
          <div className="flex items-center gap-1.5">
            {bolehLihatPemeriksaan && <ViewIconButton onClick={() => router.push(`/qc/pemeriksaan-pengujian/${item.permintaanId}`)} />}
            {aktif && (
              <>
                {canRelease && (
                  <button type="button" onClick={() => setDialog({ type: "tindak-lanjut", item })} className={buttonClass("outline", "sm")}>
                    Tindak Lanjut
                  </button>
                )}
                {canRelease && item.statusTindakLanjut === TINDAK_LANJUT_STATUS.PROSES && (
                  <button type="button" onClick={() => setDialog({ type: "selesai", item })} className={buttonClass("primary", "sm")}>
                    Selesai
                  </button>
                )}
                {/* Retest membuka ulang hasil pengujian → wewenang Approve Hasil. */}
                {canReview && item.keputusanNcr === KARANTINA_STATUS.HOLD && (
                  <button type="button" onClick={() => setDialog({ type: "retest", item })} className={buttonClass("warning", "sm")}>
                    Retest
                  </button>
                )}
              </>
            )}
          </div>
        </td>
      </tr>
    );
  };

  const target = dialog?.item;

  return (
    <div className="space-y-4">
      <StatsWidgets items={statItems} columns={5} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-9 min-w-0 bg-white rounded-xl shadow-sm border border-gray-100">
          <QcTabs<TabKey> tabs={TABS} active={tab} onChange={setTab} embedded />
          {tab === "daftar" && (
            <div className="p-4 space-y-3">
              <SumberDataNote />
              <FilterRow
                search={filters.search || ""}
                onSearchChange={(val) => setFilters({ search: val })}
                searchPlaceholder="Cari nomor NCR, batch, varietas..."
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
                emptyMessage="Tidak ada kasus hold / reject."
              />
            </div>
          )}
          {tab === "riwayat" && (
            <div className="p-4">
              <RiwayatAktivitasTable scope="hold-reject" refreshKey={refreshKey} limit={RIWAYAT_LIMIT_MAX} />
            </div>
          )}
        </div>

        <div className="xl:col-span-3 space-y-4">
          <QcCard title="Ringkasan Status Kasus" icon="ri-pie-chart-2-line">
            <StatusDonut
              unit="Kasus"
              segments={[
                { label: "Hold", value: summary?.hold ?? 0, color: "#facc15" },
                { label: "Reject", value: summary?.reject ?? 0, color: "#ef4444" },
                { label: "Selesai Bulan Ini", value: summary?.selesaiBulanIni ?? 0, color: "#16a34a" },
              ]}
            />
          </QcCard>

          <QcCard title="Kategori Ketidaksesuaian" icon="ri-bar-chart-horizontal-line">
            <BarList items={(summary?.kategori || []).map((k) => ({ label: k.nama, total: k.total, persen: k.persen }))} unit="Kasus" barClass={(i) => KATEGORI_BAR[i] || "bg-emerald-500"} />
          </QcCard>

          <QcCard title="Peringatan Kasus" icon="ri-alarm-warning-line">
            <AlertList
              items={[
                { tone: "danger", count: summary?.melewatiTarget ?? 0, text: "kasus melewati target penyelesaian." },
                { tone: "warning", count: summary?.menungguTindakLanjut ?? 0, text: "batch belum ada tindak lanjut." },
                { tone: "warning", count: summary?.reject ?? 0, text: "batch reject menunggu disposisi selesai." },
              ]}
            />
          </QcCard>
        </div>
      </div>

      <TindakLanjutModal
        item={dialog?.type === "tindak-lanjut" ? dialog.item : null}
        opsi={meta.tindakLanjutOpsi}
        defaultPic={username || ""}
        onClose={() => setDialog(null)}
        onSubmit={simpanTindakLanjut}
      />

      <QcReasonModal
        isOpen={dialog?.type === "selesai"}
        title="Tandai Kasus Selesai?"
        description="Kasus ditutup setelah tindak lanjut tuntas. Sertakan hasil tindak lanjutnya."
        tone="success"
        icon="ri-check-double-line"
        details={target && <span className="font-semibold">{target.noNcr} — {target.tindakLanjut}</span>}
        label="Catatan penyelesaian"
        submitText="Tandai Selesai"
        required
        onClose={() => setDialog(null)}
        onSubmit={async (catatan) => {
          if (target && (await run(() => karantinaService.selesaiKasus(target.id, catatan), "Kasus selesai", "Gagal menyelesaikan kasus"))) setDialog(null);
        }}
      />

      <QcReasonModal
        isOpen={dialog?.type === "retest"}
        title="Retest Batch?"
        description="Pengujian dibuka kembali ke penguji. Batch kembali berstatus karantina sampai hasil retest disetujui."
        tone="warning"
        icon="ri-flask-line"
        details={target && <span className="font-semibold">{target.noNcr} — {target.permintaan.noPengujian}</span>}
        label="Alasan retest"
        submitText="Ya, Retest"
        required
        onClose={() => setDialog(null)}
        onSubmit={async (alasan) => {
          if (target && (await run(() => pemeriksaanPengujianService.ujiUlang(target.permintaanId, alasan), "Batch dikembalikan untuk retest", "Gagal memproses retest"))) setDialog(null);
        }}
      />
    </div>
  );
};

export default HoldRejectList;
