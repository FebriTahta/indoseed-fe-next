/** Padanan `constants/roles.constants.ts` di backend. */
export const ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN: 'admin',
  QC_SUPERVISOR: 'qc_supervisor',
  PENGUJI: 'penguji',
} as const;

export const PENGUJI_MANAGER_ROLES: string[] = [ROLES.SUPERADMIN, ROLES.ADMIN];
export const REVIEWER_ROLES: string[] = [ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.QC_SUPERVISOR];
/** Padanan FIFO_ADMIN_ROLES / FIFO_APPROVER_ROLES di backend (`constants/fifoFefo.constants.ts`). */
export const FIFO_ADMIN_ROLES: string[] = [ROLES.SUPERADMIN, ROLES.ADMIN];
export const FIFO_APPROVER_ROLES: string[] = [ROLES.SUPERADMIN, ROLES.ADMIN];
/** Padanan EXPIRED_ADMIN_ROLES / EXPIRED_APPROVER_ROLES di backend (`constants/monitoringExpired.constants.ts`). */
export const EXPIRED_ADMIN_ROLES: string[] = [ROLES.SUPERADMIN, ROLES.ADMIN];
export const EXPIRED_APPROVER_ROLES: string[] = [ROLES.SUPERADMIN, ROLES.ADMIN];

const ROLE_LABEL: Record<string, string> = {
  [ROLES.SUPERADMIN]: 'Superadmin',
  [ROLES.ADMIN]: 'Admin',
  [ROLES.QC_SUPERVISOR]: 'QC Supervisor',
  [ROLES.PENGUJI]: 'Penguji',
};

/** Nama role yang ramah dibaca, mis. "qc_supervisor" → "QC Supervisor". */
export const roleLabel = (role?: string | null) =>
  role ? ROLE_LABEL[role] || role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '';

export const hasAnyRole = (roles: string[], allowed: string[]) => roles.some((r) => allowed.includes(r));

/** Padanan PENGUJI_PERAN di backend (`constants/qc.constants.ts`). Satu penguji boleh memiliki beberapa peran. */
export const PENGUJI_PERAN = {
  BUAT_PERMINTAAN: 'BUAT_PERMINTAAN',
  PENGUJIAN: 'PENGUJIAN',
  APPROVE_HASIL: 'APPROVE_HASIL',
  APPROVE_RELEASE: 'APPROVE_RELEASE',
} as const;

export type PengujiPeranKode = (typeof PENGUJI_PERAN)[keyof typeof PENGUJI_PERAN];

export const PENGUJI_PERAN_OPTIONS: { value: PengujiPeranKode; label: string; deskripsi: string }[] = [
  { value: PENGUJI_PERAN.BUAT_PERMINTAAN, label: 'Buat Permintaan Pengujian', deskripsi: 'Mengajukan, mengubah & menghapus permintaan miliknya' },
  { value: PENGUJI_PERAN.PENGUJIAN, label: 'Melakukan Pengujian', deskripsi: 'Menerima sampel, mengisi hasil & submit review' },
  { value: PENGUJI_PERAN.APPROVE_HASIL, label: 'Approve Hasil Pengujian', deskripsi: 'Menyetujui / mengembalikan hasil uji penguji lain' },
  { value: PENGUJI_PERAN.APPROVE_RELEASE, label: 'Approve Release', deskripsi: 'Release benih & tindak lanjut kasus Hold / Reject' },
];

export const peranLabel = (peran: string) => PENGUJI_PERAN_OPTIONS.find((o) => o.value === peran)?.label ?? peran;
