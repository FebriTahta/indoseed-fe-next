import api from '@/app/lib/axios';
import {
  StokBenihBersihItem,
  NonBenihStokItem,
  ManajemenStokStats,
  KartuStokItem,
  ManajemenStokTab,
} from '../types/manajemenStok';

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api';

export const manajemenStokService = {
  getManajemenStokList: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    tab?: ManajemenStokTab;
    gudang?: string;
    lokasi?: string;
    statusQc?: string;
    varietas?: string;
  }) => {
    const response = await api.get(`${baseUrl}/gudang/manajemen-stok`, { params });
    return response.data;
  },

  getStats: async () => {
    const response = await api.get(`${baseUrl}/gudang/manajemen-stok/stats`);
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get(`${baseUrl}/gudang/manajemen-stok/${id}`);
    return response.data;
  },

  getKartuStok: async (lot: string) => {
    const response = await api.get(`${baseUrl}/gudang/manajemen-stok/kartu-stok/${lot}`);
    return response.data;
  },
};

export const barangMasukService = {
  getList: async (params?: {
    search?: string;
    kategori?: string;
    sumber?: string;
    statusPenerimaan?: string;
    lokasi?: string;
    page?: number;
    pageSize?: number;
  }) => {
    const response = await api.get(`${baseUrl}/gudang/barang-masuk`, { params });
    return response.data;
  },

  getStats: async () => {
    const response = await api.get(`${baseUrl}/gudang/barang-masuk/stats`);
    return response.data;
  },

  getNextKode: async () => {
    const response = await api.get(`${baseUrl}/gudang/barang-masuk/next-kode`);
    return response.data;
  },

  getOptions: async () => {
    const response = await api.get(`${baseUrl}/gudang/barang-masuk/options`);
    return response.data;
  },

  getReferensiRelease: async () => {
    const response = await api.get(`${baseUrl}/gudang/barang-masuk/referensi-release`);
    return response.data;
  },

  create: async (payload: any) => {
    const response = await api.post(`${baseUrl}/gudang/barang-masuk`, payload);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete(`${baseUrl}/gudang/barang-masuk/${id}`);
    return response.data;
  },
};

