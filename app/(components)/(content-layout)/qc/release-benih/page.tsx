"use client";

import React from "react";
import Pageheader from "@/shared/layouts-components/page-header/pageheader";
import KarantinaPageHeader from "../shared/karantina/KarantinaPageHeader";
import ReleaseBenihList from "./components/ReleaseBenihList";

const ReleaseBenihPage = () => (
  <>
    <Pageheader currentpage="Release Benih" activepage="QC & LAB" mainpage="Release Benih" />
    <KarantinaPageHeader
      icon="ri-seedling-line"
      title="Release Benih"
      badge="Terintegrasi dengan Gudang & Inventory"
      description="Batch yang lulus QC menunggu approval release. Setelah disetujui, batch mendapat kode barang untuk dicatat sebagai barang masuk."
    />
    <ReleaseBenihList />
  </>
);

export default ReleaseBenihPage;
