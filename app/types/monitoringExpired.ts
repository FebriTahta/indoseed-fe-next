export type StatusExpired = 'Expired' | 'Kritis' | 'Peringatan' | 'Aman';
export type StatusTindakLanjut = 'Menunggu Approval' | 'Diproses' | 'Selesai' | 'Ditolak';

export interface JenisTindakanMeta {
  kode: string;
  butuhApproval: boolean;
  kurangiStok: boolean;
  wajibStatusQc: boolean;
  bolehPerpanjang: boolean;
  keterangan: string;
}

export interface ExpiredSetting {
  id: string;
  hariPeringatan: number;
  hariKritis: number;
  hariBlokir: number;
  notifPeringatan: boolean;
  notifKritis: boolean;
  notifExpired: boolean;
  penerimaNotifikasi: string[];
  tindakanPeringatan: string;
  tindakanKritis: string;
  tindakanExpired: string;
  diubahOleh?: string | null;
  updatedAt: string;
}

export type ExpiredSettingPayload = Omit<ExpiredSetting, 'id' | 'diubahOleh' | 'updatedAt'>;

export interface MonitoringExpiredMeta {
  setting: ExpiredSetting;
  statusExpired: StatusExpired[];
  statusTindakLanjut: StatusTindakLanjut[];
  statusPengajuan: string[];
  statusQc: string[];
  jenisTindakan: JenisTindakanMeta[];
  kategori: { kode: string; nama: string }[];
  roles: string[];
  pic: string[];
}

export interface RingkasTindakLanjut {
  id: string;
  noTindakLanjut: string;
  jenisTindakan: string;
  status: StatusTindakLanjut;
  pic: string;
  deadline: string;
  statusExpired: StatusExpired;
  tanggal: string;
  jumlah: number | null;
  hasil: string | null;
}

export interface LotExpired {
  id: string;
  kodeBarang: string;
  namaBarang: string;
  kategori: string;
  namaKategori: string;
  komoditas: string | null;
  varietas: string | null;
  noLot: string;
  gudangId: string | null;
  namaGudang: string | null;
  lokasi: string | null;
  tanggalMasuk: string;
  tanggalExpired: string;
  stokAwal: number;
  stokSisa: number;
  satuan: string;
  statusQc: string;
  sumber: string;
  sisaUmurHari: number;
  status: StatusExpired;
  rekomendasi: string | null;
  batasPeringatan: number;
  batasKritis: number;
  sumberBatas: 'kategori' | 'global';
  tindakLanjut: RingkasTindakLanjut | null;
  tindakLanjutAktif: boolean;
  statusPengajuan: string;
  perluTindakLanjut: boolean;
}

export interface TindakLanjutExpired {
  id: string;
  noTindakLanjut: string;
  tanggal: string;
  stokLotId: string;
  kodeBarang: string;
  namaBarang: string;
  kategori: string;
  varietas: string | null;
  noLot: string;
  gudangId: string | null;
  namaGudang: string | null;
  satuan: string;
  tanggalExpired: string | null;
  sisaUmurHari: number | null;
  statusExpired: StatusExpired;
  rekomendasi: string | null;
  jenisTindakan: string;
  pic: string;
  deadline: string;
  jumlah: number | null;
  catatan: string | null;
  status: StatusTindakLanjut;
  hasil: string | null;
  statusQcSebelum: string | null;
  statusQcAkhir: string | null;
  tanggalExpiredLama: string | null;
  tanggalExpiredBaru: string | null;
  dibuatOleh: string | null;
  disetujuiOleh: string | null;
  tanggalApproval: string | null;
  catatanApproval: string | null;
  diselesaikanOleh: string | null;
  tanggalSelesai: string | null;
  createdAt: string;
  stokLot?: {
    stokSisa: number;
    satuan: string;
    statusQc: string;
    tanggalExpired: string | null;
    tanggalMasuk: string;
    lokasi: string | null;
    komoditas: string | null;
  };
}

export interface LotExpiredDetail {
  id: string;
  kodeBarang: string;
  namaBarang: string;
  namaKategori: string;
  varietas: string | null;
  komoditas: string | null;
  noLot: string;
  namaGudang: string | null;
  lokasi: string | null;
  tanggalMasuk: string;
  tanggalExpired: string | null;
  stokAwal: number;
  stokSisa: number;
  satuan: string;
  statusQc: string;
  sumber: string;
  keterangan: string | null;
  penilaian: LotExpired | null;
  riwayat: TindakLanjutExpired[];
}

export interface RingkasanExpired {
  totalLot: number;
  expired: number;
  kritis: number;
  peringatan: number;
  aman: number;
  tanpaExpired: number;
  batas: { peringatan: number; kritis: number; blokir: number };
  tindakLanjut: { perluDitindaklanjuti: number; menungguApproval: number; diproses: number; selesai: number; ditolak: number };
  notifikasi: { status: StatusExpired; jumlah: number; lot: string[] }[];
  penerimaNotifikasi: boolean;
  tanggal: string;
}

export interface AturanKategori {
  id: string;
  kategori: string;
  namaKategori: string;
  batasPeringatan: number;
  batasKritis: number;
  tindakanDefault: string;
  notifikasi: boolean;
  status: 'Aktif' | 'Nonaktif';
  diubahOleh?: string | null;
  updatedAt: string;
}

export interface AturanPayload {
  kategori: string;
  batasPeringatan: number;
  batasKritis: number;
  tindakanDefault: string;
  notifikasi: boolean;
  status: 'Aktif' | 'Nonaktif';
}

export interface LotExpiredParams {
  search?: string;
  gudangId?: string;
  kategori?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface TindakLanjutParams extends LotExpiredParams {
  statusPengajuan?: string;
  jenisTindakan?: string;
}

export interface RiwayatExpiredParams {
  search?: string;
  gudangId?: string;
  jenisTindakan?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export interface TindakLanjutPayload {
  stokLotId: string;
  jenisTindakan: string;
  pic: string;
  deadline: string;
  jumlah?: number | null;
  catatan?: string | null;
}

export interface SelesaiPayload {
  hasil: string;
  statusQcAkhir?: string | null;
  tanggalExpiredBaru?: string | null;
  jumlah?: number | null;
}
