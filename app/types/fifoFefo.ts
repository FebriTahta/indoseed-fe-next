/** Tipe modul Gudang › FIFO / FEFO (padanan services/gudang/fifoFefo.service.ts di backend). */

export type MetodePengeluaran = 'FIFO' | 'FEFO';
export type StatusUmur = 'Expired' | 'Kritis' | 'Mendekati Expired' | 'Aman' | 'Tanpa Expired';

export const STATUS_PENGELUARAN = {
  SELESAI: 'Selesai',
  MENUNGGU_APPROVAL: 'Menunggu Approval',
  DITOLAK: 'Ditolak',
} as const;

export const KEPATUHAN = {
  SESUAI: 'Sesuai',
  PENYIMPANGAN: 'Penyimpangan',
} as const;

export interface FifoFefoSetting {
  id: string;
  metodeSistem: MetodePengeluaran;
  batasShelfLifeHari: number;
  validasiKetat: boolean;
  izinPenyimpangan: boolean;
  blokirExpired: boolean;
  blokirStatusQc: boolean;
  peringatanExpired: boolean;
  hariPeringatan: number;
  diubahOleh?: string | null;
  updatedAt?: string;
}

export type SettingPayload = Omit<FifoFefoSetting, 'id' | 'diubahOleh' | 'updatedAt'>;

export interface FifoFefoKategori {
  id: string;
  kode: string;
  nama: string;
  metode: MetodePengeluaran;
  keterangan?: string | null;
  status: 'Aktif' | 'Nonaktif';
  urutan: number;
}

export interface KategoriPayload {
  nama: string;
  kode?: string | null;
  metode: MetodePengeluaran;
  keterangan?: string | null;
  status?: 'Aktif' | 'Nonaktif';
}

export interface FifoFefoMeta {
  metode: { kode: MetodePengeluaran; label: string; keterangan: string }[];
  statusQc: string[];
  kepatuhan: string[];
  statusTransaksi: string[];
  kategori: FifoFefoKategori[];
  setting: FifoFefoSetting;
}

export interface StokLot {
  id: string;
  kodeBarang: string;
  namaBarang: string;
  kategori: string;
  namaKategori?: string;
  komoditas?: string | null;
  varietas?: string | null;
  noLot: string;
  gudangId?: string | null;
  namaGudang?: string | null;
  lokasi?: string | null;
  tanggalMasuk: string;
  tanggalExpired?: string | null;
  stokAwal: number;
  stokSisa: number;
  satuan: string;
  statusQc: string;
  sumber: 'Release QC' | 'Manual';
  karantinaId?: string | null;
  keterangan?: string | null;
  dibuatOleh?: string | null;
  createdAt?: string;
}

/** Lot beserta hasil perhitungan prioritas. */
export interface LotPrioritas extends StokLot {
  metode: MetodePengeluaran;
  /** 1 = wajib keluar dulu; null = terblokir. */
  prioritas: number | null;
  sisaUmurHari: number | null;
  statusUmur: StatusUmur;
  dipesan: number;
  tersedia: number;
  blokir: string | null;
}

export interface LotDetail extends LotPrioritas {
  transaksi: PengeluaranStok[];
  karantina?: {
    permintaanId: string;
    noRelease?: string | null;
    kodeBarang?: string | null;
    tanggalKeputusan?: string | null;
    permintaan?: { noPermintaan?: string | null; noPengujian?: string | null };
  } | null;
}

export interface LotPayload {
  kodeBarang: string;
  namaBarang: string;
  kategori: string;
  komoditas?: string | null;
  varietas?: string | null;
  noLot: string;
  gudangId: string;
  lokasi?: string | null;
  tanggalMasuk: string;
  tanggalExpired?: string | null;
  stokAwal: number;
  satuan: string;
  statusQc: string;
  keterangan?: string | null;
}

export interface BarangOpsi {
  kodeBarang: string;
  namaBarang: string;
  kategori: string;
  satuan: string;
  totalStok: number;
  jumlahLot: number;
}

export interface RingkasanFifo {
  totalLotAktif: number;
  lotSiapKeluar: number;
  prioritasFefo: number;
  prioritasFifo: number;
  penyimpanganBulanIni: number;
  menungguApproval: number;
  terblokir: number;
  expired: number;
  mendekatiExpired: number;
  dibawahShelfLife: number;
  peringatan: { id: string; noLot: string; namaBarang: string; sisaUmurHari: number | null; tersedia: number; satuan: string }[];
  setting: FifoFefoSetting;
}

export interface PengeluaranStok {
  id: string;
  noTransaksi: string;
  tanggal: string;
  stokLotId: string;
  kodeBarang: string;
  namaBarang: string;
  kategori: string;
  varietas?: string | null;
  noLot: string;
  gudangId?: string | null;
  namaGudang?: string | null;
  jumlah: number;
  satuan: string;
  tujuan?: string | null;
  metode: MetodePengeluaran;
  lotPrioritasId?: string | null;
  noLotPrioritas?: string | null;
  kepatuhan: 'Sesuai' | 'Penyimpangan';
  alasanPenyimpangan?: string | null;
  keterangan?: string | null;
  status: 'Selesai' | 'Menunggu Approval' | 'Ditolak';
  disetujuiOleh?: string | null;
  tanggalApproval?: string | null;
  catatanApproval?: string | null;
  dibuatOleh?: string | null;
  createdAt?: string;
  stokLot?: { tanggalMasuk: string; tanggalExpired?: string | null; lokasi?: string | null; statusQc: string };
  lotPrioritas?: { noLot: string; tanggalMasuk: string; tanggalExpired?: string | null } | null;
}

export interface BarangKeluarPayload {
  stokLotId: string;
  jumlah: number;
  tanggal?: string;
  tujuan?: string | null;
  keterangan?: string | null;
  alasanPenyimpangan?: string | null;
}

export interface RiwayatSummary {
  totalTransaksi: number;
  sesuai: number;
  penyimpangan: number;
  persenSesuai: number;
  persenPenyimpangan: number;
  menungguApproval: number;
  ditolak: number;
}

export interface PrioritasParams {
  search?: string;
  gudangId?: string;
  kategori?: string;
  metode?: string;
  termasukTerblokir?: boolean;
  page?: number;
  pageSize?: number;
}

export interface RiwayatParams {
  search?: string;
  gudangId?: string;
  kategori?: string;
  metode?: string;
  kepatuhan?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}
