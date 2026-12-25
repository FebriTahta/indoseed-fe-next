"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Calendar,
  Check,
  ChevronLeft,
  ClipboardList,
  Clock,
  Info,
  Layers,
  LayoutGrid,
  Pencil,
  Plus,
  Save,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import stokOpnameService from '@/app/services/stokOpnameService';
import {
  LotCandidate,
  OpnameGudangOption,
  OpnamePeranOption,
  OpnamePersonelOption,
  OpnameRakOption,
} from '@/app/types/stokOpname';
import ModalAddGudang, {
  CreatedGudangData,
} from '@/app/(components)/(content-layout)/gudang/shared/ModalAddGudang';
import ModalAddRak, {
  CreatedRakData,
} from '@/app/(components)/(content-layout)/gudang/shared/ModalAddRak';

const STEPS = [
  { id: 1, label: 'Informasi Opname' },
  { id: 2, label: 'Ruang Lingkup (Rak)' },
  { id: 3, label: 'Petugas & Pengawas' },
  { id: 4, label: 'Konfirmasi' },
];

function ItemStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    Released: 'bg-emerald-100 text-emerald-700',
    Karantina: 'bg-amber-100 text-amber-700',
    Hold: 'bg-rose-100 text-rose-700',
    Reject: 'bg-rose-100 text-rose-700',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium ${
        map[status] || 'bg-gray-100 text-gray-700'
      }`}
    >
      {status}
    </span>
  );
}

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

const nowCutOffStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(
    2,
    '0'
  )}`;
};

export default function TambahStockOpnamePage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingLots, setLoadingLots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showAddGudangModal, setShowAddGudangModal] = useState(false);
  const [showAddRakModal, setShowAddRakModal] = useState(false);

  // Master Options
  const [gudangs, setGudangs] = useState<OpnameGudangOption[]>([]);
  const [raks, setRaks] = useState<OpnameRakOption[]>([]);
  const [perans, setPerans] = useState<OpnamePeranOption[]>([]);
  const [personels, setPersonels] = useState<OpnamePersonelOption[]>([]);

  // Step 1: Informasi Opname
  const [noOpname, setNoOpname] = useState('SO-2612-001');
  const [jenisOpname, setJenisOpname] = useState('Berkala (Bulanan)');
  const [tanggalPelaksanaan, setTanggalPelaksanaan] = useState(todayStr());
  const [gudangId, setGudangId] = useState('');
  const [rakId, setRakId] = useState('');
  const [kategoriBarang, setKategoriBarang] = useState('Semua Kategori');
  const [metodeHitung, setMetodeHitung] = useState('Blind Count (Tanpa melihat stok sistem)');
  const [cutOff, setCutOff] = useState(nowCutOffStr());
  const [keterangan, setKeterangan] = useState(
    'Pelaksanaan stock opname per rak untuk verifikasi kesesuaian stok fisik dan sistem.'
  );

  // Step 2: Ruang Lingkup (Per Rak)
  const [metodePilihItem, setMetodePilihItem] = useState('Berdasarkan stok aktif');
  const [rentangData, setRentangData] = useState('Semua lot aktif');
  const [includeGudangLots, setIncludeGudangLots] = useState(false);
  const [itemSearch, setItemSearch] = useState('');
  const [itemStatusFilter, setItemStatusFilter] = useState('Semua Status');
  const [lotCandidates, setLotCandidates] = useState<LotCandidate[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [fisikInputs, setFisikInputs] = useState<Record<string, string>>({});

  // Step 3: Petugas & Pengawas Opname (Filter Peran Terlebih Dahulu)
  const [pengawasPeranFilter, setPengawasPeranFilter] = useState<string>('ALL');
  const [pengawasId, setPengawasId] = useState<string>('');

  const [pjPeranFilter, setPjPeranFilter] = useState<string>('ALL');
  const [penanggungJawabId, setPenanggungJawabId] = useState<string>('');

  const [ketuaPeranFilter, setKetuaPeranFilter] = useState<string>('ALL');
  const [ketuaTimId, setKetuaTimId] = useState<string>('');

  const [qcPeranFilter, setQcPeranFilter] = useState<string>('ALL');
  const [perwakilanQcId, setPerwakilanQcId] = useState<string>('');

  const [hitungPeranFilter, setHitungPeranFilter] = useState<string>('ALL');
  const [petugasHitung1Id, setPetugasHitung1Id] = useState<string>('');
  const [petugasHitung2Id, setPetugasHitung2Id] = useState<string>('');

  const [observerPeranFilter, setObserverPeranFilter] = useState<string>('ALL');
  const [observerId, setObserverId] = useState<string>('');

  const [jamMulai, setJamMulai] = useState('08:00');
  const [jamSelesai, setJamSelesai] = useState('16:00');

  // Helper to filter personels by peran
  const filterPersonelsByPeran = useCallback(
    (peranIdOrAll: string) => {
      if (!peranIdOrAll || peranIdOrAll === 'ALL') return personels;
      const targetPeran = perans.find((p) => p.id === peranIdOrAll);
      return personels.filter(
        (pj) =>
          pj.peranId === peranIdOrAll ||
          (targetPeran && pj.peran?.toLowerCase() === targetPeran.namaPeran.toLowerCase())
      );
    },
    [personels, perans]
  );

  const pengawasOptions = useMemo(
    () => filterPersonelsByPeran(pengawasPeranFilter),
    [filterPersonelsByPeran, pengawasPeranFilter]
  );
  const pjOptions = useMemo(
    () => filterPersonelsByPeran(pjPeranFilter),
    [filterPersonelsByPeran, pjPeranFilter]
  );
  const ketuaOptions = useMemo(
    () => filterPersonelsByPeran(ketuaPeranFilter),
    [filterPersonelsByPeran, ketuaPeranFilter]
  );
  const qcOptions = useMemo(
    () => filterPersonelsByPeran(qcPeranFilter),
    [filterPersonelsByPeran, qcPeranFilter]
  );
  const hitungOptions = useMemo(
    () => filterPersonelsByPeran(hitungPeranFilter),
    [filterPersonelsByPeran, hitungPeranFilter]
  );
  const observerOptions = useMemo(
    () => filterPersonelsByPeran(observerPeranFilter),
    [filterPersonelsByPeran, observerPeranFilter]
  );

  // Load initial options & next kode
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      setLoadingOptions(true);
      try {
        const [optRes, kodeRes] = await Promise.all([
          stokOpnameService.getOptions(),
          stokOpnameService.getNextKode(),
        ]);
        if (!mounted) return;

        if (kodeRes?.data?.noOpname) {
          setNoOpname(kodeRes.data.noOpname);
        }

        const opt = optRes.data;
        setGudangs(opt.gudangs || []);
        setRaks(opt.raks || []);
        setPerans(opt.perans || []);
        setPersonels(opt.personels || []);

        // Default select first warehouse with active racks
        const rakList = opt.raks || [];
        const gudangList = opt.gudangs || [];
        const firstGudangWithRak =
          gudangList.find((g) => rakList.some((r) => r.gudangId === g.id)) || gudangList[0];

        if (firstGudangWithRak) {
          setGudangId(firstGudangWithRak.id);
          const firstRak = rakList.find((r) => r.gudangId === firstGudangWithRak.id);
          if (firstRak) {
            setRakId(firstRak.id);
          }
        }

        // Smart defaults for roles & personnel
        const peranList = opt.perans || [];
        const pjList = opt.personels || [];

        const peranPengawas =
          peranList.find((p) => p.namaPeran.toLowerCase().includes('pengawas')) ||
          peranList.find((p) => p.namaPeran.toLowerCase().includes('penanggung jawab')) ||
          peranList[0];

        if (peranPengawas) {
          setPengawasPeranFilter(peranPengawas.id);
          const matchPj = pjList.find(
            (pj) =>
              pj.peranId === peranPengawas.id ||
              pj.peran?.toLowerCase() === peranPengawas.namaPeran.toLowerCase()
          );
          if (matchPj) setPengawasId(matchPj.id);
        } else if (pjList[0]) {
          setPengawasId(pjList[0].id);
        }

        const kpPeran = peranList.find((p) => p.namaPeran.toLowerCase().includes('kepala'));
        if (kpPeran) {
          setPjPeranFilter(kpPeran.id);
          const matchKp = pjList.find((pj) => pj.peranId === kpPeran.id);
          if (matchKp) setPenanggungJawabId(matchKp.id);
        } else if (pjList[0]) {
          setPenanggungJawabId(pjList[0].id);
        }

        const qcPeran = peranList.find((p) => p.namaPeran.toLowerCase().includes('qc'));
        if (qcPeran) {
          setQcPeranFilter(qcPeran.id);
          const matchQc = pjList.find((pj) => pj.peranId === qcPeran.id);
          if (matchQc) setPerwakilanQcId(matchQc.id);
        }

        if (pjList[0]) setKetuaTimId(pjList[0].id);
        if (pjList[1]) setPetugasHitung1Id(pjList[1].id);
        if (pjList[2]) setPetugasHitung2Id(pjList[2].id);
      } catch (err: any) {
        console.error('Error initializing opname options:', err);
        toast.error('Gagal memuat master Gudang, Rak, dan Peran');
      } finally {
        if (mounted) setLoadingOptions(false);
      }
    };
    init();
    return () => {
      mounted = false;
    };
  }, []);

  // Raks filtered by selected Gudang
  const raksInSelectedGudang = useMemo(() => {
    if (!gudangId) return [];
    return raks.filter((r) => r.gudangId === gudangId);
  }, [raks, gudangId]);

  const handleGudangCreated = async (newGudang: CreatedGudangData) => {
    setGudangs((prev) => {
      if (prev.some((g) => g.id === newGudang.id)) return prev;
      return [
        ...prev,
        {
          ...newGudang,
          _count: { raks: 0, stokLot: 0 },
        },
      ];
    });
    setGudangId(newGudang.id);
    const matchingRaks = raks.filter((r) => r.gudangId === newGudang.id);
    setRakId(matchingRaks[0]?.id || '');

    const optRes = await stokOpnameService.getOptions().catch(() => null);
    if (optRes?.data) {
      setGudangs(optRes.data.gudangs || []);
      setRaks(optRes.data.raks || []);
    }
  };

  const handleRakCreated = async (newRak: CreatedRakData) => {
    const newOption: OpnameRakOption = {
      id: newRak.id,
      kodeRak: newRak.kodeRak,
      namaRak: newRak.namaRak,
      gudangId: newRak.gudangId,
      kodeGudang: newRak.kodeGudang || null,
      namaGudang: newRak.namaGudang || null,
      kategori: newRak.kategori,
      kapasitas: newRak.kapasitas ?? 1000,
      baris: newRak.baris ?? 'A',
      kolom: newRak.kolom ?? '1',
      level: newRak.level ?? '1',
      status: newRak.status,
      _count: { stokLots: 0 },
    };
    setRaks((prev) => {
      if (prev.some((r) => r.id === newRak.id)) return prev;
      return [...prev, newOption];
    });
    if (newRak.gudangId) {
      setGudangId(newRak.gudangId);
    }
    setRakId(newRak.id);

    const optRes = await stokOpnameService.getOptions().catch(() => null);
    if (optRes?.data) {
      setGudangs(optRes.data.gudangs || []);
      setRaks(optRes.data.raks || []);
    }
  };

  const selectedGudang = useMemo(
    () => gudangs.find((g) => g.id === gudangId) || null,
    [gudangs, gudangId]
  );

  const selectedRak = useMemo(
    () => raks.find((r) => r.id === rakId) || null,
    [raks, rakId]
  );

  // When gudangId changes, make sure rakId belongs to that gudang
  const handleGudangChange = (newGudangId: string) => {
    setGudangId(newGudangId);
    const matchingRaks = raks.filter((r) => r.gudangId === newGudangId);
    setRakId(matchingRaks[0]?.id || '');
  };

  // Load lot candidates whenever gudangId / rakId / kategori / rentangData / includeGudangLots changes
  useEffect(() => {
    if (!gudangId || !rakId) {
      setLotCandidates([]);
      setSelectedIds([]);
      return;
    }
    let mounted = true;
    const fetchLots = async () => {
      setLoadingLots(true);
      try {
        const res = await stokOpnameService.getLotCandidates({
          gudangId,
          rakId,
          kategori: kategoriBarang,
          rentangData,
          includeGudangLots,
        });
        if (!mounted) return;
        const lots = res.data || [];
        setLotCandidates(lots);
        setSelectedIds(lots.map((l) => l.id));
      } catch (err) {
        console.error('Failed to fetch lot candidates for rak:', err);
      } finally {
        if (mounted) setLoadingLots(false);
      }
    };
    fetchLots();
    return () => {
      mounted = false;
    };
  }, [gudangId, rakId, kategoriBarang, rentangData, includeGudangLots]);

  // Filtered lots in Step 2 table
  const filteredItems = useMemo(() => {
    return lotCandidates.filter((item) => {
      const q = itemSearch.trim().toLowerCase();
      const matchQ =
        !q ||
        item.namaBarang.toLowerCase().includes(q) ||
        (item.varietas || '').toLowerCase().includes(q) ||
        item.noLot.toLowerCase().includes(q) ||
        item.kodeBarang.toLowerCase().includes(q) ||
        (item.kodeRak || '').toLowerCase().includes(q);
      const matchStatus =
        itemStatusFilter === 'Semua Status' || item.statusQc === itemStatusFilter;
      return matchQ && matchStatus;
    });
  }, [lotCandidates, itemSearch, itemStatusFilter]);

  const selectedItemsList = useMemo(
    () => lotCandidates.filter((l) => selectedIds.includes(l.id)),
    [lotCandidates, selectedIds]
  );

  const allSelected =
    filteredItems.length > 0 && filteredItems.every((item) => selectedIds.includes(item.id));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredItems.map((i) => i.id));
    }
  };

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const isBlindCount = metodeHitung.toLowerCase().includes('blind');

  const formatAngka = (num: number) =>
    num.toLocaleString('id-ID', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    });

  const getPersonelObj = (id: string) => personels.find((p) => p.id === id) || null;
  const getPeranObj = (id: string) => perans.find((p) => p.id === id) || null;

  const validateBeforeNext = (currentStep: number): boolean => {
    if (currentStep === 1) {
      if (!gudangId) {
        toast.warning('Silakan pilih Gudang terlebih dahulu');
        return false;
      }
      if (!rakId) {
        toast.warning('Silakan pilih Rak pada gudang tersebut untuk dilakukan stock opname per rak');
        return false;
      }
    }
    if (currentStep === 2) {
      if (!gudangId) {
        toast.warning('Silakan pilih Gudang terlebih dahulu');
        return false;
      }
      if (!rakId) {
        toast.warning('Silakan pilih Rak pada gudang tersebut untuk dilakukan stock opname per rak');
        return false;
      }
      if (selectedItemsList.length === 0) {
        toast.warning('Minimal pilih 1 item / lot pada rak untuk diopname');
        return false;
      }
    }
    if (currentStep === 3) {
      if (!pengawasId) {
        toast.warning('Silakan pilih Pengawas Opname (pilih Peran lalu pilih Personel)');
        return false;
      }
      if (!penanggungJawabId) {
        toast.warning('Silakan pilih Penanggung Jawab Opname');
        return false;
      }
    }
    return true;
  };

  const handleNextStep = () => {
    if (validateBeforeNext(step)) {
      setStep((s) => Math.min(4, s + 1));
    }
  };

  const handleSubmitOpname = async (status: 'Draft' | 'Dalam Proses') => {
    if (!gudangId || !rakId) {
      toast.error('Gudang dan Rak wajib dipilih');
      return;
    }
    if (selectedItemsList.length === 0) {
      toast.error('Minimal 1 item/lot harus dipilih');
      return;
    }
    if (status !== 'Draft' && !pengawasId) {
      toast.error('Pengawas Opname wajib dipilih pada Step 3');
      setStep(3);
      return;
    }

    setSubmitting(true);
    try {
      const pengawasObj = getPersonelObj(pengawasId);
      const pengawasPeranObj =
        pengawasPeranFilter !== 'ALL'
          ? getPeranObj(pengawasPeranFilter)
          : pengawasObj?.peranRef || null;

      const pjObj = getPersonelObj(penanggungJawabId);
      const pjPeranObj =
        pjPeranFilter !== 'ALL' ? getPeranObj(pjPeranFilter) : pjObj?.peranRef || null;

      const payload = {
        noOpname,
        tanggal: tanggalPelaksanaan,
        cutOff,
        jenisOpname,
        gudangId,
        rakId,
        kategoriBarang,
        metodeHitung: isBlindCount ? 'Blind Count' : 'Open Count',
        metodePilihItem,
        rentangData,
        keterangan,
        status,

        pengawasPeranId: pengawasPeranObj?.id || pengawasObj?.peranId || null,
        pengawasPeranNama: pengawasPeranObj?.namaPeran || pengawasObj?.peran || null,
        pengawasId: pengawasId || null,
        pengawasNama: pengawasObj?.nama || null,

        penanggungJawabPeranId: pjPeranObj?.id || pjObj?.peranId || null,
        penanggungJawabPeranNama: pjPeranObj?.namaPeran || pjObj?.peran || null,
        penanggungJawabId: penanggungJawabId || null,
        penanggungJawabNama: pjObj?.nama || null,

        ketuaTimId: ketuaTimId || null,
        ketuaTimNama: getPersonelObj(ketuaTimId)?.nama || null,
        perwakilanQcId: perwakilanQcId || null,
        perwakilanQcNama: getPersonelObj(perwakilanQcId)?.nama || null,
        petugasHitung1Id: petugasHitung1Id || null,
        petugasHitung1Nama: getPersonelObj(petugasHitung1Id)?.nama || null,
        petugasHitung2Id: petugasHitung2Id || null,
        petugasHitung2Nama: getPersonelObj(petugasHitung2Id)?.nama || null,
        observerId: observerId || null,
        observerNama: getPersonelObj(observerId)?.nama || null,
        jamMulai,
        jamSelesai,

        items: selectedItemsList.map((it) => {
          const rawFisik = fisikInputs[it.id];
          const parsedFisik =
            rawFisik !== undefined && rawFisik.trim() !== ''
              ? parseFloat(rawFisik.replace(',', '.'))
              : null;
          return {
            stokLotId: it.id,
            rakId: rakId,
            kodeRak: selectedRak?.kodeRak || it.kodeRak || null,
            namaRak: selectedRak?.namaRak || it.namaRak || null,
            kodeBarang: it.kodeBarang,
            namaBarang: it.namaBarang,
            varietas: it.varietas || null,
            kategori: it.kategori,
            noLot: it.noLot,
            satuan: it.satuan,
            statusQc: it.statusQc,
            stokSistem: it.stokSisa,
            stokFisik: parsedFisik !== null && !isNaN(parsedFisik) ? parsedFisik : null,
            sudahDihitung: parsedFisik !== null && !isNaN(parsedFisik),
          };
        }),
      };

      const res = await stokOpnameService.create(payload);
      toast.success(res.message || `Stock Opname ${noOpname} berhasil dibuat!`);
      setTimeout(() => {
        router.push('/gudang/stok-opname');
      }, 600);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal menyimpan stock opname');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 text-slate-800">
      <ToastContainer position="top-right" autoClose={3000} />

      <div className="mx-auto overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push('/gudang/stok-opname')}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Tambah Stock Opname Per Rak</h1>
              <p className="text-xs text-slate-500">
                Terhubung langsung dengan Master Gudang, Master Rak, Master Peran, dan Stok Lot.
              </p>
            </div>
          </div>
          {selectedRak && (
            <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
              <Layers className="h-3.5 w-3.5" />
              Target Rak: {selectedRak.kodeRak} — {selectedRak.namaRak}
            </div>
          )}
        </div>

        {/* Stepper */}
        <div className="border-b border-gray-100 px-6 py-5">
          <div className="mx-auto flex max-w-4xl items-center justify-between">
            {STEPS.map((s, idx) => {
              const isCompleted = step > s.id;
              const isActive = step === s.id;
              return (
                <React.Fragment key={s.id}>
                  <div
                    className="flex cursor-pointer flex-col items-center gap-2"
                    onClick={() => {
                      if (s.id < step) setStep(s.id);
                    }}
                  >
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                        isActive || isCompleted
                          ? 'bg-[#0d6832] text-white'
                          : 'border border-gray-300 bg-white text-slate-500'
                      }`}
                    >
                      {isCompleted ? <Check className="h-4 w-4" /> : s.id}
                    </div>
                    <span
                      className={`text-xs whitespace-nowrap ${
                        isActive
                          ? 'font-bold text-emerald-800'
                          : isCompleted
                          ? 'font-medium text-emerald-800'
                          : 'text-slate-500'
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>

                  {idx < STEPS.length - 1 && (
                    <div
                      className={`-mt-6 mx-3 h-[2px] flex-1 ${
                        step > s.id ? 'bg-[#0d6832]' : 'bg-gray-200'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Main Content */}
        <div className="p-6">
          {loadingOptions ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Memuat data Gudang, Rak, Master Peran, dan Personel...
            </div>
          ) : (
            <>
              {/* ================= STEP 1: INFORMASI OPNAME ================= */}
              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Informasi Opname</h2>
                    <p className="text-xs text-slate-500">
                      Pilih gudang dan rak spesifik yang akan dilakukan stock opname.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Nomor Stock Opname <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={`${noOpname} (Otomatis)`}
                        className="w-full rounded-lg border border-gray-200 bg-slate-100 px-3.5 py-2 text-xs font-medium text-slate-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Jenis Stock Opname <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={jenisOpname}
                        onChange={(e) => setJenisOpname(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                      >
                        <option value="Berkala (Bulanan)">Berkala (Bulanan)</option>
                        <option value="Cycle Count">Cycle Count (Per Rak)</option>
                        <option value="Khusus">Khusus / Audit Mendadak</option>
                      </select>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label className="block text-xs font-semibold text-slate-700">
                          Gudang <span className="text-red-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowAddGudangModal(true)}
                          className="inline-flex items-center gap-1 rounded-md border border-emerald-700 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
                        >
                          <Plus className="h-3 w-3" />
                          Add Gudang
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={gudangId}
                          onChange={(e) => handleGudangChange(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                        >
                          <option value="">
                            {gudangs.length === 0
                              ? '-- Belum ada gudang, tambahkan gudang --'
                              : 'Pilih Gudang'}
                          </option>
                          {gudangs.map((g) => (
                            <option key={g.id} value={g.id}>
                              [{g.kodeGudang}] {g.namaGudang}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setShowAddGudangModal(true)}
                          title="Tambah Gudang Baru"
                          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border border-emerald-700 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      {gudangs.length === 0 && (
                        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-900">
                          <span>Belum ada data gudang aktif.</span>
                          <button
                            type="button"
                            onClick={() => setShowAddGudangModal(true)}
                            className="font-semibold text-emerald-700 hover:underline"
                          >
                            + Tambah Gudang
                          </button>
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label className="block text-xs font-semibold text-slate-700">
                          Rak Penyimpanan (Target Opname Per Rak) <span className="text-red-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowAddRakModal(true)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#0d6832] px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-emerald-900"
                        >
                          <Plus className="h-3 w-3" />
                          Add Rak
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={rakId}
                          onChange={(e) => setRakId(e.target.value)}
                          className={`w-full rounded-lg border px-3.5 py-2 text-xs font-semibold text-slate-800 focus:border-emerald-700 focus:outline-none ${
                            !rakId
                              ? 'border-amber-400 bg-amber-50/40'
                              : 'border-emerald-300 bg-emerald-50/30'
                          }`}
                        >
                          {!gudangId ? (
                            <option value="">Pilih gudang terlebih dahulu</option>
                          ) : raksInSelectedGudang.length === 0 ? (
                            <option value="">Belum ada rak terdaftar di gudang ini</option>
                          ) : (
                            <>
                              <option value="">-- Pilih Rak Penyimpanan --</option>
                              {raksInSelectedGudang.map((r) => (
                                <option key={r.id} value={r.id}>
                                  [{r.kodeRak}] {r.namaRak} (Pos {r.baris || 'A'}-{r.kolom || '1'}-
                                  {r.level || '1'}) — {r._count?.stokLots ?? 0} lot
                                </option>
                              ))}
                            </>
                          )}
                        </select>
                        <button
                          type="button"
                          onClick={() => setShowAddRakModal(true)}
                          title="Tambah Rak Baru"
                          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border border-emerald-700 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      {gudangId && raksInSelectedGudang.length === 0 && (
                        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-900">
                          <span>Gudang ini belum memiliki rak. Stock opname wajib memilih rak.</span>
                          <button
                            type="button"
                            onClick={() => setShowAddRakModal(true)}
                            className="shrink-0 rounded bg-[#0d6832] px-2 py-0.5 font-semibold text-white hover:bg-emerald-900"
                          >
                            + Tambah Rak
                          </button>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Tanggal Pelaksanaan <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="date"
                          value={tanggalPelaksanaan}
                          onChange={(e) => setTanggalPelaksanaan(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Kategori Barang
                      </label>
                      <select
                        value={kategoriBarang}
                        onChange={(e) => setKategoriBarang(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                      >
                        <option value="Semua Kategori">Semua Kategori</option>
                        <option value="Benih">Benih</option>
                        <option value="Packing">Packing</option>
                        <option value="Bahan Treatment">Bahan Treatment</option>
                        <option value="Stok Umum">Stok Umum</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Metode Penghitungan <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={metodeHitung}
                        onChange={(e) => setMetodeHitung(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                      >
                        <option value="Blind Count (Tanpa melihat stok sistem)">
                          Blind Count (Tanpa melihat stok sistem)
                        </option>
                        <option value="Open Count (Dengan melihat stok sistem)">
                          Open Count (Dengan melihat stok sistem)
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Periode Data Stok (Cut Off) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="datetime-local"
                        value={cutOff}
                        onChange={(e) => setCutOff(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Tujuan / Keterangan
                    </label>
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={keterangan}
                      onChange={(e) => setKeterangan(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 p-3 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                    />
                    <div className="mt-1 text-right text-[11px] text-slate-400">
                      {keterangan.length} / 500
                    </div>
                  </div>
                </div>
              )}

              {/* ================= STEP 2: RUANG LINGKUP (PER RAK) ================= */}
              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Ruang Lingkup Stock Opname (Per Rak)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Menampilkan lot persediaan yang tersimpan pada rak{' '}
                      <strong>
                        {selectedRak?.kodeRak} — {selectedRak?.namaRak}
                      </strong>
                      .
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label className="block text-xs font-semibold text-slate-700">
                          Gudang <span className="text-red-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowAddGudangModal(true)}
                          className="text-[11px] font-semibold text-emerald-700 hover:underline"
                        >
                          + Add Gudang
                        </button>
                      </div>
                      <select
                        value={gudangId}
                        onChange={(e) => handleGudangChange(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                      >
                        <option value="">Pilih Gudang</option>
                        {gudangs.map((g) => (
                          <option key={g.id} value={g.id}>
                            [{g.kodeGudang}] {g.namaGudang}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label className="block text-xs font-semibold text-slate-700">
                          Rak Target <span className="text-red-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowAddRakModal(true)}
                          className="text-[11px] font-semibold text-emerald-700 hover:underline"
                        >
                          + Add Rak
                        </button>
                      </div>
                      <select
                        value={rakId}
                        onChange={(e) => setRakId(e.target.value)}
                        className={`w-full rounded-lg border px-3 py-2 text-xs font-semibold text-slate-800 ${
                          !rakId
                            ? 'border-amber-400 bg-amber-50/40'
                            : 'border-emerald-300 bg-emerald-50/30'
                        }`}
                      >
                        {!gudangId ? (
                          <option value="">Pilih gudang terlebih dahulu</option>
                        ) : raksInSelectedGudang.length === 0 ? (
                          <option value="">Belum ada rak di gudang ini</option>
                        ) : (
                          <>
                            <option value="">-- Pilih Rak Target --</option>
                            {raksInSelectedGudang.map((r) => (
                              <option key={r.id} value={r.id}>
                                [{r.kodeRak}] {r.namaRak} ({r._count?.stokLots ?? 0} lot)
                              </option>
                            ))}
                          </>
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Rentang Data
                      </label>
                      <select
                        value={rentangData}
                        onChange={(e) => setRentangData(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                      >
                        <option value="Semua lot aktif">Semua lot aktif di rak</option>
                        <option value="Lot hampir kadaluarsa">Lot hampir kadaluarsa (&le; 90 hari)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900">
                    <div className="flex items-center gap-2">
                      <Info className="h-4 w-4 shrink-0 text-sky-600" />
                      <span>
                        {isBlindCount
                          ? 'Mode Blind Count: stok sistem disembunyikan. Anda dapat mengisi stok fisik sekarang atau nanti setelah opname dibuat.'
                          : 'Mode Open Count: Anda dapat langsung mengisi stok fisik atau menyimpannya terlebih dahulu.'}
                      </span>
                    </div>
                    <label className="flex cursor-pointer items-center gap-1.5 font-medium text-sky-900">
                      <input
                        type="checkbox"
                        checked={includeGudangLots}
                        onChange={(e) => setIncludeGudangLots(e.target.checked)}
                        className="h-3.5 w-3.5 rounded accent-emerald-700"
                      />
                      Sertakan lot gudang yang belum masuk rak
                    </label>
                  </div>

                  {/* Table Header & Filters */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <h3 className="text-sm font-bold text-slate-800">
                      Daftar Item pada Rak ({filteredItems.length} lot ditemukan)
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          value={itemSearch}
                          onChange={(e) => setItemSearch(e.target.value)}
                          placeholder="Cari barang, varietas, no. lot..."
                          className="rounded-lg border border-gray-300 py-1.5 pl-8 pr-3 text-xs focus:border-emerald-700 focus:outline-none"
                        />
                      </div>
                      <select
                        value={itemStatusFilter}
                        onChange={(e) => setItemStatusFilter(e.target.value)}
                        className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                      >
                        <option value="Semua Status">Semua Status QC</option>
                        <option value="Released">Released</option>
                        <option value="Karantina">Karantina</option>
                        <option value="Hold">Hold</option>
                      </select>
                    </div>
                  </div>

                  {/* Item Table */}
                  <div className="overflow-x-auto rounded-xl border border-gray-200">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-gray-200 bg-slate-50 text-slate-700">
                          <th className="px-3 py-2.5 font-semibold">
                            <label className="flex cursor-pointer items-center gap-2">
                              <input
                                type="checkbox"
                                checked={allSelected}
                                onChange={toggleAll}
                                className="h-4 w-4 rounded accent-emerald-700"
                              />
                              <span>Pilih</span>
                            </label>
                          </th>
                          <th className="px-3 py-2.5 font-semibold">Barang / Varietas</th>
                          <th className="px-3 py-2.5 font-semibold">No. Lot</th>
                          <th className="px-3 py-2.5 font-semibold">Rak</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Stok Sistem</th>
                          <th className="px-3 py-2.5 text-center font-semibold">
                            Stok Fisik (Opsional)
                          </th>
                          <th className="px-3 py-2.5 font-semibold">Satuan</th>
                          <th className="px-3 py-2.5 text-center font-semibold">Status QC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {loadingLots ? (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-slate-400">
                              Memuat item stok di rak...
                            </td>
                          </tr>
                        ) : filteredItems.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-slate-400">
                              Tidak ada lot persediaan pada rak {selectedRak?.kodeRak || 'ini'}.
                              Centang &quot;Sertakan lot gudang yang belum masuk rak&quot; di atas atau pilih rak lain.
                            </td>
                          </tr>
                        ) : (
                          filteredItems.map((item) => {
                            const checked = selectedIds.includes(item.id);
                            return (
                              <tr key={item.id} className="hover:bg-slate-50">
                                <td className="px-3 py-2.5">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleItem(item.id)}
                                    className="h-4 w-4 rounded accent-emerald-700"
                                  />
                                </td>
                                <td className="px-3 py-2.5">
                                  <div className="font-semibold text-slate-800">{item.namaBarang}</div>
                                  <div className="text-[11px] text-slate-500">
                                    {item.kodeBarang}
                                    {item.varietas ? ` • ${item.varietas}` : ''}
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 font-medium text-slate-700">{item.noLot}</td>
                                <td className="px-3 py-2.5 text-slate-600">
                                  {item.kodeRak || selectedRak?.kodeRak || 'Belum di rak'}
                                </td>
                                <td className="px-3 py-2.5 text-right font-semibold text-slate-800">
                                  {isBlindCount ? (
                                    <span className="italic text-slate-400">Tersembunyi (Blind)</span>
                                  ) : (
                                    formatAngka(item.stokSisa)
                                  )}
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <input
                                    type="number"
                                    step="any"
                                    min="0"
                                    value={fisikInputs[item.id] ?? ''}
                                    onChange={(e) =>
                                      setFisikInputs((prev) => ({
                                        ...prev,
                                        [item.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Isi nanti / angka"
                                    className="w-28 rounded-md border border-gray-300 px-2.5 py-1 text-right text-xs font-medium text-slate-800 focus:border-emerald-700 focus:outline-none"
                                  />
                                </td>
                                <td className="px-3 py-2.5 text-slate-600">{item.satuan}</td>
                                <td className="px-3 py-2.5 text-center">
                                  <ItemStatusBadge status={item.statusQc} />
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Summary Strip */}
                  <div className="grid grid-cols-1 gap-3 rounded-xl bg-emerald-50/80 px-5 py-3 text-xs sm:grid-cols-3">
                    <div className="flex items-center gap-2.5">
                      <Box className="h-5 w-5 text-emerald-700" />
                      <span className="text-slate-600">Total lot terpilih:</span>
                      <span className="text-sm font-bold text-emerald-800">
                        {selectedItemsList.length} lot
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Layers className="h-5 w-5 text-emerald-700" />
                      <span className="text-slate-600">Rak diperiksa:</span>
                      <span className="text-sm font-bold text-emerald-800">
                        {selectedRak?.kodeRak || '-'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <LayoutGrid className="h-5 w-5 text-emerald-700" />
                      <span className="text-slate-600">Gudang:</span>
                      <span className="truncate text-sm font-bold text-emerald-800">
                        {selectedGudang?.namaGudang || '-'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= STEP 3: PETUGAS & PENGAWAS OPNAME ================= */}
              {step === 3 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Petugas & Pengawas Stock Opname
                    </h2>
                    <p className="text-xs text-slate-500">
                      Filter berdasarkan <strong>Master Peran</strong> terlebih dahulu, lalu pilih personel yang sesuai dari daftar{' '}
                      <strong>Personel &amp; Tanggung Jawab</strong>.
                    </p>
                  </div>

                  {/* Highlighted Box: Pengawas Opname (Filter Peran -> Pilih Pengawas) */}
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                      <ShieldCheck className="h-4 w-4 text-emerald-700" />
                      Pengawas Opname (Wajib — Pilih Peran Terlebih Dahulu)
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          1. Filter Peran Pengawas <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={pengawasPeranFilter}
                          onChange={(e) => {
                            const newPeran = e.target.value;
                            setPengawasPeranFilter(newPeran);
                            const filtered = filterPersonelsByPeran(newPeran);
                            setPengawasId(filtered[0]?.id || '');
                          }}
                          className="w-full rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-emerald-700 focus:outline-none"
                        >
                          <option value="ALL">Semua Peran</option>
                          {perans.map((p) => (
                            <option key={p.id} value={p.id}>
                              [{p.kodePeran}] {p.namaPeran} ({p._count?.penanggungJawabs ?? 0} personel)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          2. Pilih Personel Pengawas <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={pengawasId}
                          onChange={(e) => setPengawasId(e.target.value)}
                          className="w-full rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-emerald-700 focus:outline-none"
                        >
                          {pengawasOptions.length === 0 ? (
                            <option value="">Tidak ada personel pada peran ini</option>
                          ) : (
                            pengawasOptions.map((pj) => (
                              <option key={pj.id} value={pj.id}>
                                {pj.nama} — [{pj.peranRef?.namaPeran || pj.peran}] ({pj.areaModul || '-'})
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Highlighted Box: Penanggung Jawab (Filter Peran -> Pilih Personel) */}
                  <div className="rounded-xl border border-gray-200 bg-slate-50/60 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                      <UserCheck className="h-4 w-4 text-emerald-700" />
                      Penanggung Jawab Opname (Filter Peran → Personel)
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          1. Filter Peran Penanggung Jawab
                        </label>
                        <select
                          value={pjPeranFilter}
                          onChange={(e) => {
                            const newPeran = e.target.value;
                            setPjPeranFilter(newPeran);
                            const filtered = filterPersonelsByPeran(newPeran);
                            setPenanggungJawabId(filtered[0]?.id || '');
                          }}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                        >
                          <option value="ALL">Semua Peran</option>
                          {perans.map((p) => (
                            <option key={p.id} value={p.id}>
                              [{p.kodePeran}] {p.namaPeran}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          2. Pilih Penanggung Jawab <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={penanggungJawabId}
                          onChange={(e) => setPenanggungJawabId(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                        >
                          {pjOptions.length === 0 ? (
                            <option value="">Tidak ada personel pada peran ini</option>
                          ) : (
                            pjOptions.map((pj) => (
                              <option key={pj.id} value={pj.id}>
                                {pj.nama} — [{pj.peranRef?.namaPeran || pj.peran}]
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Tim Pelaksana & Jadwal */}
                  <div className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2">
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700">Ketua Tim Opname</label>
                        <select
                          value={ketuaPeranFilter}
                          onChange={(e) => {
                            setKetuaPeranFilter(e.target.value);
                            const f = filterPersonelsByPeran(e.target.value);
                            setKetuaTimId(f[0]?.id || '');
                          }}
                          className="rounded border border-gray-200 bg-slate-50 px-2 py-0.5 text-[10px] text-slate-600"
                        >
                          <option value="ALL">Filter Peran: Semua</option>
                          {perans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.namaPeran}
                            </option>
                          ))}
                        </select>
                      </div>
                      <select
                        value={ketuaTimId}
                        onChange={(e) => setKetuaTimId(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                      >
                        <option value="">Pilih Ketua Tim</option>
                        {ketuaOptions.map((pj) => (
                          <option key={pj.id} value={pj.id}>
                            {pj.nama} ({pj.peranRef?.namaPeran || pj.peran})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700">Perwakilan QC</label>
                        <select
                          value={qcPeranFilter}
                          onChange={(e) => {
                            setQcPeranFilter(e.target.value);
                            const f = filterPersonelsByPeran(e.target.value);
                            setPerwakilanQcId(f[0]?.id || '');
                          }}
                          className="rounded border border-gray-200 bg-slate-50 px-2 py-0.5 text-[10px] text-slate-600"
                        >
                          <option value="ALL">Filter Peran: Semua</option>
                          {perans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.namaPeran}
                            </option>
                          ))}
                        </select>
                      </div>
                      <select
                        value={perwakilanQcId}
                        onChange={(e) => setPerwakilanQcId(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                      >
                        <option value="">Pilih Perwakilan QC (opsional)</option>
                        {qcOptions.map((pj) => (
                          <option key={pj.id} value={pj.id}>
                            {pj.nama} ({pj.peranRef?.namaPeran || pj.peran})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700">Petugas Hitung 1</label>
                        <select
                          value={hitungPeranFilter}
                          onChange={(e) => setHitungPeranFilter(e.target.value)}
                          className="rounded border border-gray-200 bg-slate-50 px-2 py-0.5 text-[10px] text-slate-600"
                        >
                          <option value="ALL">Filter Peran Hitung: Semua</option>
                          {perans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.namaPeran}
                            </option>
                          ))}
                        </select>
                      </div>
                      <select
                        value={petugasHitung1Id}
                        onChange={(e) => setPetugasHitung1Id(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                      >
                        <option value="">Pilih Petugas Hitung 1</option>
                        {hitungOptions.map((pj) => (
                          <option key={pj.id} value={pj.id}>
                            {pj.nama} ({pj.peranRef?.namaPeran || pj.peran})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Petugas Hitung 2
                      </label>
                      <select
                        value={petugasHitung2Id}
                        onChange={(e) => setPetugasHitung2Id(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-800"
                      >
                        <option value="">Pilih Petugas Hitung 2 (opsional)</option>
                        {hitungOptions.map((pj) => (
                          <option key={pj.id} value={pj.id}>
                            {pj.nama} ({pj.peranRef?.namaPeran || pj.peran})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700">
                          Observer / Auditor Internal
                        </label>
                        <select
                          value={observerPeranFilter}
                          onChange={(e) => setObserverPeranFilter(e.target.value)}
                          className="rounded border border-gray-200 bg-slate-50 px-2 py-0.5 text-[10px] text-slate-600"
                        >
                          <option value="ALL">Filter Peran: Semua</option>
                          {perans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.namaPeran}
                            </option>
                          ))}
                        </select>
                      </div>
                      <select
                        value={observerId}
                        onChange={(e) => setObserverId(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-slate-600"
                      >
                        <option value="">Pilih observer / auditor (opsional)</option>
                        {observerOptions.map((pj) => (
                          <option key={pj.id} value={pj.id}>
                            {pj.nama} ({pj.peranRef?.namaPeran || pj.peran})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Jam Mulai
                        </label>
                        <div className="relative">
                          <input
                            type="time"
                            value={jamMulai}
                            onChange={(e) => setJamMulai(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs text-slate-800"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Jam Selesai Estimasi
                        </label>
                        <div className="relative">
                          <input
                            type="time"
                            value={jamSelesai}
                            onChange={(e) => setJamSelesai(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs text-slate-800"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-800">
                    <Info className="h-4 w-4 shrink-0 text-sky-600" />
                    <span>
                      Pemisahan tugas disarankan: petugas hitung tidak merangkap sebagai pengawas / approver hasil opname.
                    </span>
                  </div>

                  {/* Ringkasan Tim Opname */}
                  <div>
                    <h3 className="mb-2 text-sm font-bold text-slate-800">Ringkasan Tim Opname</h3>
                    <div className="overflow-x-auto rounded-xl border border-gray-200">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-gray-200 bg-slate-50 text-slate-700">
                            <th className="px-3.5 py-2.5 font-semibold">Jabatan Opname</th>
                            <th className="px-3.5 py-2.5 font-semibold">Nama Personel</th>
                            <th className="px-3.5 py-2.5 font-semibold">Peran (Master Peran)</th>
                            <th className="px-3.5 py-2.5 font-semibold">Tugas</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-slate-700">
                          <tr className="bg-emerald-50/30">
                            <td className="px-3.5 py-2.5 font-bold text-emerald-900">Pengawas Opname</td>
                            <td className="px-3.5 py-2.5 font-semibold">
                              {getPersonelObj(pengawasId)?.nama || '-'}
                            </td>
                            <td className="px-3.5 py-2.5">
                              {getPersonelObj(pengawasId)?.peranRef?.namaPeran ||
                                getPersonelObj(pengawasId)?.peran ||
                                '-'}
                            </td>
                            <td className="px-3.5 py-2.5">
                              Supervisi, verifikasi selisih, dan approval penyesuaian stok rak.
                            </td>
                          </tr>
                          <tr>
                            <td className="px-3.5 py-2.5 font-medium">Penanggung Jawab</td>
                            <td className="px-3.5 py-2.5">{getPersonelObj(penanggungJawabId)?.nama || '-'}</td>
                            <td className="px-3.5 py-2.5">
                              {getPersonelObj(penanggungJawabId)?.peranRef?.namaPeran ||
                                getPersonelObj(penanggungJawabId)?.peran ||
                                '-'}
                            </td>
                            <td className="px-3.5 py-2.5">Penanggung jawab pelaksanaan opname di gudang.</td>
                          </tr>
                          <tr>
                            <td className="px-3.5 py-2.5 font-medium">Ketua Tim & QC</td>
                            <td className="px-3.5 py-2.5">
                              {[getPersonelObj(ketuaTimId)?.nama, getPersonelObj(perwakilanQcId)?.nama]
                                .filter(Boolean)
                                .join(' / ') || '-'}
                            </td>
                            <td className="px-3.5 py-2.5">
                              {[
                                getPersonelObj(ketuaTimId)?.peran,
                                getPersonelObj(perwakilanQcId)?.peran,
                              ]
                                .filter(Boolean)
                                .join(' / ') || '-'}
                            </td>
                            <td className="px-3.5 py-2.5">Koordinasi hitung & verifikasi mutu lot benih.</td>
                          </tr>
                          <tr>
                            <td className="px-3.5 py-2.5 font-medium">Petugas Hitung</td>
                            <td className="px-3.5 py-2.5">
                              {[
                                getPersonelObj(petugasHitung1Id)?.nama,
                                getPersonelObj(petugasHitung2Id)?.nama,
                              ]
                                .filter(Boolean)
                                .join(', ') || '-'}
                            </td>
                            <td className="px-3.5 py-2.5">Pelaksana Hitung Rak</td>
                            <td className="px-3.5 py-2.5">Melakukan perhitungan fisik aktual di rak.</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= STEP 4: KONFIRMASI ================= */}
              {step === 4 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Konfirmasi Stock Opname</h2>
                    <p className="text-xs text-slate-500">
                      Periksa kembali seluruh informasi sebelum membuat transaksi Stock Opname per rak.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {/* Left: Informasi Opname */}
                    <div className="rounded-xl border border-gray-200 p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                          <ClipboardList className="h-4 w-4 text-emerald-700" />
                          Informasi Opname
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Ubah
                        </button>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="grid grid-cols-12">
                          <span className="col-span-5 text-slate-500">No. Stock Opname</span>
                          <span className="col-span-7 font-semibold text-slate-800">: {noOpname}</span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-5 text-slate-500">Jenis Opname</span>
                          <span className="col-span-7 font-semibold text-slate-800">: {jenisOpname}</span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-5 text-slate-500">Tanggal Pelaksanaan</span>
                          <span className="col-span-7 font-semibold text-slate-800">
                            : {tanggalPelaksanaan} ({jamMulai} - {jamSelesai})
                          </span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-5 text-slate-500">Waktu Cut-off</span>
                          <span className="col-span-7 font-semibold text-slate-800">: {cutOff}</span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-5 text-slate-500">Metode Hitung</span>
                          <span className="col-span-7 font-semibold text-slate-800">
                            : {isBlindCount ? 'Blind Count' : 'Open Count'}
                          </span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-5 text-slate-500">Keterangan</span>
                          <span className="col-span-7 text-slate-700">: {keterangan || '-'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Ruang Lingkup & Petugas */}
                    <div className="space-y-4">
                      <div className="rounded-xl border border-gray-200 p-4">
                        <div className="mb-2.5 flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                            <Layers className="h-4 w-4 text-emerald-700" />
                            Ruang Lingkup Per Rak
                          </div>
                          <button
                            type="button"
                            onClick={() => setStep(2)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Ubah
                          </button>
                        </div>
                        <div className="space-y-1.5 text-xs">
                          <div className="grid grid-cols-12">
                            <span className="col-span-5 text-slate-500">Gudang</span>
                            <span className="col-span-7 font-semibold text-slate-800">
                              : {selectedGudang?.namaGudang || '-'}
                            </span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-5 text-slate-500">Rak Target</span>
                            <span className="col-span-7 font-semibold text-emerald-800">
                              : [{selectedRak?.kodeRak}] {selectedRak?.namaRak}
                            </span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-5 text-slate-500">Total Lot Terpilih</span>
                            <span className="col-span-7 font-semibold text-slate-800">
                              : {selectedItemsList.length} item / lot
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-gray-200 p-4">
                        <div className="mb-2.5 flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                            <Users className="h-4 w-4 text-emerald-700" />
                            Pengawas & Tim Opname
                          </div>
                          <button
                            type="button"
                            onClick={() => setStep(3)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Ubah
                          </button>
                        </div>
                        <div className="space-y-1.5 text-xs">
                          <div className="grid grid-cols-12">
                            <span className="col-span-5 text-slate-500">Pengawas (Peran)</span>
                            <span className="col-span-7 font-semibold text-emerald-800">
                              : {getPersonelObj(pengawasId)?.nama || '-'} (
                              {getPersonelObj(pengawasId)?.peranRef?.namaPeran ||
                                getPersonelObj(pengawasId)?.peran ||
                                '-'}
                              )
                            </span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-5 text-slate-500">Penanggung Jawab</span>
                            <span className="col-span-7 font-semibold text-slate-800">
                              : {getPersonelObj(penanggungJawabId)?.nama || '-'}
                            </span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-5 text-slate-500">Petugas Hitung</span>
                            <span className="col-span-7 text-slate-700">
                              :{' '}
                              {[
                                getPersonelObj(petugasHitung1Id)?.nama,
                                getPersonelObj(petugasHitung2Id)?.nama,
                              ]
                                .filter(Boolean)
                                .join(', ') || '-'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Ringkasan Barang yang Diopname */}
                  <div className="rounded-xl border border-gray-200 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                        <Box className="h-4 w-4 text-emerald-700" />
                        Ringkasan Lot pada Rak {selectedRak?.kodeRak}
                      </div>
                      <span className="text-xs font-semibold text-slate-700">
                        Total: {selectedItemsList.length} item
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-gray-200 bg-slate-50 text-slate-700">
                            <th className="px-3 py-2 font-semibold">No.</th>
                            <th className="px-3 py-2 font-semibold">Kode Barang</th>
                            <th className="px-3 py-2 font-semibold">Nama Barang</th>
                            <th className="px-3 py-2 font-semibold">No. Lot</th>
                            <th className="px-3 py-2 font-semibold">Satuan</th>
                            <th className="px-3 py-2 text-right font-semibold">Stok Sistem</th>
                            <th className="px-3 py-2 text-right font-semibold">Stok Fisik</th>
                            <th className="px-3 py-2 text-right font-semibold">Selisih</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-slate-700">
                          {selectedItemsList.map((item, idx) => {
                            const rawFisik = fisikInputs[item.id];
                            const hasFisik = rawFisik !== undefined && rawFisik.trim() !== '';
                            const fisikNum = hasFisik ? parseFloat(rawFisik.replace(',', '.')) : null;
                            const diff =
                              fisikNum !== null && !isNaN(fisikNum)
                                ? Math.round((fisikNum - item.stokSisa) * 1000) / 1000
                                : null;

                            return (
                              <tr key={item.id}>
                                <td className="px-3 py-2">{idx + 1}</td>
                                <td className="px-3 py-2 font-medium">{item.kodeBarang}</td>
                                <td className="px-3 py-2">{item.namaBarang}</td>
                                <td className="px-3 py-2">{item.noLot}</td>
                                <td className="px-3 py-2">{item.satuan}</td>
                                <td className="px-3 py-2 text-right font-semibold">
                                  {isBlindCount ? (
                                    <span className="italic text-slate-400">Blind</span>
                                  ) : (
                                    formatAngka(item.stokSisa)
                                  )}
                                </td>
                                <td className="px-3 py-2 text-right font-semibold">
                                  {fisikNum !== null && !isNaN(fisikNum)
                                    ? formatAngka(fisikNum)
                                    : 'Belum diisi'}
                                </td>
                                <td
                                  className={`px-3 py-2 text-right font-semibold ${
                                    isBlindCount || diff === null
                                      ? 'text-slate-400'
                                      : diff < 0
                                      ? 'text-rose-600'
                                      : diff > 0
                                      ? 'text-emerald-700'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  {isBlindCount || diff === null
                                    ? '-'
                                    : `${diff > 0 ? '+' : ''}${formatAngka(diff)}`}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-white px-6 py-4">
          <div>
            {step === 1 || step === 4 ? (
              <button
                type="button"
                onClick={() => router.push('/gudang/stok-opname')}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-gray-50"
              >
                Batal
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-gray-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Kembali
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {step < 4 ? (
              <>
                <button
                  type="button"
                  disabled={submitting || !gudangId || !rakId || selectedItemsList.length === 0}
                  onClick={() => handleSubmitOpname('Draft')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  Simpan Draft
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d6832] px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                >
                  Selanjutnya
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-gray-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitOpname('Draft')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  Simpan Draft
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitOpname('Dalam Proses')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d6832] px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  {submitting ? 'Menyimpan...' : 'Buat Stock Opname'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Pop-up Modal Add Gudang & Add Rak */}
      <ModalAddGudang
        isOpen={showAddGudangModal}
        onClose={() => setShowAddGudangModal(false)}
        onSuccess={handleGudangCreated}
        existingGudangs={gudangs}
      />

      <ModalAddRak
        isOpen={showAddRakModal}
        onClose={() => setShowAddRakModal(false)}
        onSuccess={handleRakCreated}
        gudangOptions={gudangs}
        defaultGudangId={gudangId}
        existingRaks={raks}
        onRequestAddGudang={() => setShowAddGudangModal(true)}
      />
    </div>
  );
}
