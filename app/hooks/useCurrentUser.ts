import { useEffect, useMemo, useState } from 'react';
import { getTokenPayload, getUserPeran, getUserRoles, TokenPayload } from '@/app/lib/auth';
import { EXPIRED_ADMIN_ROLES, EXPIRED_APPROVER_ROLES, FIFO_ADMIN_ROLES, FIFO_APPROVER_ROLES, hasAnyRole, PENGUJI_MANAGER_ROLES, PENGUJI_PERAN, REVIEWER_ROLES, ROLES } from '@/app/lib/roles';
import { authService, CurrentUser } from '@/app/services/authService';

/** Cache profil per token agar banyak komponen tidak memanggil /auth/me berulang. */
let profileCache: { token: string; promise: Promise<CurrentUser | null> } | null = null;

const loadProfile = () => {
  const token = typeof window === 'undefined' ? null : localStorage.getItem('token');
  if (!token) return Promise.resolve(null);
  if (profileCache?.token !== token) {
    profileCache = {
      token,
      promise: authService
        .me()
        .then((res) => res.data)
        .catch(() => null),
    };
  }
  return profileCache.promise;
};

/**
 * User yang sedang login. Role & izin dibaca langsung dari token (sinkron setelah mount),
 * profil lengkap (mis. data penguji) dimuat dari /auth/me.
 */
export function useCurrentUser() {
  const [payload, setPayload] = useState<TokenPayload | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [tokenPeran, setTokenPeran] = useState<string[]>([]);
  const [profile, setProfile] = useState<CurrentUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    setPayload(getTokenPayload());
    setRoles(getUserRoles());
    setTokenPeran(getUserPeran());
    setReady(true);
    loadProfile().then((p) => active && setProfile(p));
    return () => {
      active = false;
    };
  }, []);

  return useMemo(() => {
    // Akun penguji murni (dibatasi oleh perannya, selaras isRestrictedUser di backend); role lain memakai aturan role.
    const isPenguji = roles.length > 0 && roles.every((r) => r === ROLES.PENGUJI);
    // Peran terbaru dari profil (/auth/me), sementara memakai peran di token.
    const peran = profile?.penguji?.peran ?? tokenPeran;
    const punya = (p: string) => isPenguji && peran.includes(p);
    return {
      ready,
      roles,
      peran,
      profile,
      username: payload?.username,
      impersonatedBy: payload?.impersonatedBy ?? null,
      isSuperadmin: roles.includes(ROLES.SUPERADMIN),
      isPenguji,
      /** Penguji berperan "Melakukan Pengujian" (menerima sampel & mengisi hasil). */
      canUji: punya(PENGUJI_PERAN.PENGUJIAN),
      canCreatePermintaan: !isPenguji || punya(PENGUJI_PERAN.BUAT_PERMINTAAN),
      /** Setujui / tolak permintaan tetap wewenang role non-penguji. */
      canApprovePermintaan: !isPenguji,
      canReview: hasAnyRole(roles, REVIEWER_ROLES) || punya(PENGUJI_PERAN.APPROVE_HASIL),
      canRelease: hasAnyRole(roles, REVIEWER_ROLES) || punya(PENGUJI_PERAN.APPROVE_RELEASE),
      /** Id penguji milik user, untuk mencegah menyetujui hasil uji sendiri. */
      pengujiId: profile?.penguji?.id ?? null,
      canManagePenguji: hasAnyRole(roles, PENGUJI_MANAGER_ROLES),
      /** Kelola pengaturan FIFO / FEFO, kategori, dan lot persediaan. */
      canManageFifo: hasAnyRole(roles, FIFO_ADMIN_ROLES),
      /** Setujui / tolak barang keluar di luar prioritas (penyimpangan). */
      canApprovePenyimpangan: hasAnyRole(roles, FIFO_APPROVER_ROLES),
      /** Kelola pengaturan & aturan kategori Monitoring Expired. */
      canManageExpired: hasAnyRole(roles, EXPIRED_ADMIN_ROLES),
      /** Setujui / tolak tindak lanjut expired yang butuh approval. */
      canApproveExpired: hasAnyRole(roles, EXPIRED_APPROVER_ROLES),
    };
  }, [ready, roles, tokenPeran, profile, payload]);
}
