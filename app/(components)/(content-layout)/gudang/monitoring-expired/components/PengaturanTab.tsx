"use client";

import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import CrudModal from "@/app/(components)/(content-layout)/shared/CrudModal";
import { useConfirm } from "@/app/(components)/(content-layout)/shared/ConfirmDialog";
import { DeleteIconButton, EditIconButton } from "@/app/(components)/(content-layout)/shared/ActionButtons";
import { buttonClass } from "@/app/(components)/(content-layout)/shared/buttonStyles";
import QcCard from "../../../qc/shared/QcCard";
import QcSelect from "../../../qc/shared/QcSelect";
import QcMultiSelect from "../../../qc/shared/QcMultiSelect";
import QcStatusBadge from "../../../qc/shared/QcStatusBadge";
import { monitoringExpiredService } from "@/app/services/monitoringExpiredService";
import { AturanKategori, AturanPayload, ExpiredSetting, ExpiredSettingPayload, MonitoringExpiredMeta } from "@/app/types/monitoringExpired";
import { formatDateTime, getErrorMessage } from "@/app/lib/format";
import { roleLabel } from "@/app/lib/roles";
import { Option, Toggle } from "./shared";

const toPayload = (s: ExpiredSetting): ExpiredSettingPayload => ({
  hariPeringatan: s.hariPeringatan,
  hariKritis: s.hariKritis,
  hariBlokir: s.hariBlokir,
  notifPeringatan: s.notifPeringatan,
  notifKritis: s.notifKritis,
  notifExpired: s.notifExpired,
  penerimaNotifikasi: s.penerimaNotifikasi,
  tindakanPeringatan: s.tindakanPeringatan,
  tindakanKritis: s.tindakanKritis,
  tindakanExpired: s.tindakanExpired,
});

const STATUS_OPTIONS: Option[] = [
  { value: "Aktif", label: "Aktif" },
  { value: "Nonaktif", label: "Nonaktif" },
];
const labelClass = "block text-xs font-semibold text-gray-700 mb-1";

/** Validasi batas: kritis < peringatan, blokir < kritis. */
const cekBatas = (peringatan: number, kritis: number, blokir?: number) => {
  if (!Number.isInteger(peringatan) || peringatan < 1) return "Batas peringatan minimal 1 hari.";
  if (!Number.isInteger(kritis) || kritis < 1) return "Batas kritis minimal 1 hari.";
  if (kritis >= peringatan) return "Batas kritis harus lebih kecil dari batas peringatan.";
  if (blokir !== undefined && (!Number.isInteger(blokir) || blokir < 0)) return "Blokir otomatis minimal 0 hari.";
  if (blokir !== undefined && blokir >= kritis) return "Blokir otomatis harus lebih kecil dari batas kritis.";
  return null;
};

function InputHari({ id, label, info, value, onChange, disabled, min = 0 }: { id: string; label: string; info: string; value: number; onChange: (v: number) => void; disabled?: boolean; min?: number }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-gray-100 last:border-0">
      <label htmlFor={id} className="text-[13px] text-gray-800 flex items-center gap-1.5 mb-0">
        {label}
        <i className="ri-information-line text-sky-600 cursor-help" title={info}></i>
      </label>
      <div className="flex w-36 shrink-0">
        <input
          id={id}
          type="number"
          min={min}
          step={1}
          disabled={disabled}
          value={Number.isNaN(value) ? "" : value}
          onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
          className="w-full rounded-l-md border border-gray-300 px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-gray-50"
        />
        <span className="rounded-r-md border border-l-0 border-gray-300 bg-gray-50 px-3 py-1.5 text-sm text-gray-600">hari</span>
      </div>
    </div>
  );
}

function BarisToggle({ id, label, checked, onChange, disabled }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 border-b border-gray-100 last:border-0">
      <label htmlFor={id} className="text-[13px] text-gray-800 mb-0">
        {label}
      </label>
      <Toggle id={id} label={label} checked={checked} disabled={disabled} onChange={onChange} />
    </div>
  );
}

interface Props {
  meta: MonitoringExpiredMeta | null;
  canManage: boolean;
  /** Dipanggil setelah pengaturan / aturan berubah agar KPI & daftar dimuat ulang. */
  onChanged: () => void;
}

type AturanForm = Omit<AturanPayload, "batasPeringatan" | "batasKritis"> & { id?: string; batasPeringatan: string; batasKritis: string };

export default function PengaturanTab({ meta, canManage, onChanged }: Props) {
  const confirm = useConfirm();
  const [setting, setSetting] = useState<ExpiredSetting | null>(null);
  const [form, setForm] = useState<ExpiredSettingPayload | null>(null);
  const [aturan, setAturan] = useState<AturanKategori[]>([]);
  const [saving, setSaving] = useState(false);
  const [aturanForm, setAturanForm] = useState<AturanForm | null>(null);
  const [savingAturan, setSavingAturan] = useState(false);
  const [aturanError, setAturanError] = useState<string | null>(null);

  const load = useCallback(() => {
    monitoringExpiredService
      .getSetting()
      .then((res) => {
        setSetting(res.data);
        setForm(toPayload(res.data));
      })
      .catch((err) => toast.error(getErrorMessage(err, "Gagal memuat pengaturan")));
    monitoringExpiredService
      .getAturan()
      .then((res) => setAturan(res.data))
      .catch((err) => toast.error(getErrorMessage(err, "Gagal memuat aturan kategori")));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const readOnly = !canManage;
  const set = <K extends keyof ExpiredSettingPayload>(key: K, value: ExpiredSettingPayload[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));
  const dirty = Boolean(setting && form && JSON.stringify(toPayload(setting)) !== JSON.stringify(form));
  const tindakanOptions: Option[] = (meta?.jenisTindakan ?? []).map((j) => ({ value: j.kode, label: j.kode }));
  const roleOptions: Option[] = (meta?.roles ?? []).map((r) => ({ value: r, label: roleLabel(r) }));
  const kategoriTersedia: Option[] = (meta?.kategori ?? []).filter((k) => !aturan.some((a) => a.kategori === k.kode)).map((k) => ({ value: k.kode, label: k.nama }));

  const simpan = async () => {
    if (!form) return;
    const salah = cekBatas(form.hariPeringatan, form.hariKritis, form.hariBlokir);
    if (salah) return toast.error(salah);
    setSaving(true);
    try {
      const res = await monitoringExpiredService.updateSetting(form);
      toast.success(res.message || "Pengaturan tersimpan");
      setSetting(res.data);
      setForm(toPayload(res.data));
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal menyimpan pengaturan"));
    } finally {
      setSaving(false);
    }
  };

  const bukaAturan = (a?: AturanKategori) => {
    setAturanError(null);
    setAturanForm(
      a
        ? { id: a.id, kategori: a.kategori, batasPeringatan: String(a.batasPeringatan), batasKritis: String(a.batasKritis), tindakanDefault: a.tindakanDefault, notifikasi: a.notifikasi, status: a.status }
        : {
            kategori: kategoriTersedia[0]?.value ?? "",
            batasPeringatan: String(setting?.hariPeringatan ?? 90),
            batasKritis: String(setting?.hariKritis ?? 30),
            tindakanDefault: setting?.tindakanKritis ?? "Evaluasi",
            notifikasi: true,
            status: "Aktif",
          }
    );
  };

  const simpanAturan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aturanForm) return;
    setAturanError(null);
    if (!aturanForm.kategori) return setAturanError("Pilih kategori barang.");
    const peringatan = Number(aturanForm.batasPeringatan);
    const kritis = Number(aturanForm.batasKritis);
    const salah = cekBatas(peringatan, kritis);
    if (salah) return setAturanError(salah);
    setSavingAturan(true);
    try {
      const { id, kategori, ...rest } = aturanForm;
      const payload = { ...rest, batasPeringatan: peringatan, batasKritis: kritis };
      const res = id ? await monitoringExpiredService.updateAturan(id, payload) : await monitoringExpiredService.createAturan({ kategori, ...payload });
      toast.success(res.message || "Aturan tersimpan");
      setAturanForm(null);
      load();
      onChanged();
    } catch (err) {
      setAturanError(getErrorMessage(err, "Gagal menyimpan aturan"));
    } finally {
      setSavingAturan(false);
    }
  };

  const toggleNotifAturan = async (a: AturanKategori, notifikasi: boolean) => {
    try {
      const res = await monitoringExpiredService.updateAturan(a.id, { notifikasi });
      setAturan((list) => list.map((x) => (x.id === a.id ? res.data : x)));
      toast.success(`Notifikasi ${a.namaKategori} ${notifikasi ? "diaktifkan" : "dimatikan"}`);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mengubah notifikasi"));
    }
  };

  const hapusAturan = async (a: AturanKategori) => {
    const ok = await confirm({
      title: `Hapus aturan ${a.namaKategori}?`,
      message: "Lot kategori ini akan kembali memakai batas peringatan global.",
      tone: "danger",
      confirmText: "Ya, Hapus",
    });
    if (!ok) return;
    try {
      const res = await monitoringExpiredService.deleteAturan(a.id);
      toast.success(res.message || "Aturan dihapus");
      load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal menghapus aturan"));
    }
  };

  if (!form) return <div className="bg-white rounded-xl border border-gray-100 p-6 text-sm text-gray-400">Memuat pengaturan...</div>;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h5 className="text-base font-bold text-gray-800 mb-0.5">Pengaturan Monitoring Expired</h5>
            <p className="text-xs text-gray-500 mb-0">Kelola parameter, batas peringatan, notifikasi, dan aturan penanganan barang mendekati atau kedaluwarsa.</p>
            {setting?.diubahOleh && <p className="text-[11px] text-gray-400 mb-0 mt-1">Terakhir diubah {setting.diubahOleh} • {formatDateTime(setting.updatedAt)}</p>}
          </div>
          {canManage ? (
            <div className="flex gap-2">
              <button type="button" className={buttonClass("outline")} disabled={!dirty || saving} onClick={() => setting && setForm(toPayload(setting))}>
                <i className="ri-arrow-go-back-line"></i> Batalkan
              </button>
              <button type="button" className={buttonClass("primary")} disabled={!dirty || saving} onClick={simpan}>
                {saving ? <i className="ri-loader-4-line animate-spin"></i> : <i className="ri-save-line"></i>} Simpan Pengaturan
              </button>
            </div>
          ) : (
            <span className="rounded-md bg-gray-100 px-2.5 py-1 text-[11px] text-gray-600">
              <i className="ri-lock-line"></i> Hanya Admin / Superadmin yang dapat mengubah
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <QcCard title="Batas Peringatan (Sisa Umur)" icon="ri-settings-3-line" className="!shadow-none">
            <InputHari id="set-peringatan" label="Peringatan (Warning)" info="Lot dengan sisa umur ≤ nilai ini berstatus Peringatan." value={form.hariPeringatan} onChange={(v) => set("hariPeringatan", v)} disabled={readOnly} min={1} />
            <InputHari id="set-kritis" label="Kritis (Critical)" info="Lot dengan sisa umur ≤ nilai ini berstatus Kritis." value={form.hariKritis} onChange={(v) => set("hariKritis", v)} disabled={readOnly} min={1} />
            <InputHari
              id="set-blokir"
              label="Blokir Otomatis (Expired)"
              info="Lot dengan sisa umur ≤ nilai ini dianggap Expired dan diblokir dari pengeluaran FIFO / FEFO (bila blokir expired aktif). 0 = sejak tanggal expired."
              value={form.hariBlokir}
              onChange={(v) => set("hariBlokir", v)}
              disabled={readOnly}
            />
          </QcCard>

          <QcCard title="Pengaturan Notifikasi" icon="ri-notification-3-line" className="!shadow-none">
            <BarisToggle id="notif-peringatan" label={`Kirim notifikasi saat lot memasuki status Peringatan (≤ ${form.hariPeringatan || "-"} hari)`} checked={form.notifPeringatan} onChange={(v) => set("notifPeringatan", v)} disabled={readOnly} />
            <BarisToggle id="notif-kritis" label={`Kirim notifikasi saat lot memasuki status Kritis (≤ ${form.hariKritis || "-"} hari)`} checked={form.notifKritis} onChange={(v) => set("notifKritis", v)} disabled={readOnly} />
            <BarisToggle id="notif-expired" label="Kirim notifikasi saat barang sudah Expired" checked={form.notifExpired} onChange={(v) => set("notifExpired", v)} disabled={readOnly} />
          </QcCard>

          <QcCard title="Aturan Penanganan Default" icon="ri-stack-line" className="!shadow-none">
            {(
              [
                ["tindakanPeringatan", "Status Peringatan"],
                ["tindakanKritis", "Status Kritis"],
                ["tindakanExpired", "Status Expired"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-b border-gray-100 last:border-0">
                <label htmlFor={`set-${key}`} className="text-[13px] text-gray-800 mb-0">
                  {label}
                </label>
                <div className="sm:w-56">
                  <QcSelect id={`set-${key}`} options={tindakanOptions} value={form[key]} onChange={(v) => v && set(key, v)} isDisabled={readOnly} />
                </div>
              </div>
            ))}
            <p className="mt-2 mb-0 text-[11px] text-gray-500">Status Kritis memakai penanganan default kategori bila kategori memiliki aturan aktif.</p>
          </QcCard>

          <QcCard title="Penerima Notifikasi" icon="ri-team-line" className="!shadow-none">
            <QcMultiSelect id="set-penerima" options={roleOptions} value={form.penerimaNotifikasi} onChange={(v) => set("penerimaNotifikasi", v)} placeholder="Pilih role penerima" isDisabled={readOnly} />
            <p className="mt-2 mb-0 text-[11px] text-gray-500">Pengguna dengan role ini melihat ringkasan notifikasi lot peringatan / kritis / expired di halaman Monitoring Expired.</p>
          </QcCard>
        </div>
      </div>

      <QcCard
        title="Aturan per Kategori Barang"
        icon="ri-file-list-3-line"
        action={
          canManage && (
            <button type="button" className={buttonClass("outline")} onClick={() => bukaAturan()} disabled={!kategoriTersedia.length} title={kategoriTersedia.length ? undefined : "Semua kategori sudah memiliki aturan"}>
              <i className="ri-add-line"></i> Tambah Aturan
            </button>
          )
        }
      >
        <div className="overflow-x-auto rounded-md border border-gray-100">
          <table className="min-w-full text-xs">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3 text-left">No.</th>
                <th className="p-3 text-left">Kategori Barang</th>
                <th className="p-3 text-center">Batas Peringatan</th>
                <th className="p-3 text-center">Batas Kritis</th>
                <th className="p-3 text-center">Penanganan Default (Kritis)</th>
                <th className="p-3 text-center">Notifikasi</th>
                <th className="p-3 text-center">Status</th>
                {canManage && <th className="p-3 text-center">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {aturan.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-gray-400">
                    Belum ada aturan kategori — semua lot memakai batas global.
                  </td>
                </tr>
              ) : (
                aturan.map((a, i) => (
                  <tr key={a.id} className="border-t border-gray-100">
                    <td className="p-3">{i + 1}</td>
                    <td className="p-3 font-medium text-gray-800">{a.namaKategori}</td>
                    <td className="p-3 text-center">{a.batasPeringatan} hari</td>
                    <td className="p-3 text-center">{a.batasKritis} hari</td>
                    <td className="p-3 text-center">{a.tindakanDefault}</td>
                    <td className="p-3">
                      <div className="flex justify-center">
                        <Toggle id={`notif-${a.id}`} label={`Notifikasi ${a.namaKategori}`} checked={a.notifikasi} disabled={readOnly} onChange={(v) => toggleNotifAturan(a, v)} />
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <QcStatusBadge status={a.status} />
                    </td>
                    {canManage && (
                      <td className="p-3">
                        <div className="flex justify-center gap-1.5">
                          <EditIconButton onClick={() => bukaAturan(a)} />
                          <DeleteIconButton onClick={() => hapusAturan(a)} />
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </QcCard>

      <CrudModal
        isOpen={Boolean(aturanForm)}
        onClose={() => setAturanForm(null)}
        title={aturanForm?.id ? "Ubah Aturan Kategori" : "Tambah Aturan Kategori"}
        onSubmit={simpanAturan}
        isLoading={savingAturan}
        submitText="Simpan Aturan"
      >
        {aturanForm && (
          <div className="space-y-3">
            <div>
              <label htmlFor="atr-kategori" className={labelClass}>
                Kategori Barang <span className="text-rose-500">*</span>
              </label>
              <QcSelect
                id="atr-kategori"
                options={aturanForm.id ? (meta?.kategori ?? []).map((k) => ({ value: k.kode, label: k.nama })) : kategoriTersedia}
                value={aturanForm.kategori}
                onChange={(v) => setAturanForm((f) => (f ? { ...f, kategori: v ?? "" } : f))}
                isDisabled={Boolean(aturanForm.id)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="atr-peringatan" className={labelClass}>
                  Batas Peringatan (hari) <span className="text-rose-500">*</span>
                </label>
                <input id="atr-peringatan" type="number" min={1} className="form-control w-full text-sm" value={aturanForm.batasPeringatan} onChange={(e) => setAturanForm((f) => (f ? { ...f, batasPeringatan: e.target.value } : f))} />
              </div>
              <div>
                <label htmlFor="atr-kritis" className={labelClass}>
                  Batas Kritis (hari) <span className="text-rose-500">*</span>
                </label>
                <input id="atr-kritis" type="number" min={1} className="form-control w-full text-sm" value={aturanForm.batasKritis} onChange={(e) => setAturanForm((f) => (f ? { ...f, batasKritis: e.target.value } : f))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="atr-tindakan" className={labelClass}>
                  Penanganan Default (Kritis)
                </label>
                <QcSelect id="atr-tindakan" options={tindakanOptions} value={aturanForm.tindakanDefault} onChange={(v) => v && setAturanForm((f) => (f ? { ...f, tindakanDefault: v } : f))} />
              </div>
              <div>
                <label htmlFor="atr-status" className={labelClass}>
                  Status
                </label>
                <QcSelect id="atr-status" options={STATUS_OPTIONS} value={aturanForm.status} onChange={(v) => v && setAturanForm((f) => (f ? { ...f, status: v as AturanForm["status"] } : f))} />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-md border border-gray-100 px-3 py-2">
              <span className="text-[13px] text-gray-800">Notifikasi untuk kategori ini</span>
              <Toggle id="atr-notif" label="Notifikasi kategori" checked={aturanForm.notifikasi} onChange={(v) => setAturanForm((f) => (f ? { ...f, notifikasi: v } : f))} />
            </div>
            <p className="mb-0 text-[11px] text-gray-500">Aturan nonaktif diabaikan; lot kategori ini memakai batas global.</p>
            {aturanError && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{aturanError}</div>}
          </div>
        )}
      </CrudModal>
    </div>
  );
}
