import axiosInstance from '@/app/lib/axios';
import { cleanParams } from '@/app/services/permintaanPengujianService';
import {
  HoldRejectSummary,
  KarantinaBenih,
  KarantinaListParams,
  KarantinaRiwayat,
  KarantinaScope,
  MonitoringKarantinaSummary,
  PaginatedResponse,
  ReleaseSummary,
} from '@/app/types/qc';

type ApiData<T> = { success: boolean; data: T; message?: string };

export interface TindakLanjutPayload {
  keputusan: 'Hold' | 'Reject';
  tindakLanjut: string;
  picTindakLanjut: string;
  targetTindakLanjut: string;
  catatan?: string | null;
}

const API_URL = '/qc/karantina';

export const karantinaService = {
  getList: async (params?: KarantinaListParams) =>
    (await axiosInstance.get<PaginatedResponse<KarantinaBenih>>(API_URL, { params: cleanParams(params) })).data,

  getById: async (id: string) => (await axiosInstance.get<ApiData<KarantinaBenih>>(`${API_URL}/${id}`)).data,

  getRiwayat: async (scope: KarantinaScope, limit = 5) =>
    (await axiosInstance.get<ApiData<KarantinaRiwayat[]>>(`${API_URL}/riwayat`, { params: { scope, limit } })).data,

  getMonitoringSummary: async () =>
    (await axiosInstance.get<ApiData<MonitoringKarantinaSummary>>(`${API_URL}/summary`)).data,

  getReleaseSummary: async () => (await axiosInstance.get<ApiData<ReleaseSummary>>(`${API_URL}/release/summary`)).data,

  getHoldRejectSummary: async () =>
    (await axiosInstance.get<ApiData<HoldRejectSummary>>(`${API_URL}/hold-reject/summary`)).data,

  approveRelease: async (id: string, catatan?: string) =>
    (await axiosInstance.post<ApiData<KarantinaBenih>>(`${API_URL}/${id}/release`, { catatan })).data,

  tindakLanjut: async (id: string, payload: TindakLanjutPayload) =>
    (await axiosInstance.put<ApiData<KarantinaBenih>>(`${API_URL}/${id}/tindak-lanjut`, payload)).data,

  selesaiKasus: async (id: string, catatan: string) =>
    (await axiosInstance.post<ApiData<KarantinaBenih>>(`${API_URL}/${id}/selesai`, { catatan })).data,
};
