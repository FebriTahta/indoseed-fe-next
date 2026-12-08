"use client";

import React from "react";
import Pageheader from "@/shared/layouts-components/page-header/pageheader";
import KarantinaPageHeader from "../shared/karantina/KarantinaPageHeader";
import HoldRejectList from "./components/HoldRejectList";

const HoldRejectPage = () => (
  <>
    <Pageheader currentpage="Hold / Reject" activepage="QC & LAB" mainpage="Hold / Reject" />
    <KarantinaPageHeader
      icon="ri-error-warning-line"
      title="Hold / Reject"
      badge="Pengendalian Produk Tidak Sesuai"
      description="Batch yang tidak lulus QC tetap di gudang karantina dan ditangani sebagai kasus NCR: hold untuk perbaikan / retest, atau reject untuk disposisi."
    />
    <HoldRejectList />
  </>
);

export default HoldRejectPage;
