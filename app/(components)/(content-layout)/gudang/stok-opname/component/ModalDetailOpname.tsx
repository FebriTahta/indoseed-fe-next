"use client";

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  History,
  Layers,
  PackageCheck,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { StokOpname, StokOpnameItem } from '@/app/types/stokOpname';

interface ModalDetailOpnameProps {
  isOpen: boolean;
  opname: StokOpname | null;
  initialTab?: 'detail' | 'hitung' | 'riwayat';
  isSubmitting: boolean;
  onClose: () => void;
  onSaveCounts: (
    id: string,
    payload: {
      items: { id: string; stokFisik: number | null; catatanItem?: string | null; sudahDihitung?: boolean }[];
      nextStatus?: string;
      catatan?: string | null;
    }
  ) => Promise<void>;
  onProcessAction: (
    id: string,
    payload: {
      action: 'VERIFIKASI' | 'AJUKAN_APPROVAL' | 'APPROVE' | 'REJECT' | 'RECOUNT';
      catatan?: string | null;
      pelakuNama?: string | null;
    }
  ) => Promise<void>;
  onExportCsv: (opname: StokOpname) => void;
}

const formatTanggal = (iso?: string | null) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateTime = (iso?: string | null) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatNum = (val: number | null | undefined) => {
  if (val === null || val === undefined) return '-';
  return Number(val).toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
};

export default function ModalDetailOpname({
  isOpen,
  opname,
  initialTab = 'detail',
  isSubmitting,
  onClose,
  onSaveCounts,
  onProcessAction,
  onExportCsv,
}: ModalDetailOpnameProps) {
  const [activeTab, setActiveTab] = useState<'detail' | 'hitung' | 'riwayat'>(initialTab);
  const [countMap, setCountMap] = useState<Record<string, { stokFisik: string; catatanItem: string }>>({});
  const [actionNote, setActionNote] = useState('');
  const [revealBlindSystem, setRevealBlindSystem] = useState(false);

  useEffect(() => {
    if (isOpen && opname) {
      setActiveTab(initialTab);
      setActionNote('');
      setRevealBlindSystem(false);
      const map: Record<string, { stokFisik: string; catatanItem: string }> = {};
      (opname.items || []).forEach((it) => {
        map[it.id] = {
          stokFisik: it.stokFisik !== null && it.stokFisik !== undefined ? String(it.stokFisik) : '',
          catatanItem: it.catatanItem || '',
        };
      });
      setCountMap(map);
    }
  }, [isOpen, opname, initialTab]);

  const isBlindCount = useMemo(
    () => (opname?.metodeHitung || '').toLowerCase().includes('blind'),
    [opname?.metodeHitung]
  );

  const canEditCounts = opname?.status === 'Draft' || opname?.status === 'Dalam Proses';
  const canVerify = opname?.status === 'Verifikasi';
  const canApprove = opname?.status === 'Menunggu Approval' || opname?.status === 'Verifikasi';
  const isFinished = opname?.status === 'Selesai';

  const summaryCalc = useMemo(() => {
    const items = opname?.items || [];
    let counted = 0;
    let totalSelisih = 0;
    items.forEach((it) => {
      const entry = countMap[it.id];
      const raw = entry?.stokFisik ?? '';
      if (raw !== '') {
        const num = parseFloat(raw.replace(',', '.'));
        if (!isNaN(num)) {
          counted += 1;
          totalSelisih += num - it.stokSistem;
        }
      }
    });
    return { total: items.length, counted, totalSelisih: Math.round(totalSelisih * 1000) / 1000 };
  }, [opname?.items, countMap]);

  if (!isOpen || !opname) return null;

  const buildItemsPayload = () =>
    (opname.items || []).map((it: StokOpnameItem) => {
      const raw = countMap[it.id]?.stokFisik ?? '';
      const parsed = raw.trim() === '' ? null : parseFloat(raw.replace(',', '.'));
      return {
        id: it.id,
        stokFisik: parsed !== null && !isNaN(parsed) ? parsed : null,
        catatanItem: countMap[it.id]?.catatanItem || null,
        sudahDihitung: parsed !== null && !isNaN(parsed),
      };
    });

  const handleSaveProgress = async (nextStatus?: string) => {
    await onSaveCounts(opname.id, {
      items: buildItemsPayload(),
      nextStatus,
      catatan: actionNote.trim() || undefined,
    });
  };

  const statusBadgeClass = (st: string) => {
    switch (st) {
      case 'Selesai':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Menunggu Approval':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Verifikasi':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'Dalam Proses':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'Ditolak':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-slate-50/70 px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-bold text-slate-900">{opname.noOpname}</h2>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                  opname.status
                )}`}
              >
                {opname.status}
              </span>
              {opname.kodeRak && (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                  <Layers className="h-3.5 w-3.5" />
                  {opname.kodeRak} — {opname.namaRak}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {opname.namaGudang} • {opname.jenisOpname} • Metode: {opname.metodeHitung} • Tanggal:{' '}
              {formatTanggal(opname.tanggal)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onExportCsv(opname)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-gray-50"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1 border-b border-gray-200 bg-white px-6 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('detail')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'detail'
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Ringkasan & Verifikasi
          </button>
          {canEditCounts && (
            <button
              type="button"
              onClick={() => setActiveTab('hitung')}
              className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'hitung'
                  ? 'border-emerald-700 text-emerald-800'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <PackageCheck className="h-3.5 w-3.5" />
              Input Hitung Fisik ({summaryCalc.counted}/{summaryCalc.total})
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('riwayat')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'riwayat'
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Riwayat & Log ({opname.riwayats?.length || 0})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* TAB 1: DETAIL & APPROVAL */}
          {activeTab === 'detail' && (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Info Lokasi & Rak */}
                <div className="rounded-xl border border-gray-200 bg-slate-50/40 p-4 space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-800 text-sm mb-2">
                    <Layers className="h-4 w-4 text-emerald-700" />
                    Informasi Gudang & Rak
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 text-slate-500">Gudang</span>
                    <span className="col-span-8 font-semibold text-slate-800">
                      : {opname.kodeGudang ? `[${opname.kodeGudang}] ` : ''}
                      {opname.namaGudang}
                    </span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 text-slate-500">Rak Opname</span>
                    <span className="col-span-8 font-semibold text-emerald-800">
                      : {opname.kodeRak ? `${opname.kodeRak} — ${opname.namaRak}` : '-'}
                    </span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 text-slate-500">Cut-Off Stok</span>
                    <span className="col-span-8 font-medium text-slate-700">
                      : {formatDateTime(opname.cutOff)}
                    </span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 text-slate-500">Keterangan</span>
                    <span className="col-span-8 text-slate-700">: {opname.keterangan || '-'}</span>
                  </div>
                </div>

                {/* Info Pengawas & Tim */}
                <div className="rounded-xl border border-gray-200 bg-slate-50/40 p-4 space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-800 text-sm mb-2">
                    <UserCheck className="h-4 w-4 text-emerald-700" />
                    Pengawas & Tim Pelaksana
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-5 text-slate-500">Pengawas Opname</span>
                    <span className="col-span-7 font-semibold text-slate-800">
                      : {opname.pengawasNama || '-'}
                      {opname.pengawasPeranNama && (
                        <span className="ml-1.5 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                          {opname.pengawasPeranNama}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-5 text-slate-500">Penanggung Jawab</span>
                    <span className="col-span-7 font-semibold text-slate-800">
                      : {opname.penanggungJawabNama || '-'}
                      {opname.penanggungJawabPeranNama ? ` (${opname.penanggungJawabPeranNama})` : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-5 text-slate-500">Ketua Tim / QC</span>
                    <span className="col-span-7 text-slate-700">
                      : {opname.ketuaTimNama || '-'} / {opname.perwakilanQcNama || '-'}
                    </span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-5 text-slate-500">Petugas Hitung</span>
                    <span className="col-span-7 text-slate-700">
                      : {[opname.petugasHitung1Nama, opname.petugasHitung2Nama].filter(Boolean).join(', ') || '-'}
                    </span>
                  </div>
                  {opname.disetujuiOleh && (
                    <div className="grid grid-cols-12 pt-1 border-t border-gray-200">
                      <span className="col-span-5 text-slate-500">Disetujui Oleh</span>
                      <span className="col-span-7 font-semibold text-emerald-700">
                        : {opname.disetujuiOleh} ({formatDateTime(opname.tanggalApproval)})
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Tabel Item Rak */}
              <div className="rounded-xl border border-gray-200 overflow-hidden">
                <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5 border-b border-gray-200">
                  <span className="text-xs font-bold text-slate-800">
                    Daftar Item / Lot pada Rak ({opname.items?.length || 0} item)
                  </span>
                  {isBlindCount && canEditCounts && (
                    <button
                      type="button"
                      onClick={() => setRevealBlindSystem((v) => !v)}
                      className="text-[11px] font-semibold text-emerald-700 hover:underline"
                    >
                      {revealBlindSystem ? 'Sembunyikan Stok Sistem (Blind)' : 'Tampilkan Stok Sistem (Mode Audit)'}
                    </button>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 bg-slate-50/70 text-slate-600">
                        <th className="px-3 py-2.5 font-semibold">No. Lot / Barang</th>
                        <th className="px-3 py-2.5 font-semibold">Rak</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Stok Sistem</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Stok Fisik</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Selisih</th>
                        <th className="px-3 py-2.5 text-center font-semibold">Status</th>
                        <th className="px-3 py-2.5 font-semibold">Catatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(opname.items || []).map((item) => {
                        const hideSys = isBlindCount && canEditCounts && !revealBlindSystem;
                        return (
                          <tr key={item.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2.5">
                              <div className="font-semibold text-slate-800">{item.namaBarang}</div>
                              <div className="text-[11px] text-slate-500">
                                {item.kodeBarang} • Lot: <span className="font-medium">{item.noLot}</span>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                              {item.kodeRak || opname.kodeRak || '-'}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold text-slate-700 whitespace-nowrap">
                              {hideSys ? (
                                <span className="italic text-slate-400">Tersembunyi</span>
                              ) : (
                                `${formatNum(item.stokSistem)} ${item.satuan}`
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold text-slate-900 whitespace-nowrap">
                              {item.stokFisik !== null ? `${formatNum(item.stokFisik)} ${item.satuan}` : (
                                <span className="text-amber-600 font-medium">Belum dihitung</span>
                              )}
                            </td>
                            <td
                              className={`px-3 py-2.5 text-right font-bold whitespace-nowrap ${
                                hideSys
                                  ? 'text-slate-400'
                                  : item.selisih < 0
                                  ? 'text-rose-600'
                                  : item.selisih > 0
                                  ? 'text-emerald-700'
                                  : 'text-slate-500'
                              }`}
                            >
                              {hideSys
                                ? '-'
                                : item.stokFisik === null
                                ? '-'
                                : `${item.selisih > 0 ? '+' : ''}${formatNum(item.selisih)} ${item.satuan}`}
                            </td>
                            <td className="px-3 py-2.5 text-center whitespace-nowrap">
                              {item.disesuaikan ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Tersesuai
                                </span>
                              ) : item.sudahDihitung ? (
                                <span className="inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                                  Terhitung
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                  Menunggu
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-slate-600">{item.catatanItem || '-'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Action panel for Verifikasi / Approval */}
              {!isFinished && (canEditCounts || canVerify || canApprove) && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                    <ShieldCheck className="h-4 w-4 text-emerald-700" />
                    Tindakan Verifikasi & Approval
                  </div>
                  <textarea
                    rows={2}
                    value={actionNote}
                    onChange={(e) => setActionNote(e.target.value)}
                    placeholder="Tambahkan catatan verifikasi, alasan penyesuaian, atau catatan approval..."
                    className="w-full rounded-lg border border-emerald-200 bg-white p-2.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {canEditCounts && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('hitung')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        <PackageCheck className="h-4 w-4" />
                        Lanjut Input Hitung Fisik
                      </button>
                    )}

                    {(canVerify || canApprove) && (
                      <>
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() =>
                            onProcessAction(opname.id, {
                              action: 'RECOUNT',
                              catatan: actionNote.trim() || 'Dikembalikan untuk hitung ulang fisik di rak.',
                              pelakuNama: opname.pengawasNama || undefined,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Hitung Ulang
                        </button>
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() =>
                            onProcessAction(opname.id, {
                              action: 'REJECT',
                              catatan: actionNote.trim() || 'Stock opname ditolak.',
                              pelakuNama: opname.pengawasNama || undefined,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Tolak
                        </button>
                      </>
                    )}

                    {canVerify && (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() =>
                          onProcessAction(opname.id, {
                            action: 'AJUKAN_APPROVAL',
                            catatan: actionNote.trim() || undefined,
                            pelakuNama: opname.pengawasNama || undefined,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-600 bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Teruskan ke Approval
                      </button>
                    )}

                    {canApprove && (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() =>
                          onProcessAction(opname.id, {
                            action: 'APPROVE',
                            catatan: actionNote.trim() || undefined,
                            pelakuNama: opname.pengawasNama || undefined,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Setujui & Sesuaikan Stok Sistem
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: INPUT HITUNG FISIK */}
          {activeTab === 'hitung' && canEditCounts && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
                <div>
                  <span className="font-bold">Mode Hitung Fisik Rak {opname.kodeRak}:</span>{' '}
                  {isBlindCount
                    ? 'Blind Count aktif — stok sistem disembunyikan agar petugas menghitung murni berdasarkan fisik di rak.'
                    : 'Open Count — petugas dapat membandingkan langsung dengan stok sistem.'}
                </div>
                {isBlindCount && (
                  <button
                    type="button"
                    onClick={() => setRevealBlindSystem((v) => !v)}
                    className="font-semibold text-amber-900 underline"
                  >
                    {revealBlindSystem ? 'Sembunyikan Sistem' : 'Intip Stok Sistem'}
                  </button>
                )}
              </div>

              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 bg-slate-50 text-slate-700">
                      <th className="px-3 py-2.5 font-semibold">Item / No. Lot</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Stok Sistem</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Stok Fisik Aktual</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Selisih</th>
                      <th className="px-3 py-2.5 font-semibold">Catatan Lapangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(opname.items || []).map((item) => {
                      const entry = countMap[item.id] || { stokFisik: '', catatanItem: '' };
                      const parsed = entry.stokFisik.trim() === '' ? null : parseFloat(entry.stokFisik.replace(',', '.'));
                      const diff = parsed !== null && !isNaN(parsed) ? Math.round((parsed - item.stokSistem) * 1000) / 1000 : null;
                      const hideSys = isBlindCount && !revealBlindSystem;

                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2.5">
                            <div className="font-semibold text-slate-800">{item.namaBarang}</div>
                            <div className="text-[11px] text-slate-500">
                              {item.kodeBarang} • Lot: {item.noLot} ({item.satuan})
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-slate-700">
                            {hideSys ? (
                              <span className="italic text-slate-400">Blind</span>
                            ) : (
                              `${formatNum(item.stokSistem)} ${item.satuan}`
                            )}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                type="number"
                                step="any"
                                min="0"
                                value={entry.stokFisik}
                                onChange={(e) =>
                                  setCountMap((prev) => ({
                                    ...prev,
                                    [item.id]: { ...entry, stokFisik: e.target.value },
                                  }))
                                }
                                placeholder="0"
                                className="w-28 rounded-lg border border-gray-300 px-2.5 py-1.5 text-right text-xs font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none"
                              />
                              <span className="text-slate-500">{item.satuan}</span>
                            </div>
                          </td>
                          <td
                            className={`px-3 py-2.5 text-right font-bold ${
                              hideSys || diff === null
                                ? 'text-slate-400'
                                : diff < 0
                                ? 'text-rose-600'
                                : diff > 0
                                ? 'text-emerald-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {hideSys || diff === null ? '-' : `${diff > 0 ? '+' : ''}${formatNum(diff)} ${item.satuan}`}
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              value={entry.catatanItem}
                              onChange={(e) =>
                                setCountMap((prev) => ({
                                  ...prev,
                                  [item.id]: { ...entry, catatanItem: e.target.value },
                                }))
                              }
                              placeholder="Mis. kemasan rusak / sesuai..."
                              className="w-full min-w-[160px] rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Catatan Perhitungan (Opsional)
                </label>
                <input
                  type="text"
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  placeholder="Catatan hasil hitung fisik untuk verifikator / pengawas..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSaveProgress('Dalam Proses')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  Simpan Progres
                </button>
                <button
                  type="button"
                  disabled={isSubmitting || summaryCalc.counted < summaryCalc.total}
                  onClick={() => handleSaveProgress('Menunggu Approval')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  Selesai Hitung & Ajukan Approval
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: RIWAYAT */}
          {activeTab === 'riwayat' && (
            <div className="space-y-3">
              {(opname.riwayats || []).length === 0 ? (
                <div className="rounded-xl border border-gray-200 p-8 text-center text-xs text-slate-400">
                  Belum ada catatan riwayat pada opname ini.
                </div>
              ) : (
                (opname.riwayats || []).map((rw) => {
                  let parsedAdjustments: any[] = [];
                  if (rw.detailPenyesuaian) {
                    try {
                      parsedAdjustments = JSON.parse(rw.detailPenyesuaian);
                    } catch {
                      parsedAdjustments = [];
                    }
                  }

                  return (
                    <div key={rw.id} className="rounded-xl border border-gray-200 bg-white p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-emerald-700" />
                          <span className="text-xs font-bold text-slate-800">{rw.aksi}</span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {rw.statusSebelum ? `${rw.statusSebelum} → ` : ''}
                            {rw.statusSesudah}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          Oleh <span className="font-semibold text-slate-700">{rw.pelaku}</span> •{' '}
                          {formatDateTime(rw.createdAt)}
                        </span>
                      </div>
                      {rw.catatan && <p className="text-xs text-slate-600">{rw.catatan}</p>}

                      {parsedAdjustments.length > 0 && (
                        <div className="mt-2 overflow-x-auto rounded-lg border border-emerald-100 bg-emerald-50/30">
                          <table className="w-full text-left text-[11px]">
                            <thead>
                              <tr className="border-b border-emerald-100 text-emerald-900">
                                <th className="px-2.5 py-1.5 font-semibold">No. Lot</th>
                                <th className="px-2.5 py-1.5 font-semibold">Barang</th>
                                <th className="px-2.5 py-1.5 text-right font-semibold">Stok Sebelum</th>
                                <th className="px-2.5 py-1.5 text-right font-semibold">Stok Fisik (Baru)</th>
                                <th className="px-2.5 py-1.5 text-right font-semibold">Selisih</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-emerald-100/70">
                              {parsedAdjustments.map((adj, i) => (
                                <tr key={i}>
                                  <td className="px-2.5 py-1.5 font-medium">{adj.noLot}</td>
                                  <td className="px-2.5 py-1.5">{adj.namaBarang}</td>
                                  <td className="px-2.5 py-1.5 text-right">
                                    {formatNum(adj.stokSebelum)} {adj.satuan}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right font-bold text-slate-900">
                                    {formatNum(adj.stokFisik)} {adj.satuan}
                                  </td>
                                  <td
                                    className={`px-2.5 py-1.5 text-right font-bold ${
                                      adj.selisih < 0
                                        ? 'text-rose-600'
                                        : adj.selisih > 0
                                        ? 'text-emerald-700'
                                        : 'text-slate-500'
                                    }`}
                                  >
                                    {adj.selisih > 0 ? '+' : ''}
                                    {formatNum(adj.selisih)} {adj.satuan}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
