import api from '@/app/lib/axios';
import {
  LotCandidate,
  OpnameOptionsData,
  StokOpname,
  StokOpnameRiwayat,
  StokOpnameStats,
} from '@/app/types/stokOpname';

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api';

export const stokOpnameService = {
  getOptions: async (): Promise<{ status: string; data: OpnameOptionsData }> => {
    const res = await api.get(`${baseUrl}/gudang/stok-opname/options`);
    return res.data;
  },

  getNextKode: async (): Promise<{ status: string; data: { noOpname: string } }> => {
    const res = await api.get(`${baseUrl}/gudang/stok-opname/next-kode`);
    return res.data;
  },

  getLotCandidates: async (params: {
    gudangId?: string;
    rakId?: string;
    kategori?: string;
    search?: string;
    rentangData?: string;
    includeGudangLots?: boolean;
  }): Promise<{ status: string; data: LotCandidate[] }> => {
    const res = await api.get(`${baseUrl}/gudang/stok-opname/lot-candidates`, { params });
    return res.data;
  },

  getStats: async (): Promise<{ status: string; data: StokOpnameStats }> => {
    const res = await api.get(`${baseUrl}/gudang/stok-opname/stats`);
    return res.data;
  },

  getList: async (params?: {
    search?: string;
    gudangId?: string;
    rakId?: string;
    kategori?: string;
    status?: string;
    periode?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{
    status: string;
    data: StokOpname[];
    pagination: {
      totalItems: number;
      totalPages: number;
      currentPage: number;
      pageSize: number;
    };
  }> => {
    const res = await api.get(`${baseUrl}/gudang/stok-opname`, { params });
    return res.data;
  },

  getRiwayatAll: async (params?: {
    page?: number;
    pageSize?: number;
    search?: string;
  }): Promise<{
    status: string;
    data: StokOpnameRiwayat[];
    pagination: {
      totalItems: number;
      totalPages: number;
      currentPage: number;
      pageSize: number;
    };
  }> => {
    const res = await api.get(`${baseUrl}/gudang/stok-opname/riwayat`, { params });
    return res.data;
  },

  getById: async (id: string): Promise<{ status: string; data: StokOpname }> => {
    const res = await api.get(`${baseUrl}/gudang/stok-opname/${id}`);
    return res.data;
  },

  create: async (payload: any): Promise<{ status: string; message: string; data: StokOpname }> => {
    const res = await api.post(`${baseUrl}/gudang/stok-opname`, payload);
    return res.data;
  },

  updateCounts: async (
    id: string,
    payload: {
      items: { id: string; stokFisik: number | null; catatanItem?: string | null; sudahDihitung?: boolean }[];
      nextStatus?: string;
      catatan?: string | null;
    }
  ): Promise<{ status: string; message: string; data: StokOpname }> => {
    const res = await api.put(`${baseUrl}/gudang/stok-opname/${id}/counts`, payload);
    return res.data;
  },

  processAction: async (
    id: string,
    payload: {
      action: 'VERIFIKASI' | 'AJUKAN_APPROVAL' | 'APPROVE' | 'REJECT' | 'RECOUNT';
      catatan?: string | null;
      pelakuNama?: string | null;
    }
  ): Promise<{ status: string; message: string; data: StokOpname }> => {
    const res = await api.post(`${baseUrl}/gudang/stok-opname/${id}/action`, payload);
    return res.data;
  },

  delete: async (id: string): Promise<{ status: string; message: string }> => {
    const res = await api.delete(`${baseUrl}/gudang/stok-opname/${id}`);
    return res.data;
  },
};

export default stokOpnameService;
