"use client";

import React, { useEffect, useId, useState } from 'react';
import QcReasonModal from './QcReasonModal';
import { ConfirmTone } from '@/app/(components)/(content-layout)/shared/ConfirmDialog';
import QcStatusBadge from './QcStatusBadge';
import { HASIL_AKHIR } from '@/app/types/qc';
import { toDateInputValue } from '@/app/lib/format';

export type ReviewKeputusan = 'setujui' | 'revisi';

interface ReviewHasilModalProps {
  /** Keputusan yang sedang dikonfirmasi; `null` = modal tertutup. */
  keputusan: ReviewKeputusan | null;
  noPengujian?: string | null;
  hasilAkhir?: string | null;
  onClose: () => void;
  /** Kembalikan `true` bila berhasil agar modal ditutup. */
  onSubmit: (keputusan: ReviewKeputusan, catatan?: string, tanggalExpired?: string) => Promise<boolean>;
}

/** Usulan batas kedaluwarsa awal: 6 bulan sejak hasil disetujui. */
const BULAN_EXPIRED_DEFAULT = 6;

const COPY: Record<
  ReviewKeputusan,
  { title: string; message: string; label: string; submitText: string; tone: ConfirmTone; icon: string }
> = {
  setujui: {
    title: 'Setujui Hasil Pengujian?',
    message: 'Hasil akan ditetapkan sebagai final dan status pengujian menjadi Selesai.',
    label: 'Catatan review (opsional)',
    submitText: 'Ya, Setujui',
    tone: 'success',
    icon: 'ri-check-double-line',
  },
  revisi: {
    title: 'Kembalikan untuk Revisi?',
    message: 'Pengujian dikembalikan ke analis untuk diperbaiki. Sertakan catatan apa yang perlu direvisi.',
    label: 'Catatan revisi',
    submitText: 'Kembalikan',
    tone: 'warning',
    icon: 'ri-arrow-go-back-line',
  },
};

const tambahBulan = (bulan: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + bulan);
  return toDateInputValue(d);
};

/** Konfirmasi review hasil pengujian (setujui + batas kedaluwarsa / kembalikan untuk revisi). */
export default function ReviewHasilModal({ keputusan, noPengujian, hasilAkhir, onClose, onSubmit }: ReviewHasilModalProps) {
  const copy = COPY[keputusan ?? 'setujui'];
  const setujui = keputusan === 'setujui';
  const lulus = hasilAkhir === HASIL_AKHIR.LULUS;
  const fieldId = useId();
  const [tanggalExpired, setTanggalExpired] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (keputusan) {
      setTanggalExpired(tambahBulan(BULAN_EXPIRED_DEFAULT));
      setError('');
    }
  }, [keputusan]);

  const besok = toDateInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000));

  const validate = () => {
    if (!setujui) return null;
    const pesan = !tanggalExpired
      ? 'Batas kedaluwarsa wajib diisi'
      : tanggalExpired < besok
        ? 'Batas kedaluwarsa harus setelah hari ini'
        : null;
    setError(pesan || '');
    return pesan;
  };

  return (
    <QcReasonModal
      isOpen={keputusan !== null}
      title={copy.title}
      description={copy.message}
      tone={copy.tone}
      icon={copy.icon}
      details={
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold">{noPengujian || '-'}</span>
          <span className="flex items-center gap-1.5 text-gray-500">
            Kesimpulan <QcStatusBadge status={hasilAkhir} />
          </span>
        </div>
      }
      extra={
        setujui && (
          <div className="mb-3">
            <label htmlFor={fieldId} className="block text-xs font-medium text-gray-700 mb-1.5">
              Batas kedaluwarsa (expired) <span className="text-rose-500">*</span>
            </label>
            <input
              id={fieldId}
              type="date"
              min={besok}
              value={tanggalExpired}
              onChange={(e) => {
                setTanggalExpired(e.target.value);
                setError('');
              }}
              aria-invalid={Boolean(error)}
              className={`w-full border rounded-lg px-3 py-2 text-sm outline-none transition-colors focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 ${
                error ? 'border-rose-400' : 'border-gray-200'
              }`}
            />
            {error ? (
              <p className="text-xs text-rose-600 mt-1">{error}</p>
            ) : (
              <p className="text-[11px] text-gray-500 mt-1">Dipakai gudang untuk urutan keluar barang FIFO / FEFO.</p>
            )}
            <p
              className={`mt-2 flex items-start gap-1.5 rounded-lg px-2.5 py-2 text-[11px] ${
                lulus ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
              }`}
            >
              <i className={lulus ? 'ri-checkbox-circle-line' : 'ri-error-warning-line'}></i>
              {lulus
                ? 'Batch keluar dari karantina ke menu Release Benih dan menunggu approval release.'
                : 'Batch tetap di gudang karantina dan dibuka sebagai kasus di menu Hold / Reject.'}
            </p>
          </div>
        )
      }
      validate={validate}
      label={copy.label}
      submitText={copy.submitText}
      required={keputusan === 'revisi'}
      onClose={onClose}
      onSubmit={async (text) => {
        if (keputusan && (await onSubmit(keputusan, text || undefined, setujui ? tanggalExpired : undefined))) onClose();
      }}
    />
  );
}
