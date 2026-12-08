"use client";

import React, { useState } from "react";
import Pageheader from "@/shared/layouts-components/page-header/pageheader";
import QcTabs, { QcTabItem } from "../../qc/shared/QcTabs";
import { useCurrentUser } from "@/app/hooks/useCurrentUser";
import PrioritasTab from "./components/PrioritasTab";
import PengaturanTab from "./components/PengaturanTab";
import { useFifoMeta, useGudangOptions } from "./components/shared";

type TabKey = "prioritas" | "pengaturan";

const TABS: QcTabItem<TabKey>[] = [
  { key: "prioritas", label: "Prioritas Pengeluaran", icon: "ri-stack-line" },
  { key: "pengaturan", label: "Pengaturan FIFO / FEFO", icon: "ri-settings-3-line" },
];

export default function FifoFefoPage() {
  const [tab, setTab] = useState<TabKey>("prioritas");
  const [metaKey, setMetaKey] = useState(0);
  const { meta, kategoriOptions } = useFifoMeta(metaKey);
  const gudangOptions = useGudangOptions();
  const { canManageFifo, canApprovePenyimpangan, username } = useCurrentUser();
  // Tab berada di bawah kartu KPI, tepat di atas daftar (sesuai desain).
  const tabs = <QcTabs<TabKey> tabs={TABS} active={tab} onChange={setTab} />;

  return (
    <>
      <Pageheader currentpage="FIFO / FEFO" activepage="Gudang & Inventory" mainpage="FIFO / FEFO" />

      {tab === "prioritas" && (
        <PrioritasTab meta={meta} kategoriOptions={kategoriOptions} gudangOptions={gudangOptions} canManage={canManageFifo} canApprove={canApprovePenyimpangan} username={username} tabs={tabs} />
      )}
      {tab === "pengaturan" && (
        <>
          {tabs}
          <PengaturanTab canManage={canManageFifo} onChanged={() => setMetaKey((k) => k + 1)} />
        </>
      )}
    </>
  );
}
