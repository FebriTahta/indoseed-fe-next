"use client";

import React, { useCallback, useEffect, useState } from "react";
import Pageheader from "@/shared/layouts-components/page-header/pageheader";
import QcTabs, { QcTabItem } from "../../qc/shared/QcTabs";
import { useCurrentUser } from "@/app/hooks/useCurrentUser";
import { monitoringExpiredService } from "@/app/services/monitoringExpiredService";
import { LotExpired, RingkasanExpired, StatusExpired } from "@/app/types/monitoringExpired";
import DaftarLotTab from "./components/DaftarLotTab";
import TindakLanjutTab from "./components/TindakLanjutTab";
import RiwayatTab from "./components/RiwayatTab";
import PengaturanTab from "./components/PengaturanTab";
import LotDetailModal from "./components/LotDetailModal";
import TindakLanjutFormModal from "./components/TindakLanjutFormModal";
import TindakLanjutDetailModal from "./components/TindakLanjutDetailModal";
import { TimelineExpired, useExpiredMeta, useGudangOptions } from "./components/shared";

type TabKey = "lot" | "tindak-lanjut" | "riwayat" | "pengaturan";

const TABS: QcTabItem<TabKey>[] = [
  { key: "lot", label: "Daftar Lot", icon: "ri-calendar-event-line" },
  { key: "tindak-lanjut", label: "Tindak Lanjut", icon: "ri-task-line" },
  { key: "riwayat", label: "Riwayat Penanganan", icon: "ri-history-line" },
  { key: "pengaturan", label: "Pengaturan", icon: "ri-settings-3-line" },
];

const NOTIF_STYLE: Record<string, string> = {
  Expired: "border-rose-200 bg-rose-50 text-rose-800",
  Kritis: "border-orange-200 bg-orange-50 text-orange-800",
  Peringatan: "border-amber-200 bg-amber-50 text-amber-800",
};

export default function MonitoringExpiredPage() {
  const [tab, setTab] = useState<TabKey>("lot");
  const [refreshKey, setRefreshKey] = useState(0);
  const [ringkasan, setRingkasan] = useState<RingkasanExpired | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusExpired | "">("");
  const [lotDetailId, setLotDetailId] = useState<string | null>(null);
  const [lotAjukan, setLotAjukan] = useState<LotExpired | null>(null);
  const [tindakLanjutId, setTindakLanjutId] = useState<string | null>(null);
  const { meta, kategoriOptions, tindakanOptions } = useExpiredMeta(refreshKey);
  const gudangOptions = useGudangOptions();
  const { canManageExpired, canApproveExpired, username } = useCurrentUser();

  const loadRingkasan = useCallback(() => {
    monitoringExpiredService
      .getRingkasan()
      .then((res) => setRingkasan(res.data))
      .catch((err) => console.error("Gagal memuat ringkasan Monitoring Expired:", err));
  }, []);

  useEffect(() => {
    loadRingkasan();
  }, [loadRingkasan, refreshKey]);

  /** Muat ulang ringkasan, daftar, dan detail setelah ada perubahan data. */
  const refresh = () => setRefreshKey((k) => k + 1);

  const r = ringkasan;

  const pilihStatus = (s: StatusExpired) => {
    setStatusFilter((cur) => (cur === s ? "" : s));
    setTab("lot");
  };

  return (
    <>
      <Pageheader currentpage="Monitoring Expired" activepage="Gudang & Inventory" mainpage="Monitoring Expired" />

      <div className="space-y-4">
        {r?.notifikasi.length ? (
          <div className="flex flex-col gap-2">
            {r.notifikasi.map((n) => (
              <div key={n.status} className={`flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border px-4 py-2.5 text-xs ${NOTIF_STYLE[n.status] ?? ""}`}>
                <i className={`${n.status === "Peringatan" ? "ri-notification-3-line" : "ri-error-warning-line"} text-base hidden sm:block`}></i>
                <span className="flex-1">
                  <b>{n.jumlah} lot</b>{" "}
                  {n.status === "Expired" ? "sudah expired" : n.status === "Kritis" ? "berstatus kritis" : "mendekati expired"}: {n.lot.join(", ")}
                  {n.jumlah > n.lot.length ? `, dan ${n.jumlah - n.lot.length} lainnya` : ""}
                </span>
                <button type="button" className="self-start sm:self-auto font-semibold underline underline-offset-2" onClick={() => pilihStatus(n.status)}>
                  Lihat lot
                </button>
              </div>
            ))}
          </div>
        ) : null}

        {(tab === "lot" || tab === "tindak-lanjut") && <TimelineExpired ringkasan={r} active={tab === "lot" ? statusFilter : ""} onSelect={pilihStatus} />}

        <QcTabs<TabKey> tabs={TABS} active={tab} onChange={setTab} />

        {tab === "lot" && (
          <DaftarLotTab
            kategoriOptions={kategoriOptions}
            gudangOptions={gudangOptions}
            status={statusFilter}
            onStatusChange={setStatusFilter}
            refreshKey={refreshKey}
            onLihat={(lot) => setLotDetailId(lot.id)}
            onAjukan={setLotAjukan}
            onLihatTindakLanjut={setTindakLanjutId}
          />
        )}
        {tab === "tindak-lanjut" && (
          <TindakLanjutTab
            kategoriOptions={kategoriOptions}
            gudangOptions={gudangOptions}
            tindakanOptions={tindakanOptions}
            ringkasan={r}
            refreshKey={refreshKey}
            onAjukan={setLotAjukan}
            onLihatTindakLanjut={setTindakLanjutId}
          />
        )}
        {tab === "riwayat" && <RiwayatTab gudangOptions={gudangOptions} tindakanOptions={tindakanOptions} refreshKey={refreshKey} onLihatTindakLanjut={setTindakLanjutId} />}
        {tab === "pengaturan" && <PengaturanTab meta={meta} canManage={canManageExpired} onChanged={refresh} />}
      </div>

      <LotDetailModal
        lotId={lotDetailId}
        refreshKey={refreshKey}
        onClose={() => setLotDetailId(null)}
        onAjukan={(lot) => {
          setLotDetailId(null);
          setLotAjukan(lot);
        }}
        onLihatTindakLanjut={setTindakLanjutId}
      />

      <TindakLanjutFormModal
        lot={lotAjukan}
        meta={meta}
        onClose={() => setLotAjukan(null)}
        onSaved={() => {
          setLotAjukan(null);
          refresh();
        }}
      />

      <TindakLanjutDetailModal
        tindakLanjutId={tindakLanjutId}
        meta={meta}
        canApprove={canApproveExpired}
        username={username}
        onClose={() => setTindakLanjutId(null)}
        onChanged={refresh}
      />
    </>
  );
}
