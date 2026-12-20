export interface OpnameGudangOption {
  id: string;
  kodeGudang: string;
  namaGudang: string;
  kategori: string;
  status: string;
  _count?: {
    raks: number;
    stokLot: number;
  };
}

export interface OpnameRakOption {
  id: string;
  kodeRak: string;
  namaRak: string;
  gudangId: string | null;
  kodeGudang: string | null;
  namaGudang: string | null;
  kategori: string;
  kapasitas: number | null;
  baris: string | null;
  kolom: string | null;
  level: string | null;
  status: string;
  _count?: {
    stokLots: number;
  };
}

export interface OpnamePeranOption {
  id: string;
  kodePeran: string;
  namaPeran: string;
  kategori: string;
  status: string;
  _count?: {
    penanggungJawabs: number;
  };
}

export interface OpnamePersonelOption {
  id: string;
  kodePersonel: string | null;
  nama: string;
  peranId: string | null;
  peran: string | null;
  areaModul: string | null;
  lokasi: string | null;
  status: string;
  peranRef?: {
    id: string;
    kodePeran: string;
    namaPeran: string;
    kategori: string;
  } | null;
}

export interface OpnameOptionsData {
  gudangs: OpnameGudangOption[];
  raks: OpnameRakOption[];
  perans: OpnamePeranOption[];
  personels: OpnamePersonelOption[];
}

export interface LotCandidate {
  id: string;
  kodeBarang: string;
  namaBarang: string;
  kategori: string;
  komoditas?: string | null;
  varietas?: string | null;
  noLot: string;
  gudangId: string | null;
  namaGudang: string | null;
  rakId: string | null;
  kodeRak: string | null;
  namaRak: string | null;
  lokasi: string | null;
  tanggalMasuk: string;
  tanggalExpired?: string | null;
  stokAwal: number;
  stokSisa: number;
  satuan: string;
  statusQc: string;
  rak?: {
    id: string;
    kodeRak: string;
    namaRak: string;
    baris: string | null;
    kolom: string | null;
    level: string | null;
  } | null;
}

export interface StokOpnameItem {
  id: string;
  stokOpnameId: string;
  stokLotId?: string | null;
  rakId?: string | null;
  kodeRak?: string | null;
  namaRak?: string | null;
  kodeBarang: string;
  namaBarang: string;
  varietas?: string | null;
  kategori: string;
  noLot: string;
  satuan: string;
  statusQc: string;
  stokSistem: number;
  stokFisik: number | null;
  selisih: number;
  catatanItem?: string | null;
  sudahDihitung: boolean;
  disesuaikan: boolean;
}

export interface StokOpnameRiwayat {
  id: string;
  stokOpnameId: string;
  aksi: string;
  statusSebelum?: string | null;
  statusSesudah: string;
  pelaku: string;
  catatan?: string | null;
  detailPenyesuaian?: string | null;
  createdAt: string;
  stokOpname?: {
    id: string;
    noOpname: string;
    namaGudang: string;
    kodeRak?: string | null;
    namaRak?: string | null;
    pengawasNama?: string | null;
    pengawasPeranNama?: string | null;
    status: string;
  };
}

export interface StokOpname {
  id: string;
  noOpname: string;
  tanggal: string;
  cutOff: string;
  jenisOpname: string;
  gudangId?: string | null;
  kodeGudang?: string | null;
  namaGudang: string;
  rakId?: string | null;
  kodeRak?: string | null;
  namaRak?: string | null;
  kategoriBarang: string;
  metodeHitung: string;
  metodePilihItem: string;
  rentangData: string;
  keterangan?: string | null;

  pengawasPeranId?: string | null;
  pengawasPeranNama?: string | null;
  pengawasId?: string | null;
  pengawasNama?: string | null;
  penanggungJawabPeranId?: string | null;
  penanggungJawabPeranNama?: string | null;
  penanggungJawabId?: string | null;
  penanggungJawabNama?: string | null;
  ketuaTimId?: string | null;
  ketuaTimNama?: string | null;
  perwakilanQcId?: string | null;
  perwakilanQcNama?: string | null;
  petugasHitung1Id?: string | null;
  petugasHitung1Nama?: string | null;
  petugasHitung2Id?: string | null;
  petugasHitung2Nama?: string | null;
  observerId?: string | null;
  observerNama?: string | null;
  jamMulai?: string | null;
  jamSelesai?: string | null;

  status: 'Draft' | 'Dalam Proses' | 'Verifikasi' | 'Menunggu Approval' | 'Selesai' | 'Ditolak' | string;
  totalItem: number;
  totalSelisihQty: number;
  catatanVerifikasi?: string | null;
  diverifikasiOleh?: string | null;
  tanggalVerifikasi?: string | null;
  disetujuiOleh?: string | null;
  tanggalApproval?: string | null;
  catatanApproval?: string | null;
  dibuatOleh?: string | null;
  createdAt: string;
  updatedAt: string;

  items?: StokOpnameItem[];
  riwayats?: StokOpnameRiwayat[];
  _count?: {
    items: number;
    riwayats: number;
  };
}

export interface StokOpnameStats {
  totalOpname: number;
  draft: number;
  dalamProses: number;
  verifikasi: number;
  menungguApproval: number;
  selesai: number;
  ditolak: number;
}
