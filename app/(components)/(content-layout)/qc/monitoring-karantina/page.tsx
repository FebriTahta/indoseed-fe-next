"use client";

import React from "react";
import Pageheader from "@/shared/layouts-components/page-header/pageheader";
import KarantinaPageHeader from "../shared/karantina/KarantinaPageHeader";
import MonitoringKarantinaList from "./components/MonitoringKarantinaList";

const MonitoringKarantinaPage = () => (
  <>
    <Pageheader currentpage="Monitoring Karantina" activepage="QC & LAB" mainpage="Monitoring Karantina" />
    <KarantinaPageHeader
      icon="ri-shield-check-line"
      title="Monitoring Karantina"
      badge="Terintegrasi dengan Gudang & Inventory"
      description="Setiap benih yang diajukan pengujian otomatis masuk gudang karantina sampai keputusan QC: release atau hold / reject."
    />
    <MonitoringKarantinaList />
  </>
);

export default MonitoringKarantinaPage;
