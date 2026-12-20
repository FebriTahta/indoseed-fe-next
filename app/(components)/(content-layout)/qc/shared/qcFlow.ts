import { PermintaanPengujian, QC_STATUS } from '@/app/types/qc';

/** Tahapan alur QC yang belum dilalui, untuk ditampilkan sebagai "menunggu" di timeline. */
export const pendingStepsFor = (status?: string | null): string[] => {
  switch (status) {
    case QC_STATUS.MENUNGGU_PERSETUJUAN:
      return ['Persetujuan permintaan', 'Penerimaan sampel', 'Input hasil pengujian', 'Review hasil'];
    case QC_STATUS.SAMPLING:
      return ['Penerimaan sampel', 'Input hasil pengujian', 'Review hasil'];
    case QC_STATUS.DALAM_PENGUJIAN:
      return ['Submit hasil untuk review', 'Review hasil'];
    case QC_STATUS.MENUNGGU_REVIEW:
      return ['Review hasil'];
    default:
      return [];
  }
};

const HARI_MS = 24 * 60 * 60 * 1000;

/** Lama uji: target dari permintaan, plus durasi aktual bila pengujian sudah selesai. */
export const lamaUji = (data: PermintaanPengujian): string | null => {
  const target = data.jumlahHariPengujian ? `${data.jumlahHariPengujian} hari` : null;
  if (!data.tanggalMulaiUji || !data.tanggalSelesaiUji) return target;
  const hari = Math.max(1, Math.ceil((new Date(data.tanggalSelesaiUji).getTime() - new Date(data.tanggalMulaiUji).getTime()) / HARI_MS));
  return target ? `${target} (aktual ${hari} hari)` : `${hari} hari`;
};
