import axiosInstance from '@/app/lib/axios';
import { cleanParams } from '@/app/services/permintaanPengujianService';
import { PaginatedResponse } from '@/app/types/qc';
import {
  AturanKategori,
  AturanPayload,
  ExpiredSetting,
  ExpiredSettingPayload,
  LotExpired,
  LotExpiredDetail,
  LotExpiredParams,
  MonitoringExpiredMeta,
  RingkasanExpired,
  RiwayatExpiredParams,
  SelesaiPayload,
  TindakLanjutExpired,
  TindakLanjutParams,
  TindakLanjutPayload,
} from '@/app/types/monitoringExpired';

type ApiData<T> = { success: boolean; data: T; message?: string };

const API_URL = '/gudang/monitoring-expired';

export const monitoringExpiredService = {
  getMeta: async () => (await axiosInstance.get<ApiData<MonitoringExpiredMeta>>(`${API_URL}/meta`)).data,
  getRingkasan: async () => (await axiosInstance.get<ApiData<RingkasanExpired>>(`${API_URL}/ringkasan`)).data,

  // Daftar lot
  getLots: async (params?: LotExpiredParams) =>
    (await axiosInstance.get<PaginatedResponse<LotExpired>>(`${API_URL}/lot`, { params: cleanParams(params) })).data,
  getLot: async (id: string) => (await axiosInstance.get<ApiData<LotExpiredDetail>>(`${API_URL}/lot/${id}`)).data,

  // Tindak lanjut
  getTindakLanjut: async (params?: TindakLanjutParams) =>
    (await axiosInstance.get<PaginatedResponse<LotExpired>>(`${API_URL}/tindak-lanjut`, { params: cleanParams(params) })).data,
  ajukan: async (payload: TindakLanjutPayload) =>
    (await axiosInstance.post<ApiData<TindakLanjutExpired>>(`${API_URL}/tindak-lanjut`, payload)).data,
  putuskan: async (id: string, disetujui: boolean, catatan?: string) =>
    (await axiosInstance.post<ApiData<TindakLanjutExpired>>(`${API_URL}/tindak-lanjut/${id}/approval`, { disetujui, catatan })).data,
  selesaikan: async (id: string, payload: SelesaiPayload) =>
    (await axiosInstance.post<ApiData<TindakLanjutExpired>>(`${API_URL}/tindak-lanjut/${id}/selesai`, payload)).data,

  // Riwayat
  getRiwayat: async (params?: RiwayatExpiredParams) =>
    (await axiosInstance.get<PaginatedResponse<TindakLanjutExpired> & { summary: Record<string, number> }>(`${API_URL}/riwayat`, { params: cleanParams(params) })).data,
  getRiwayatById: async (id: string) => (await axiosInstance.get<ApiData<TindakLanjutExpired>>(`${API_URL}/riwayat/${id}`)).data,

  // Pengaturan
  getSetting: async () => (await axiosInstance.get<ApiData<ExpiredSetting>>(`${API_URL}/setting`)).data,
  updateSetting: async (payload: ExpiredSettingPayload) =>
    (await axiosInstance.put<ApiData<ExpiredSetting>>(`${API_URL}/setting`, payload)).data,
  getAturan: async () => (await axiosInstance.get<ApiData<AturanKategori[]>>(`${API_URL}/aturan`)).data,
  createAturan: async (payload: AturanPayload) => (await axiosInstance.post<ApiData<AturanKategori>>(`${API_URL}/aturan`, payload)).data,
  updateAturan: async (id: string, payload: Partial<Omit<AturanPayload, 'kategori'>>) =>
    (await axiosInstance.put<ApiData<AturanKategori>>(`${API_URL}/aturan/${id}`, payload)).data,
  deleteAturan: async (id: string) => (await axiosInstance.delete<ApiData<null>>(`${API_URL}/aturan/${id}`)).data,
};
