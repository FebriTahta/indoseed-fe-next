import axiosInstance from '@/app/lib/axios';
import { cleanParams } from '@/app/services/permintaanPengujianService';
import { PaginatedResponse } from '@/app/types/qc';
import {
  BarangKeluarPayload,
  BarangOpsi,
  FifoFefoKategori,
  FifoFefoMeta,
  FifoFefoSetting,
  KategoriPayload,
  LotDetail,
  LotPayload,
  LotPrioritas,
  PengeluaranStok,
  PrioritasParams,
  RingkasanFifo,
  RiwayatParams,
  RiwayatSummary,
  SettingPayload,
  StokLot,
} from '@/app/types/fifoFefo';

type ApiData<T> = { success: boolean; data: T; message?: string };

const API_URL = '/gudang/fifo-fefo';

export const fifoFefoService = {
  getMeta: async () => (await axiosInstance.get<ApiData<FifoFefoMeta>>(`${API_URL}/meta`)).data,

  // Prioritas & lot
  getPrioritas: async (params?: PrioritasParams) =>
    (await axiosInstance.get<PaginatedResponse<LotPrioritas>>(`${API_URL}/prioritas`, { params: cleanParams(params) })).data,
  getRingkasan: async () => (await axiosInstance.get<ApiData<RingkasanFifo>>(`${API_URL}/ringkasan`)).data,
  getBarangOpsi: async (gudangId?: string) =>
    (await axiosInstance.get<ApiData<BarangOpsi[]>>(`${API_URL}/barang`, { params: cleanParams({ gudangId }) })).data,
  getLotOpsi: async (kodeBarang: string, gudangId?: string) =>
    (await axiosInstance.get<ApiData<LotPrioritas[]>>(`${API_URL}/lot-opsi`, { params: cleanParams({ kodeBarang, gudangId }) })).data,
  getLot: async (id: string) => (await axiosInstance.get<ApiData<LotDetail>>(`${API_URL}/lot/${id}`)).data,
  createLot: async (payload: LotPayload) => (await axiosInstance.post<ApiData<StokLot>>(`${API_URL}/lot`, payload)).data,
  updateLot: async (id: string, payload: LotPayload) => (await axiosInstance.put<ApiData<StokLot>>(`${API_URL}/lot/${id}`, payload)).data,
  deleteLot: async (id: string) => (await axiosInstance.delete<ApiData<null>>(`${API_URL}/lot/${id}`)).data,

  // Barang keluar & riwayat
  barangKeluar: async (payload: BarangKeluarPayload) =>
    (await axiosInstance.post<ApiData<PengeluaranStok>>(`${API_URL}/barang-keluar`, payload)).data,
  getRiwayat: async (params?: RiwayatParams) =>
    (await axiosInstance.get<PaginatedResponse<PengeluaranStok> & { summary: RiwayatSummary }>(`${API_URL}/riwayat`, { params: cleanParams(params) })).data,
  getTransaksi: async (id: string) => (await axiosInstance.get<ApiData<PengeluaranStok>>(`${API_URL}/riwayat/${id}`)).data,
  putuskanPenyimpangan: async (id: string, disetujui: boolean, catatan?: string) =>
    (await axiosInstance.post<ApiData<PengeluaranStok>>(`${API_URL}/riwayat/${id}/approval`, { disetujui, catatan })).data,

  // Pengaturan
  getSetting: async () => (await axiosInstance.get<ApiData<FifoFefoSetting>>(`${API_URL}/setting`)).data,
  updateSetting: async (payload: SettingPayload) =>
    (await axiosInstance.put<ApiData<FifoFefoSetting>>(`${API_URL}/setting`, payload)).data,
  getKategori: async () => (await axiosInstance.get<ApiData<FifoFefoKategori[]>>(`${API_URL}/kategori`)).data,
  createKategori: async (payload: KategoriPayload) =>
    (await axiosInstance.post<ApiData<FifoFefoKategori>>(`${API_URL}/kategori`, payload)).data,
  updateKategori: async (id: string, payload: Partial<KategoriPayload>) =>
    (await axiosInstance.put<ApiData<FifoFefoKategori>>(`${API_URL}/kategori/${id}`, payload)).data,
  deleteKategori: async (id: string) => (await axiosInstance.delete<ApiData<null>>(`${API_URL}/kategori/${id}`)).data,
};
