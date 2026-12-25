import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Box,
  Boxes,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  FileText,
  FlaskConical,
  Info,
  Layers,
  Link2,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingCart,
  Sprout,
  Tag,
  Warehouse,
  X,
} from "lucide-react";
import { karantinaService } from "@/app/services/karantinaService";
import { barangMasukService } from "@/app/services/terimaBarangService";
import { KarantinaBenih } from "@/app/types/qc";
import { toast } from "react-toastify";
import ModalAddGudang, { CreatedGudangData } from "@/app/(components)/(content-layout)/gudang/shared/ModalAddGudang";
import ModalAddRak, { CreatedRakData } from "@/app/(components)/(content-layout)/gudang/shared/ModalAddRak";

interface ReferenceDocItem {
  id: string;
  noRef: string;
  tanggal: string;
  varietas: string;
  batch: string;
  lot: string;
  qtyDikirim: number;
  sisaDiterima: number;
  statusQc: string;
  statusPenerimaan: string;
  lokasiAsal: string;
  kodeBarang?: string | null;
  noPermintaan?: string | null;
  noPengujian?: string | null;
}

const STEPS = [
  { id: 1, label: "1. Kategori & Sumber" },
  { id: 2, label: "2. Dokumen Referensi" },
  { id: 3, label: "3. Verifikasi Penerimaan" },
  { id: 4, label: "4. Konfirmasi" },
];

const CATEGORIES = [
  {
    id: "Benih",
    title: "Benih",
    desc: "Hasil produksi, packing atau retur benih",
    icon: Sprout,
  },
  {
    id: "Packing",
    title: "Packing",
    desc: "Kemasan internal & customer",
    icon: Package,
  },
  {
    id: "Bahan Treatment",
    title: "Bahan Treatment",
    desc: "Bahan perlakuan benih",
    icon: FlaskConical,
  },
  {
    id: "Stok Umum",
    title: "Stok Umum",
    desc: "Kebutuhan operasional dan penunjang",
    icon: Boxes,
  },
];

const SOURCES = [
  {
    id: "Hasil Produksi",
    title: "Hasil Produksi",
    desc: "Penerimaan hasil produksi benih (curah)",
    icon: Factory,
    detailTitle: "Hasil Produksi (Benih)",
    detailDesc:
      "Menerima benih dari bagian Produksi berdasarkan dokumen serah terima hasil produksi.",
    autoData: [
      "Varietas, batch/lot dan jumlah hasil produksi",
      "Status QC (jika sudah ada)",
      "Lokasi asal (area produksi/karantina)",
      "Sisa jumlah yang belum diterima",
    ],
  },
  {
    id: "Hasil Packing",
    title: "Hasil Packing",
    desc: "Penerimaan hasil proses packing internal",
    icon: Package,
    detailTitle: "Hasil Packing (Benih)",
    detailDesc:
      "Menerima benih kemasan siap edar dari lini packing internal.",
    autoData: [
      "Varietas, ukuran kemasan, dan batch packing",
      "Status QC & label kemasan",
      "Jumlah kemasan yang dikirim",
      "Sisa jumlah yang belum diterima",
    ],
  },
  {
    id: "Pembelian Benih",
    title: "Pembelian Benih",
    desc: "Penerimaan benih dari supplier",
    icon: ShoppingCart,
    detailTitle: "Pembelian Benih",
    detailDesc: "Menerima benih dari supplier berdasarkan Purchase Order (PO).",
    autoData: [
      "Nomor PO dan data supplier",
      "Varietas, batch/lot, dan qty pesanan",
      "Dokumen pendukung (COA / Surat Jalan)",
      "Sisa qty PO yang belum dikirim",
    ],
  },
  {
    id: "Retur Penjualan",
    title: "Retur Penjualan",
    desc: "Penerimaan retur benih dari pelanggan",
    icon: RotateCcw,
    detailTitle: "Retur Penjualan",
    detailDesc: "Menerima pengembalian benih dari pelanggan untuk pemeriksaan ulang.",
    autoData: [
      "Nomor dokumen retur & nama pelanggan",
      "Varietas dan batch asal pengiriman",
      "Alasan retur & kondisi awal",
      "Qty yang diretur",
    ],
  },
  {
    id: "Transfer Antargudang",
    title: "Transfer Antargudang",
    desc: "Penerimaan benih dari gudang lain",
    icon: ArrowLeftRight,
    detailTitle: "Transfer Antargudang",
    detailDesc: "Menerima mutasi stok benih dari gudang cabang atau area lain.",
    autoData: [
      "Nomor surat jalan transfer & gudang asal",
      "Varietas, batch/lot, dan qty transfer",
      "Status mutu terakhir",
      "Sisa jumlah yang belum diterima",
    ],
  },
];

const REFERENCE_DOCS = [
  {
    noRef: "STP-2606-014",
    tanggal: "16/06/2026",
    varietas: "Melon M01",
    batch: "PRD-2606-014",
    lot: "LOT-2606-014",
    qtyDikirim: 500,
    sisaDiterima: 500,
    statusQc: "Menunggu QC",
    statusPenerimaan: "Belum Diterima",
    lokasiAsal: "Area Produksi",
  },
  {
    noRef: "STP-2606-013",
    tanggal: "15/06/2026",
    varietas: "Semangka S01",
    batch: "PRD-2606-013",
    lot: "LOT-2606-013",
    qtyDikirim: 350,
    sisaDiterima: 150,
    statusQc: "Lulus",
    statusPenerimaan: "Parsial (200,00 kg)",
    lokasiAsal: "Area Produksi",
  },
  {
    noRef: "STP-2606-012",
    tanggal: "14/06/2026",
    varietas: "Cabai C01",
    batch: "PRD-2606-012",
    lot: "LOT-2606-012",
    qtyDikirim: 120,
    sisaDiterima: 120,
    statusQc: "Lulus",
    statusPenerimaan: "Belum Diterima",
    lokasiAsal: "Area Produksi",
  },
  {
    noRef: "STP-2606-011",
    tanggal: "13/06/2026",
    varietas: "Tomat T01",
    batch: "PRD-2606-011",
    lot: "LOT-2606-011",
    qtyDikirim: 250,
    sisaDiterima: 0,
    statusQc: "Lulus",
    statusPenerimaan: "Sudah Diterima",
    lokasiAsal: "Area Produksi",
  },
  {
    noRef: "STP-2606-010",
    tanggal: "12/06/2026",
    varietas: "Melon M02",
    batch: "PRD-2606-010",
    lot: "LOT-2606-010",
    qtyDikirim: 400,
    sisaDiterima: 400,
    statusQc: "Release Packing",
    statusPenerimaan: "Belum Diterima",
    lokasiAsal: "Area Produksi",
  },
];

function QcBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    "Menunggu QC": "bg-amber-100 text-amber-800",
    Lulus: "bg-green-100 text-green-700",
    Released: "bg-emerald-100 text-emerald-800",
    "Release Packing": "bg-blue-100 text-blue-700",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${map[status] || "bg-gray-100 text-gray-700"
        }`}
    >
      {status}
    </span>
  );
}

function PenerimaanBadge({ status }: { status: string }) {
  if (status === "Sudah Diterima") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700 whitespace-nowrap">
        <Check className="h-3 w-3" />
        {status}
      </span>
    );
  }
  if (status.startsWith("Parsial")) {
    return (
      <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700 whitespace-nowrap">
        {status}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 whitespace-nowrap">
      {status}
    </span>
  );
}

export default function TerimaBarangModal({
  isOpen = true,
  onClose = () => {},
  onSuccess,
}: {
  isOpen?: boolean;
  onClose?: () => void;
  onSuccess?: () => void;
}) {
  const [step, setStep] = useState(1);

  // Step 1 state
  const [kategori, setKategori] = useState("Benih");
  const [sumber, setSumber] = useState("Hasil Produksi");

  // Step 2 state
  const [docSearch, setDocSearch] = useState("");
  const [qcFilter, setQcFilter] = useState("Semua Status");
  const [penerimaanFilter, setPenerimaanFilter] = useState("Belum Lunas");
  const [selectedRef, setSelectedRef] = useState("");
  const [releasedDocs, setReleasedDocs] = useState<ReferenceDocItem[]>([]);
  const [loadingReleasedDocs, setLoadingReleasedDocs] = useState(false);
  const [releasedDocsError, setReleasedDocsError] = useState<string | null>(null);

  // Step 3 state
  const [noBm, setNoBm] = useState("BM-2612-001");
  const [todayLabel] = useState(() =>
    new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" })
  );
  const [qtyDiterimaInput, setQtyDiterimaInput] = useState("0");
  const [kondisiFisik, setKondisiFisik] = useState("Baik");
  const [catatan, setCatatan] = useState("");
  const [gudangOptions, setGudangOptions] = useState<
    { id: string; kodeGudang: string; namaGudang: string; kategori: string }[]
  >([]);
  const [rakOptions, setRakOptions] = useState<
    { id: string; kodeRak: string; namaRak: string; gudangId: string | null }[]
  >([]);
  const [gudangId, setGudangId] = useState("");
  const [gudangTujuan, setGudangTujuan] = useState("");
  const [rakId, setRakId] = useState("");
  const [zonaRak, setZonaRak] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showAddGudangModal, setShowAddGudangModal] = useState(false);
  const [showAddRakModal, setShowAddRakModal] = useState(false);

  // Step 4 state
  const [checks, setChecks] = useState({
    fisik: true,
    sesuai: true,
    memahami: true,
  });

  const isBenih = kategori === "Benih";
  const isHasilProduksiBenih = isBenih && sumber === "Hasil Produksi";
  const effectiveSumber = isBenih ? sumber : "Pembelian (PO)";

  const formatTanggalIndo = (iso?: string | null) => {
    if (!iso) return "-";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const fetchReleasedBenih = useCallback(async (preferRef?: string) => {
    setLoadingReleasedDocs(true);
    setReleasedDocsError(null);
    try {
      const res = await barangMasukService.getReferensiRelease();
      const rows: any[] = res?.data || [];
      const mapped: ReferenceDocItem[] = rows.map((k) => ({
        id: k.id,
        noRef: k.noRef || k.noRelease || k.kodeBarang || k.batch,
        tanggal: formatTanggalIndo(k.tanggal),
        varietas: k.varietas || k.komoditas || "-",
        batch: k.batch,
        lot: k.lot || k.kodeBarang || k.noRelease || k.batch,
        qtyDikirim: Number(k.qtyDikirim || 0),
        sisaDiterima: Number(k.sisaDiterima || 0),
        statusQc: k.statusQc || "Released",
        statusPenerimaan: k.statusPenerimaan || "Belum Diterima",
        lokasiAsal: k.lokasiAsal || "Gudang Karantina QC",
        kodeBarang: k.kodeBarang,
        noPermintaan: k.noPermintaan || null,
        noPengujian: k.noPengujian || null,
      }));
      setReleasedDocs(mapped);
      const pending = mapped.filter((d) => d.sisaDiterima > 0);
      if (pending.length > 0) {
        const target =
          (preferRef ? pending.find((d) => d.noRef === preferRef) : null) || pending[0];
        setSelectedRef(target.noRef);
        setQtyDiterimaInput(String(target.sisaDiterima));
      } else {
        setSelectedRef("");
        setQtyDiterimaInput("0");
      }
    } catch (err: any) {
      console.error("Failed to fetch released benih:", err);
      setReleasedDocsError(
        err?.response?.data?.message || "Gagal memuat data Release Benih (Released)."
      );
      setReleasedDocs([]);
    } finally {
      setLoadingReleasedDocs(false);
    }
  }, []);

  // Reset form & load fresh metadata setiap modal dibuka
  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setKategori("Benih");
    setSumber("Hasil Produksi");
    setDocSearch("");
    setQcFilter("Semua Status");
    setPenerimaanFilter("Belum Lunas");
    setSelectedRef("");
    setQtyDiterimaInput("0");
    setKondisiFisik("Baik");
    setCatatan("");
    setChecks({ fisik: true, sesuai: true, memahami: true });

    Promise.all([
      barangMasukService.getNextKode().catch(() => null),
      barangMasukService.getOptions().catch(() => null),
    ]).then(([kodeRes, optRes]) => {
      if (kodeRes?.data?.noBm) {
        setNoBm(kodeRes.data.noBm);
      }
      if (optRes?.data) {
        const gList = optRes.data.gudangs || [];
        const rList = optRes.data.raks || [];
        setGudangOptions(gList);
        setRakOptions(rList);
        const defaultGudang =
          gList.find((g: any) => g.kategori === "benih") || gList[0] || null;
        if (defaultGudang) {
          setGudangId(defaultGudang.id);
          setGudangTujuan(defaultGudang.namaGudang);
          const firstRak = rList.find((r: any) => r.gudangId === defaultGudang.id);
          if (firstRak) {
            setRakId(firstRak.id);
            setZonaRak(`${firstRak.kodeRak} - ${firstRak.namaRak}`);
          } else {
            setRakId("");
            setZonaRak("");
          }
        } else {
          setGudangId("");
          setGudangTujuan("");
          setRakId("");
          setZonaRak("");
        }
      }
    });
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && isHasilProduksiBenih) {
      fetchReleasedBenih();
    }
  }, [isOpen, isHasilProduksiBenih, fetchReleasedBenih]);

  const handleSelectKategori = (catId: string) => {
    setKategori(catId);
    if (catId !== "Benih") {
      setSumber("Pembelian (PO)");
    } else if (sumber === "Pembelian (PO)") {
      setSumber("Hasil Produksi");
    }
  };

  const activeSourceObj = useMemo(() => {
    if (!isBenih) {
      return {
        id: "Pembelian (PO)",
        title: "Pembelian (PO)",
        desc: `Penerimaan ${kategori} dari supplier melalui Purchase Order (PO)`,
        icon: ShoppingCart,
        detailTitle: `Pembelian (PO) — ${kategori}`,
        detailDesc: `Untuk kategori selain Benih (${kategori}), sumber penerimaan otomatis menggunakan Purchase Order (PO) dari supplier.`,
        autoData: [
          "Nomor Purchase Order (PO) & data supplier",
          `Daftar item ${kategori}, qty pesanan & satuan`,
          "Surat jalan / faktur pengiriman supplier",
          "Sisa qty PO yang belum diterima di gudang",
        ],
      };
    }
    return SOURCES.find((s) => s.id === sumber) || SOURCES[0];
  }, [isBenih, kategori, sumber]);

  const activeSourceDocs: ReferenceDocItem[] = useMemo(() => {
    if (isHasilProduksiBenih) {
      return releasedDocs;
    }
    if (!isBenih) {
      return [];
    }
    return REFERENCE_DOCS.map((d) => ({ ...d, id: d.noRef }));
  }, [isHasilProduksiBenih, isBenih, releasedDocs]);

  const selectedDoc: ReferenceDocItem = useMemo(() => {
    return (
      activeSourceDocs.find((d) => d.noRef === selectedRef) ||
      activeSourceDocs[0] || {
        id: "-",
        noRef: isBenih ? "-" : "PO-DRAFT",
        tanggal: formatTanggalIndo(new Date().toISOString()),
        varietas: isBenih ? "-" : `${kategori} (PO)`,
        batch: "-",
        lot: "-",
        qtyDikirim: 0,
        sisaDiterima: 0,
        statusQc: isBenih ? "Released" : "Lulus",
        statusPenerimaan: "Belum Diterima",
        lokasiAsal: isBenih ? "Gudang Karantina QC" : "Supplier (PO)",
      }
    );
  }, [activeSourceDocs, selectedRef, isBenih, kategori]);

  const filteredDocs = useMemo(() => {
    return activeSourceDocs.filter((d) => {
      const q = docSearch.trim().toLowerCase();
      const matchQ =
        !q ||
        d.noRef.toLowerCase().includes(q) ||
        d.varietas.toLowerCase().includes(q) ||
        d.batch.toLowerCase().includes(q) ||
        d.lot.toLowerCase().includes(q);
      const matchQc = qcFilter === "Semua Status" || d.statusQc === qcFilter;
      const matchPen =
        penerimaanFilter === "Semua" ||
        (penerimaanFilter === "Belum Lunas" && d.sisaDiterima > 0);
      return matchQ && matchQc && matchPen;
    });
  }, [activeSourceDocs, docSearch, qcFilter, penerimaanFilter]);

  if (!isOpen) return null;

  const parsedQtyDiterima = parseFloat(qtyDiterimaInput.replace(",", ".")) || 0;
  const selisih = Math.max(0, Number((selectedDoc.sisaDiterima - parsedQtyDiterima).toFixed(2)));
  const formatIdNumber = (num: number) =>
    num.toLocaleString("id-ID", { minimumFractionDigits: num % 1 === 0 ? 0 : 1 });

  const allChecked = checks.fisik && checks.sesuai && checks.memahami;

  const raksInGudang = gudangId ? rakOptions.filter((r) => r.gudangId === gudangId) : [];

  const handleGudangCreated = async (newGudang: CreatedGudangData) => {
    setGudangOptions((prev) => {
      if (prev.some((g) => g.id === newGudang.id)) return prev;
      return [...prev, newGudang];
    });
    setGudangId(newGudang.id);
    setGudangTujuan(newGudang.namaGudang);
    const matchingRak = rakOptions.find((r) => r.gudangId === newGudang.id);
    if (matchingRak) {
      setRakId(matchingRak.id);
      setZonaRak(`${matchingRak.kodeRak} - ${matchingRak.namaRak}`);
    } else {
      setRakId("");
      setZonaRak("");
    }
    const optRes = await barangMasukService.getOptions().catch(() => null);
    if (optRes?.data) {
      setGudangOptions(optRes.data.gudangs || []);
      setRakOptions(optRes.data.raks || []);
    }
  };

  const handleRakCreated = async (newRak: CreatedRakData) => {
    setRakOptions((prev) => {
      if (prev.some((r) => r.id === newRak.id)) return prev;
      return [
        ...prev,
        {
          id: newRak.id,
          kodeRak: newRak.kodeRak,
          namaRak: newRak.namaRak,
          gudangId: newRak.gudangId,
        },
      ];
    });
    if (newRak.gudangId) {
      setGudangId(newRak.gudangId);
      const matchedGudang = gudangOptions.find((g) => g.id === newRak.gudangId);
      if (matchedGudang) {
        setGudangTujuan(matchedGudang.namaGudang);
      } else if (newRak.namaGudang) {
        setGudangTujuan(newRak.namaGudang);
      }
    }
    setRakId(newRak.id);
    setZonaRak(`${newRak.kodeRak} - ${newRak.namaRak}`);
    const optRes = await barangMasukService.getOptions().catch(() => null);
    if (optRes?.data) {
      setGudangOptions(optRes.data.gudangs || []);
      setRakOptions(optRes.data.raks || []);
    }
  };

  const defaultAddGudangKategori =
    kategori === "Packing"
      ? "packing"
      : kategori === "Bahan Treatment"
      ? "treatment"
      : kategori === "Stok Umum"
      ? "umum"
      : "benih";

  const handleCloseModal = () => {
    setStep(1);
    onClose();
  };

  const handleNextStep = () => {
    if (step === 2) {
      if (isHasilProduksiBenih && (!selectedRef || selectedDoc.sisaDiterima <= 0)) {
        toast.warning("Pilih dokumen Release Benih yang masih memiliki sisa penerimaan.");
        return;
      }
    }
    if (step === 3) {
      if (parsedQtyDiterima <= 0) {
        toast.warning("Jumlah diterima harus lebih dari 0.");
        return;
      }
      if (isHasilProduksiBenih && parsedQtyDiterima > selectedDoc.sisaDiterima) {
        toast.warning(
          `Jumlah diterima (${parsedQtyDiterima} kg) melebihi sisa dokumen (${selectedDoc.sisaDiterima} kg).`
        );
        return;
      }
      if (!gudangId) {
        toast.warning("Gudang tujuan wajib dipilih. Tambahkan gudang jika belum tersedia.");
        return;
      }
      if (!rakId) {
        toast.warning("Zona/Rak penyimpanan wajib dipilih. Tambahkan rak jika belum tersedia.");
        return;
      }
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const handleSaveTransaction = async (isDraft = false) => {
    if (!gudangId) {
      toast.warning("Gudang tujuan wajib dipilih.");
      return;
    }
    if (!rakId) {
      toast.warning("Zona/Rak penyimpanan wajib dipilih sebelum menyimpan transaksi.");
      return;
    }
    setSubmitting(true);
    try {
      const selectedRakObj = rakOptions.find((r) => r.id === rakId);
      const res = await barangMasukService.create({
        noBm,
        kategori,
        sumber: effectiveSumber,
        referensiId: isHasilProduksiBenih && selectedDoc.id !== "-" ? selectedDoc.id : null,
        noReferensi: selectedDoc.noRef,
        varietas: selectedDoc.varietas,
        namaBarang: selectedDoc.varietas !== "-" ? selectedDoc.varietas : `${kategori} (${selectedDoc.noRef})`,
        kodeBarang: selectedDoc.kodeBarang || selectedDoc.lot,
        kodeBatch: selectedDoc.batch,
        noLot: selectedDoc.lot,
        qtyDikirim: selectedDoc.qtyDikirim,
        qtyDiterima: parsedQtyDiterima,
        satuan: "kg",
        kondisiFisik,
        statusQc: selectedDoc.statusQc,
        isDraft,
        gudangId: gudangId || null,
        namaGudang: gudangTujuan,
        rakId: rakId || null,
        kodeRak: selectedRakObj?.kodeRak || zonaRak || null,
        lokasiAsal: selectedDoc.lokasiAsal,
        catatan,
      });

      toast.success(res?.message || `Transaksi ${noBm} berhasil disimpan!`);
      setStep(1);
      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Gagal menyimpan transaksi barang masuk");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-700">
              <Box className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800 leading-tight">
                Terima Barang
              </h2>
              <p className="text-xs text-slate-500">
                Buat transaksi penerimaan barang
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Stepper */}
        <div className="border-b border-gray-100 px-6 py-4">
          <div className="mx-auto flex max-w-4xl items-center justify-between">
            {STEPS.map((s, idx) => {
              const isCompleted = step > s.id;
              const isActive = step === s.id;
              return (
                <React.Fragment key={s.id}>
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-colors ${isActive
                        ? "bg-green-700 text-white"
                        : isCompleted
                          ? "bg-green-700 text-white"
                          : "border border-gray-300 bg-white text-gray-500"
                        }`}
                    >
                      {isCompleted ? <Check className="h-4 w-4" /> : s.id}
                    </div>
                    <span
                      className={`text-xs whitespace-nowrap px-2.5 py-0.5 rounded-md ${isActive
                        ? "font-semibold text-green-700 bg-green-50"
                        : isCompleted
                          ? "font-medium text-slate-700"
                          : "text-slate-500"
                        }`}
                    >
                      {s.label}
                    </span>
                  </div>

                  {idx < STEPS.length - 1 && (
                    <div
                      className={`-mt-5 h-[2px] flex-1 mx-2 ${step > s.id ? "bg-green-700" : "bg-gray-200"
                        }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* ================= STEP 1 ================= */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  1. Kategori &amp; Sumber
                </h3>
                <p className="text-xs text-slate-500">
                  Pilih kategori barang dan sumber penerimaan untuk memuat dokumen yang tersedia.
                </p>
              </div>

              {/* A. Pilih Kategori Barang */}
              <div>
                <label className="mb-2.5 block text-xs font-semibold text-slate-800">
                  A. Pilih Kategori Barang <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const active = kategori === cat.id;

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectKategori(cat.id)}
                        className={`relative flex flex-col items-center rounded-xl border p-4 text-center transition-all ${active
                          ? "border-green-700 bg-green-50/70 ring-1 ring-green-700"
                          : "border-gray-200 bg-white hover:border-gray-300"
                          }`}
                      >
                        {active && (
                          <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-green-700 text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                        <Icon className="mb-2 h-8 w-8 text-green-700" />
                        <span className="text-sm font-bold text-slate-800">
                          {cat.title}
                        </span>
                        <span className="mt-1 text-[11px] leading-snug text-slate-500">
                          {cat.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* B. Pilih Sumber Penerimaan */}
              <div>
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-800">
                    B. Pilih Sumber Penerimaan <span className="text-red-500">*</span>
                  </label>
                  {!isBenih && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                      <Info className="h-3.5 w-3.5 text-amber-600" />
                      Dinonaktifkan untuk kategori {kategori} (otomatis Pembelian PO)
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Radio list */}
                  <div className="space-y-2 lg:col-span-6">
                    {SOURCES.map((src) => {
                      const Icon = src.icon;
                      const active = isBenih && sumber === src.id;
                      const isDisabled = !isBenih;
                      return (
                        <button
                          key={src.id}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => {
                            if (!isDisabled) setSumber(src.id);
                          }}
                          className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all ${isDisabled
                            ? "cursor-not-allowed border-gray-200 bg-gray-100 opacity-60"
                            : active
                              ? "border-green-700 bg-green-50/70 ring-1 ring-green-700"
                              : "border-gray-200 bg-white hover:bg-gray-50"
                            }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${active ? "border-green-700" : "border-gray-300"
                              }`}
                          >
                            {active && (
                              <span className="h-2.5 w-2.5 rounded-full bg-green-700" />
                            )}
                          </span>
                          <Icon className={`h-5 w-5 shrink-0 ${isDisabled ? "text-slate-400" : "text-green-700"}`} />
                          <div>
                            <div className="text-xs font-bold text-slate-800">
                              {src.title}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {src.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right detail panel */}
                  <div className="rounded-xl border border-gray-200 bg-white p-4 lg:col-span-6">
                    <div className="mb-3 flex h-28 items-center justify-center rounded-lg bg-gradient-to-br from-slate-100 to-green-50 border border-gray-100">
                      <div className="flex items-center gap-4 text-green-700/80">
                        <Warehouse className="h-14 w-14" />
                        <ClipboardCheck className="h-12 w-12" />
                      </div>
                    </div>
                    <h4 className="text-sm font-bold text-slate-800">
                      {activeSourceObj.detailTitle}
                    </h4>
                    <p className="mt-1 text-xs text-slate-600">
                      {activeSourceObj.detailDesc}
                    </p>

                    <div className="mt-3 rounded-lg bg-green-50/80 p-3">
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-green-800">
                        <Info className="h-4 w-4" />
                        Data yang akan dimuat otomatis:
                      </div>
                      <ul className="space-y-1 text-xs text-slate-700">
                        {activeSourceObj.autoData.map((item, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 shrink-0 text-green-700" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 2 ================= */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Summary Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-green-50/80 px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-6">
                  <div className="flex items-center gap-2">
                    <Sprout className="h-5 w-5 text-green-700" />
                    <div>
                      <div className="text-[11px] text-slate-500">Kategori Barang</div>
                      <div className="font-bold text-slate-800">{kategori}</div>
                    </div>
                  </div>
                  <div className="h-7 w-px bg-green-200 hidden sm:block" />
                  <div className="flex items-center gap-2">
                    <Factory className="h-5 w-5 text-green-700" />
                    <div>
                      <div className="text-[11px] text-slate-500">Sumber Penerimaan</div>
                      <div className="font-bold text-slate-800">{effectiveSumber}</div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-slate-600 max-w-sm">
                  <Info className="h-4 w-4 shrink-0 text-green-700" />
                  <span>
                    {isHasilProduksiBenih
                      ? "Menampilkan referensi Release Benih dari QC yang sudah berstatus Released."
                      : !isBenih
                      ? `Penerimaan kategori ${kategori} menggunakan referensi Purchase Order (PO).`
                      : "Pilih dokumen serah terima hasil produksi yang belum diterima atau masih ada sisa jumlah yang dapat diterima."}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-800">
                  2. Dokumen Referensi
                </h3>
                <p className="text-xs text-slate-500">
                  {isHasilProduksiBenih
                    ? "Daftar referensi Release Benih yang sudah Released dari Quality Control."
                    : !isBenih
                    ? `Daftar dokumen Purchase Order (PO) untuk kategori ${kategori}.`
                    : "Daftar dokumen hasil produksi benih yang tersedia untuk diterima di gudang."}
                </p>
              </div>

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder={
                      isHasilProduksiBenih
                        ? "Cari No. Release, varietas, batch, atau kode barang..."
                        : "Cari No. STP, varietas, batch, atau lot..."
                    }
                    className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-xs focus:border-green-700 focus:outline-none"
                  />
                </div>

                <div className="relative">
                  <span className="absolute -top-2 left-2.5 bg-white px-1 text-[10px] text-gray-500">
                    Status QC
                  </span>
                  <select
                    value={qcFilter}
                    onChange={(e) => setQcFilter(e.target.value)}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-green-700 focus:outline-none"
                  >
                    <option value="Semua Status">Semua Status</option>
                    <option value="Released">Released</option>
                    <option value="Lulus">Lulus</option>
                    <option value="Menunggu QC">Menunggu QC</option>
                    <option value="Release Packing">Release Packing</option>
                  </select>
                </div>

                <div className="relative">
                  <span className="absolute -top-2 left-2.5 bg-white px-1 text-[10px] text-gray-500">
                    Status Penerimaan
                  </span>
                  <select
                    value={penerimaanFilter}
                    onChange={(e) => setPenerimaanFilter(e.target.value)}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-green-700 focus:outline-none"
                  >
                    <option value="Belum Lunas">Belum Lunas</option>
                    <option value="Semua">Semua</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDocSearch("");
                    setQcFilter("Semua Status");
                    setPenerimaanFilter("Belum Lunas");
                    if (isHasilProduksiBenih) {
                      fetchReleasedBenih();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-green-700 hover:bg-gray-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingReleasedDocs ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              </div>

              {/* Reference Table */}
              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="bg-gray-50 text-slate-700 border-b border-gray-200">
                      <th className="px-3 py-2.5 font-semibold">Pilih</th>
                      <th className="px-3 py-2.5 font-semibold">
                        {isHasilProduksiBenih ? "No. Release" : "No. Referensi (STP)"}
                      </th>
                      <th className="px-3 py-2.5 font-semibold">
                        {isHasilProduksiBenih ? "Tanggal Release" : "Tanggal Produksi"}
                      </th>
                      <th className="px-3 py-2.5 font-semibold">Varietas</th>
                      <th className="px-3 py-2.5 font-semibold">Batch Produksi</th>
                      <th className="px-3 py-2.5 font-semibold">
                        {isHasilProduksiBenih ? "Kode Barang / Lot" : "No. Lot"}
                      </th>
                      <th className="px-3 py-2.5 font-semibold">Jumlah Dikirim</th>
                      <th className="px-3 py-2.5 font-semibold">Sisa Diterima</th>
                      <th className="px-3 py-2.5 font-semibold">Status QC</th>
                      <th className="px-3 py-2.5 font-semibold">Status Penerimaan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {isHasilProduksiBenih && loadingReleasedDocs ? (
                      <tr>
                        <td colSpan={10} className="px-4 py-8 text-center text-slate-500">
                          Memuat referensi Release Benih (Released)...
                        </td>
                      </tr>
                    ) : isHasilProduksiBenih && releasedDocsError ? (
                      <tr>
                        <td colSpan={10} className="px-4 py-8 text-center text-rose-600">
                          {releasedDocsError}
                        </td>
                      </tr>
                    ) : filteredDocs.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                          {isHasilProduksiBenih
                            ? "Belum ada data Release Benih dengan status Released."
                            : !isBenih
                            ? `Belum ada dokumen Purchase Order (PO) untuk kategori ${kategori}.`
                            : "Tidak ada dokumen referensi yang sesuai filter."}
                        </td>
                      </tr>
                    ) : (
                      filteredDocs.map((doc) => {
                      const isSelected = selectedRef === doc.noRef;
                      return (
                        <tr
                          key={doc.id || doc.noRef}
                          onClick={() => {
                            setSelectedRef(doc.noRef);
                            setQtyDiterimaInput(String(doc.sisaDiterima));
                          }}
                          className={`cursor-pointer transition-colors ${isSelected ? "bg-green-50/70" : "hover:bg-slate-50"
                            }`}
                        >
                          <td className="px-3 py-2.5">
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded-full border ${isSelected ? "border-green-700" : "border-gray-300"
                                }`}
                            >
                              {isSelected && (
                                <span className="h-2 w-2 rounded-full bg-green-700" />
                              )}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                            {doc.noRef}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                            {doc.tanggal}
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                            {doc.varietas}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                            {doc.batch}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                            {doc.lot}
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                            {doc.qtyDikirim.toFixed(2).replace(".", ",")} kg
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                            {doc.sisaDiterima.toFixed(2).replace(".", ",")} kg
                          </td>
                          <td className="px-3 py-2.5">
                            <QcBadge status={doc.statusQc} />
                          </td>
                          <td className="px-3 py-2.5">
                            <PenerimaanBadge status={doc.statusPenerimaan} />
                          </td>
                        </tr>
                      );
                    }))}
                  </tbody>
                </table>
              </div>

              {/* Selected Doc Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-green-100 bg-green-50/60 px-4 py-3 text-xs">
                <div className="flex items-center gap-2.5 font-bold text-slate-800">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-100 text-green-700">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="leading-tight">
                    Detail Dokumen
                    <br />
                    Terpilih
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">No. Referensi</div>
                  <div className="font-bold text-slate-800">{selectedDoc.noRef}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Varietas</div>
                  <div className="font-bold text-slate-800">{selectedDoc.varietas}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Batch Produksi</div>
                  <div className="font-bold text-slate-800">{selectedDoc.batch}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">No. Lot</div>
                  <div className="font-bold text-slate-800">{selectedDoc.lot}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Jumlah Dikirim</div>
                  <div className="font-bold text-slate-800">
                    {selectedDoc.qtyDikirim.toFixed(2).replace(".", ",")} kg
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Sisa Diterima</div>
                  <div className="text-sm font-bold text-green-700">
                    {selectedDoc.sisaDiterima.toFixed(2).replace(".", ",")} kg
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 3 ================= */}
          {step === 3 && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* A. Informasi Dokumen */}
              <div className="rounded-xl border border-gray-200 p-4">
                <h3 className="mb-3 text-sm font-bold text-slate-800">
                  A. Informasi Dokumen
                </h3>
                <div className="divide-y divide-gray-100 text-xs">
                  <div className="flex justify-between py-2">
                    <span className="text-slate-500">No. BM</span>
                    <span className="font-semibold text-slate-800">{noBm}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-500">Tanggal</span>
                    <span className="font-semibold text-slate-800">{todayLabel}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-500">Kategori</span>
                    <span className="font-semibold text-slate-800">{kategori}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-500">Sumber</span>
                    <span className="font-semibold text-slate-800">{effectiveSumber}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-500">Referensi</span>
                    <span className="font-semibold text-slate-800">{selectedDoc.noRef}</span>
                  </div>
                </div>
              </div>

              {/* B. Informasi Barang / Batch */}
              <div className="rounded-xl border border-gray-200 p-4">
                <h3 className="mb-3 text-sm font-bold text-slate-800">
                  B. Informasi Barang / Batch
                </h3>
                <div className="divide-y divide-gray-100 text-xs">
                  <div className="flex justify-between py-2">
                    <span className="text-slate-500">Varietas</span>
                    <span className="font-semibold text-slate-800">{selectedDoc.varietas}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-500">Batch/Lot</span>
                    <span className="font-semibold text-slate-800">
                      {selectedDoc.batch} / {selectedDoc.lot}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-500">Qty Dikirim</span>
                    <span className="font-semibold text-slate-800">
                      {selectedDoc.qtyDikirim} kg
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-slate-500">Status QC</span>
                    <QcBadge status={selectedDoc.statusQc} />
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-500">Lokasi Asal</span>
                    <span className="font-semibold text-slate-800">
                      {selectedDoc.lokasiAsal}
                    </span>
                  </div>
                </div>
              </div>

              {/* C. Pemeriksaan Fisik */}
              <div className="rounded-xl border border-gray-200 p-4">
                <h3 className="mb-3 text-sm font-bold text-slate-800">
                  C. Pemeriksaan Fisik
                </h3>
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-12 items-center gap-2">
                    <label className="col-span-5 font-medium text-slate-700">
                      Jumlah diterima <span className="text-red-500">*</span>
                    </label>
                    <div className="col-span-7 flex overflow-hidden rounded-lg border border-gray-300">
                      <input
                        type="text"
                        value={qtyDiterimaInput}
                        onChange={(e) => setQtyDiterimaInput(e.target.value)}
                        className="w-full px-3 py-1.5 font-semibold text-slate-800 focus:outline-none"
                      />
                      <span className="border-l border-gray-300 bg-gray-50 px-3 py-1.5 text-slate-500">
                        kg
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2">
                    <label className="col-span-5 font-medium text-slate-700">
                      Selisih
                    </label>
                    <div className="col-span-7 flex overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                      <input
                        type="text"
                        readOnly
                        value={formatIdNumber(selisih)}
                        className="w-full bg-transparent px-3 py-1.5 font-medium text-slate-700 focus:outline-none"
                      />
                      <span className="border-l border-gray-200 bg-gray-100 px-3 py-1.5 text-slate-500">
                        kg
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2">
                    <label className="col-span-5 font-medium text-slate-700">
                      Kondisi fisik <span className="text-red-500">*</span>
                    </label>
                    <div className="col-span-7 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setKondisiFisik("Baik")}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-1.5 font-medium ${kondisiFisik === "Baik"
                          ? "border-green-700 bg-green-50 text-green-800"
                          : "border-gray-300 bg-white text-slate-600"
                          }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Baik
                      </button>
                      <button
                        type="button"
                        onClick={() => setKondisiFisik("Tidak sesuai")}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-1.5 font-medium ${kondisiFisik === "Tidak sesuai"
                          ? "border-red-600 bg-red-50 text-red-700"
                          : "border-gray-300 bg-white text-slate-600"
                          }`}
                      >
                        Tidak sesuai
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-medium text-slate-700">
                      Catatan penerimaan
                    </label>
                    <textarea
                      rows={3}
                      value={catatan}
                      onChange={(e) => setCatatan(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 p-2.5 text-xs text-slate-700 focus:border-green-700 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* D. Lokasi Penyimpanan & Dampak Inventory */}
              <div className="space-y-4">
                <div className="rounded-xl border border-gray-200 p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-800">
                      D. Lokasi Penyimpanan
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowAddGudangModal(true)}
                        className="inline-flex items-center gap-1 rounded-md border border-green-700 bg-white px-2 py-1 text-[11px] font-semibold text-green-700 hover:bg-green-50"
                      >
                        <Plus className="h-3 w-3" />
                        Add Gudang
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddRakModal(true)}
                        className="inline-flex items-center gap-1 rounded-md bg-green-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-green-800"
                      >
                        <Plus className="h-3 w-3" />
                        Add Rak
                      </button>
                    </div>
                  </div>
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-12 items-center gap-2">
                      <label className="col-span-4 font-medium text-slate-700">
                        Gudang tujuan <span className="text-red-500">*</span>
                      </label>
                      <div className="col-span-8 flex items-center gap-1.5">
                        <select
                          value={gudangId}
                          onChange={(e) => {
                            const val = e.target.value;
                            const found = gudangOptions.find((g) => g.id === val);
                            if (found) {
                              setGudangId(found.id);
                              setGudangTujuan(found.namaGudang);
                              const firstRak = rakOptions.find((r) => r.gudangId === found.id);
                              setRakId(firstRak?.id || "");
                              setZonaRak(firstRak ? `${firstRak.kodeRak} - ${firstRak.namaRak}` : "");
                            } else {
                              setGudangId("");
                              setGudangTujuan("");
                              setRakId("");
                              setZonaRak("");
                            }
                          }}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-slate-800 focus:border-green-700 focus:outline-none"
                        >
                          <option value="">-- Pilih Gudang Tujuan --</option>
                          {gudangOptions.map((g) => (
                            <option key={g.id} value={g.id}>
                              [{g.kodeGudang}] {g.namaGudang}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setShowAddGudangModal(true)}
                          title="Tambah Gudang Baru"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-green-700 bg-green-50 text-green-700 hover:bg-green-100"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-12 items-center gap-2">
                      <label className="col-span-4 font-medium text-slate-700">
                        Zona/Rak <span className="text-red-500">*</span>
                      </label>
                      <div className="col-span-8 flex items-center gap-1.5">
                        <select
                          value={rakId}
                          onChange={(e) => {
                            const val = e.target.value;
                            const found = rakOptions.find((r) => r.id === val);
                            if (found) {
                              setRakId(found.id);
                              setZonaRak(`${found.kodeRak} - ${found.namaRak}`);
                            } else {
                              setRakId("");
                              setZonaRak("");
                            }
                          }}
                          className={`w-full rounded-lg border px-3 py-1.5 text-slate-800 focus:border-green-700 focus:outline-none ${
                            !rakId
                              ? "border-amber-400 bg-amber-50/40"
                              : "border-gray-300 bg-white"
                          }`}
                        >
                          <option value="">
                            {!gudangId
                              ? "-- Pilih gudang terlebih dahulu --"
                              : raksInGudang.length === 0
                              ? "-- Belum ada rak di gudang ini --"
                              : "-- Pilih Zona/Rak Penyimpanan --"}
                          </option>
                          {raksInGudang.map((r) => (
                            <option key={r.id} value={r.id}>
                              [{r.kodeRak}] {r.namaRak}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setShowAddRakModal(true)}
                          title="Tambah Rak Baru"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-green-700 bg-green-50 text-green-700 hover:bg-green-100"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {gudangOptions.length === 0 && (
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                        <span>Belum ada data gudang aktif. Silakan tambah gudang terlebih dahulu.</span>
                        <button
                          type="button"
                          onClick={() => setShowAddGudangModal(true)}
                          className="shrink-0 rounded-md bg-amber-600 px-2.5 py-1 font-semibold text-white hover:bg-amber-700"
                        >
                          + Tambah Gudang
                        </button>
                      </div>
                    )}

                    {gudangId && raksInGudang.length === 0 && (
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                        <span>Gudang ini belum memiliki rak. Barang masuk wajib memilih rak.</span>
                        <button
                          type="button"
                          onClick={() => setShowAddRakModal(true)}
                          className="shrink-0 rounded-md bg-green-700 px-2.5 py-1 font-semibold text-white hover:bg-green-800"
                        >
                          + Tambah Rak
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Dampak ke Inventory */}
                <div className="rounded-xl border border-green-100 bg-green-50/50 p-4">
                  <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-green-800">
                    <Layers className="h-4 w-4" />
                    Dampak ke Inventory
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Stok masuk karantina</span>
                      <span className="font-bold text-slate-800">
                        {formatIdNumber(parsedQtyDiterima)} kg
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Stok tersedia</span>
                      <span className="font-bold text-slate-800">0 kg</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Status mutu</span>
                      <QcBadge status={selectedDoc.statusQc} />
                    </div>
                  </div>
                  <div className="mt-3 flex items-start gap-2 rounded-lg bg-green-100/70 p-2.5 text-[11px] text-slate-700">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
                    <span>
                      Stok akan diblokir (tidak dapat digunakan/didistribusikan) sampai hasil QC dinyatakan lulus.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 4 ================= */}
          {step === 4 && (
            <div className="space-y-4">
              {/* Top Info Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-green-50/80 px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-6">
                  <div className="flex items-center gap-2">
                    <Sprout className="h-5 w-5 text-green-700" />
                    <div>
                      <div className="text-[11px] text-slate-500">Kategori Barang</div>
                      <div className="font-bold text-slate-800">{kategori}</div>
                    </div>
                  </div>
                  <div className="h-7 w-px bg-green-200 hidden sm:block" />
                  <div className="flex items-center gap-2">
                    <Factory className="h-5 w-5 text-green-700" />
                    <div>
                      <div className="text-[11px] text-slate-500">Sumber Penerimaan</div>
                      <div className="font-bold text-slate-800">{effectiveSumber}</div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-slate-600 max-w-md">
                  <Info className="h-4 w-4 shrink-0 text-green-700" />
                  <span>
                    Konfirmasi transaksi penerimaan barang. Pastikan seluruh data sudah benar sebelum diposting ke sistem.
                  </span>
                </div>
              </div>

              {/* A. Ringkasan Dokumen */}
              <div>
                <h3 className="mb-2 text-xs font-bold text-slate-800">
                  A. Ringkasan Dokumen
                </h3>
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-gray-200 p-3.5 text-xs sm:grid-cols-5">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-slate-500" />
                    <div>
                      <div className="text-[11px] text-slate-500">No. BM</div>
                      <div className="font-bold text-slate-800">{noBm}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-slate-500" />
                    <div>
                      <div className="text-[11px] text-slate-500">Tanggal</div>
                      <div className="font-bold text-slate-800">{todayLabel}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-slate-500" />
                    <div>
                      <div className="text-[11px] text-slate-500">Kategori</div>
                      <div className="font-bold text-slate-800">{kategori}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Factory className="h-4 w-4 text-slate-500" />
                    <div>
                      <div className="text-[11px] text-slate-500">Sumber</div>
                      <div className="font-bold text-slate-800">{effectiveSumber}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-slate-500" />
                    <div>
                      <div className="text-[11px] text-slate-500">Referensi</div>
                      <div className="font-bold text-slate-800">{selectedDoc.noRef}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* B. Ringkasan Barang / Batch */}
              <div>
                <h3 className="mb-2 text-xs font-bold text-slate-800">
                  B. Ringkasan Barang / Batch
                </h3>
                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-slate-600 border-b border-gray-200">
                        <th className="px-3.5 py-2 font-semibold">Varietas</th>
                        <th className="px-3.5 py-2 font-semibold">Batch/Lot</th>
                        <th className="px-3.5 py-2 font-semibold">Qty Dikirim</th>
                        <th className="px-3.5 py-2 font-semibold">Qty Diterima</th>
                        <th className="px-3.5 py-2 font-semibold">Selisih</th>
                        <th className="px-3.5 py-2 font-semibold">Status QC</th>
                        <th className="px-3.5 py-2 font-semibold">Lokasi Asal</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="font-semibold text-slate-800">
                        <td className="px-3.5 py-2.5">{selectedDoc.varietas}</td>
                        <td className="px-3.5 py-2.5">
                          {selectedDoc.batch} / {selectedDoc.lot}
                        </td>
                        <td className="px-3.5 py-2.5">{selectedDoc.qtyDikirim} kg</td>
                        <td className="px-3.5 py-2.5">
                          {formatIdNumber(parsedQtyDiterima)} kg
                        </td>
                        <td className="px-3.5 py-2.5">{formatIdNumber(selisih)} kg</td>
                        <td className="px-3.5 py-2.5">
                          <QcBadge status={selectedDoc.statusQc} />
                        </td>
                        <td className="px-3.5 py-2.5">{selectedDoc.lokasiAsal}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Lower 2-Column Section */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Left: C & E */}
                <div className="space-y-3 lg:col-span-5">
                  <div>
                    <h3 className="mb-2 text-xs font-bold text-slate-800">
                      C. Lokasi Penyimpanan
                    </h3>
                    <div className="grid grid-cols-2 gap-3 rounded-xl border border-gray-200 p-3.5 text-xs">
                      <div className="flex items-center gap-2">
                        <Warehouse className="h-5 w-5 text-slate-500" />
                        <div>
                          <div className="text-[11px] text-slate-500">Gudang Tujuan</div>
                          <div className="font-bold text-slate-800">{gudangTujuan}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-5 w-5 text-slate-500" />
                        <div>
                          <div className="text-[11px] text-slate-500">Zona/Rak</div>
                          <div className="font-bold text-slate-800">{zonaRak}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-bold text-slate-800">
                      E. Catatan Penerimaan
                    </h3>
                    <div className="rounded-xl border border-gray-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                      {catatan || "-"}
                    </div>
                  </div>

                  {selisih > 0 && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>
                        Selisih {formatIdNumber(selisih)} kg dicatat sebagai sampel QC dan tidak masuk stok tersedia.
                      </span>
                    </div>
                  )}
                </div>

                {/* Right: D & F */}
                <div className="space-y-3 lg:col-span-7">
                  <div className="rounded-xl border border-green-100 bg-green-50/50 p-4">
                    <div className="mb-3 flex items-center gap-2 text-xs font-bold text-green-800">
                      <Layers className="h-4 w-4" />
                      D. Dampak ke Inventory
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <div className="text-[11px] text-slate-500">
                          Stok Masuk Karantina
                        </div>
                        <div className="mt-0.5 text-base font-bold text-green-700">
                          {formatIdNumber(parsedQtyDiterima)} kg
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Stok Tersedia</div>
                        <div className="mt-0.5 text-base font-bold text-slate-700">
                          0 kg
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Status Mutu</div>
                        <div className="mt-1">
                          <QcBadge status={selectedDoc.statusQc} />
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-start gap-2 rounded-lg bg-green-100/70 p-2.5 text-[11px] text-slate-700">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
                      <span>
                        Stok akan diblokir dan tidak dapat digunakan atau didistribusikan sampai mendapatkan persetujuan QC.
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 p-4">
                    <div className="mb-2.5 flex items-center gap-2 text-xs font-bold text-slate-800">
                      <ClipboardCheck className="h-4 w-4 text-green-700" />
                      F. Checklist Konfirmasi
                    </div>
                    <div className="space-y-2 text-xs text-slate-700">
                      <label className="flex cursor-pointer items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checks.fisik}
                          onChange={(e) =>
                            setChecks({ ...checks, fisik: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-gray-300 accent-green-700"
                        />
                        <span>Saya telah melakukan pemeriksaan fisik barang.</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checks.sesuai}
                          onChange={(e) =>
                            setChecks({ ...checks, sesuai: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-gray-300 accent-green-700"
                        />
                        <span>Data penerimaan dan lokasi penyimpanan sudah sesuai.</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checks.memahami}
                          onChange={(e) =>
                            setChecks({ ...checks, memahami: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-gray-300 accent-green-700"
                        />
                        <span>Saya memahami stok akan masuk status Menunggu QC.</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-white px-6 py-3.5">
          <div>
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-gray-50"
              >
                <ArrowLeft className="h-4 w-4" />
                {step === 2 ? "Kembali ke Kategori & Sumber" : "Kembali"}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCloseModal}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-gray-50"
            >
              Batal
            </button>

            {step >= 3 && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSaveTransaction(true)}
                className="rounded-lg border border-green-700 bg-white px-4 py-2 text-xs font-medium text-green-700 hover:bg-green-50 disabled:opacity-50"
              >
                Simpan Draft
              </button>
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="inline-flex items-center gap-1.5 rounded-lg bg-green-700 px-4 py-2 text-xs font-medium text-white hover:bg-green-800"
              >
                {step === 1 && "Lanjut ke Dokumen Referensi"}
                {step === 2 && "Lanjut ke Verifikasi Penerimaan"}
                {step === 3 && "Lanjut Konfirmasi"}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!allChecked || submitting}
                onClick={() => handleSaveTransaction(false)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-white ${allChecked && !submitting
                  ? "bg-green-700 hover:bg-green-800"
                  : "cursor-not-allowed bg-green-700/50"
                  }`}
              >
                {submitting ? "Memposting..." : "Konfirmasi & Posting"}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Pop-up Modal Add Gudang & Add Rak */}
      <ModalAddGudang
        isOpen={showAddGudangModal}
        onClose={() => setShowAddGudangModal(false)}
        onSuccess={handleGudangCreated}
        existingGudangs={gudangOptions}
        defaultKategori={defaultAddGudangKategori}
      />

      <ModalAddRak
        isOpen={showAddRakModal}
        onClose={() => setShowAddRakModal(false)}
        onSuccess={handleRakCreated}
        gudangOptions={gudangOptions}
        defaultGudangId={gudangId}
        existingRaks={rakOptions}
        onRequestAddGudang={() => setShowAddGudangModal(true)}
      />
    </div>
  );
}