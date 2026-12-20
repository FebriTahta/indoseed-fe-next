"use client";

import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import CrudModal from "@/app/(components)/(content-layout)/shared/CrudModal";
import { useConfirm } from "@/app/(components)/(content-layout)/shared/ConfirmDialog";
import { DeleteIconButton, EditIconButton } from "@/app/(components)/(content-layout)/shared/ActionButtons";
import { buttonClass } from "@/app/(components)/(content-layout)/shared/buttonStyles";
import QcCard from "../../../qc/shared/QcCard";
import QcSelect from "../../../qc/shared/QcSelect";
import QcStatusBadge from "../../../qc/shared/QcStatusBadge";
import { fifoFefoService } from "@/app/services/fifoFefoService";
import { FifoFefoKategori, FifoFefoSetting, KategoriPayload, MetodePengeluaran, SettingPayload } from "@/app/types/fifoFefo";
import { formatDateTime, getErrorMessage } from "@/app/lib/format";
import { Option, Toggle } from "./shared";

const METODE_OPTIONS: Option[] = [
  { value: "FEFO", label: "FEFO (Expired Terdekat)" },
  { value: "FIFO", label: "FIFO (Masuk Terawal)" },
];
const METODE_SINGKAT: Option[] = [
  { value: "FEFO", label: "FEFO" },
  { value: "FIFO", label: "FIFO" },
];
const STATUS_OPTIONS: Option[] = [
  { value: "Aktif", label: "Aktif" },
  { value: "Nonaktif", label: "Nonaktif" },
];

const toPayload = (s: FifoFefoSetting): SettingPayload => ({
  metodeSistem: s.metodeSistem,
  batasShelfLifeHari: s.batasShelfLifeHari,
  validasiKetat: s.validasiKetat,
  izinPenyimpangan: s.izinPenyimpangan,
  blokirExpired: s.blokirExpired,
  blokirStatusQc: s.blokirStatusQc,
  peringatanExpired: s.peringatanExpired,
  hariPeringatan: s.hariPeringatan,
});

const KATEGORI_KOSONG: KategoriPayload = { nama: "", kode: "", metode: "FIFO", keterangan: "", status: "Aktif" };
const labelClass = "block text-xs font-semibold text-gray-700 mb-1";

interface Props {
  canManage: boolean;
  /** Dipanggil setelah pengaturan / kategori berubah agar tab lain memuat ulang meta. */
  onChanged: () => void;
  /** Navigasi tab halaman, dirender sebagai header kartu pengaturan. */
  renderTabs: (action?: React.ReactNode) => React.ReactNode;
}

function BarisAturan({ title, desc, children }: { title: string; desc: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 py-3 border-b border-gray-100 last:border-0">
      <div className="sm:w-60 text-[13px] font-semibold text-gray-800">{title}</div>
      <div className="shrink-0">{children}</div>
      <div className="text-xs text-gray-600 flex-1">{desc}</div>
    </div>
  );
}

export default function PengaturanTab({ canManage, onChanged, renderTabs }: Props) {
  const confirm = useConfirm();
  const [setting, setSetting] = useState<FifoFefoSetting | null>(null);
  const [form, setForm] = useState<SettingPayload | null>(null);
  const [kategori, setKategori] = useState<FifoFefoKategori[]>([]);
  const [saving, setSaving] = useState(false);
  const [kategoriForm, setKategoriForm] = useState<(KategoriPayload & { id?: string }) | null>(null);
  const [savingKategori, setSavingKategori] = useState(false);

  const load = useCallback(() => {
    fifoFefoService
      .getSetting()
      .then((res) => {
        setSetting(res.data);
        setForm(toPayload(res.data));
      })
      .catch((err) => toast.error(getErrorMessage(err, "Gagal memuat pengaturan")));
    fifoFefoService
      .getKategori()
      .then((res) => setKategori(res.data))
      .catch((err) => toast.error(getErrorMessage(err, "Gagal memuat kategori")));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = <K extends keyof SettingPayload>(key: K, value: SettingPayload[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));
  const dirty = Boolean(setting && form && JSON.stringify(toPayload(setting)) !== JSON.stringify(form));
  const readOnly = !canManage;

  const simpan = async () => {
    if (!form) return;
    if (!(form.batasShelfLifeHari >= 1)) return toast.error("Batas minimal sisa umur minimal 1 hari.");
    if (!(form.hariPeringatan >= 1)) return toast.error("Hari peringatan minimal 1 hari.");
    if (form.hariPeringatan > form.batasShelfLifeHari) return toast.error("Hari peringatan tidak boleh melebihi batas minimal sisa umur.");
    setSaving(true);
    try {
      const res = await fifoFefoService.updateSetting(form);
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

  const ubahMetodeKategori = async (k: FifoFefoKategori, metode: MetodePengeluaran) => {
    if (metode === k.metode) return;
    try {
      const res = await fifoFefoService.updateKategori(k.id, { metode });
      toast.success(`Metode ${k.nama} diubah ke ${metode}`);
      setKategori((list) => list.map((x) => (x.id === k.id ? res.data : x)));
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mengubah metode"));
    }
  };

  const simpanKategori = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kategoriForm) return;
    if (!kategoriForm.nama.trim()) return toast.error("Nama kategori wajib diisi.");
    setSavingKategori(true);
    try {
      const { id, kode, ...rest } = kategoriForm;
      const res = id ? await fifoFefoService.updateKategori(id, rest) : await fifoFefoService.createKategori({ ...rest, kode: kode || null });
      toast.success(res.message || "Kategori tersimpan");
      setKategoriForm(null);
      load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal menyimpan kategori"));
    } finally {
      setSavingKategori(false);
    }
  };

  const hapusKategori = async (k: FifoFefoKategori) => {
    const ok = await confirm({
      title: `Hapus kategori ${k.nama}?`,
      message: "Kategori yang masih dipakai lot persediaan tidak dapat dihapus — nonaktifkan saja.",
      tone: "danger",
      confirmText: "Ya, Hapus",
    });
    if (!ok) return;
    try {
      const res = await fifoFefoService.deleteKategori(k.id);
      toast.success(res.message || "Kategori dihapus");
      load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal menghapus kategori"));
    }
  };

  if (!form)
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        {renderTabs()}
        <p className="p-4 text-sm text-gray-400 mb-0">Memuat pengaturan...</p>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        {renderTabs()}
        <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h5 className="font-semibold text-gray-900 mb-0.5">Pengaturan FIFO / FEFO</h5>
            <p className="text-xs text-gray-600 mb-0">Kelola metode pengeluaran persediaan per kategori barang dan aturan tambahan sesuai SOP perusahaan.</p>
            {setting?.updatedAt && (
              <p className="text-[11px] text-gray-400 mb-0 mt-1">
                Terakhir diubah {formatDateTime(setting.updatedAt)} oleh {setting.diubahOleh || "-"}
              </p>
            )}
          </div>
          {canManage ? (
            <div className="flex items-center gap-2">
              <button type="button" disabled={!dirty || saving} onClick={() => setting && setForm(toPayload(setting))} className={buttonClass("secondary")}>
                Batalkan
              </button>
              <button type="button" disabled={!dirty || saving} onClick={simpan} className={buttonClass("primary")}>
                {saving ? <i className="ri-loader-4-line animate-spin"></i> : <i className="ri-save-line"></i>} Simpan Pengaturan
              </button>
            </div>
          ) : (
            <span className="text-xs text-gray-500">
              <i className="ri-lock-line"></i> Hanya admin yang dapat mengubah pengaturan.
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 space-y-4 min-w-0">
          <QcCard
            title="Metode Default per Kategori Barang"
            icon="ri-settings-3-line"
            action={
              canManage && (
                <button type="button" onClick={() => setKategoriForm({ ...KATEGORI_KOSONG })} className={buttonClass("outline", "sm")}>
                  <i className="ri-add-line"></i> Tambah Kategori
                </button>
              )
            }
          >
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    {["No.", "Kategori Barang", "Metode Default", "Keterangan", "Status", ...(canManage ? ["Aksi"] : [])].map((h) => (
                      <th key={h} className="p-2.5 text-left font-semibold whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {kategori.map((k, i) => (
                    <tr key={k.id} className="border-t border-gray-100">
                      <td className="p-2.5">{i + 1}</td>
                      <td className="p-2.5 font-medium whitespace-nowrap">
                        {k.nama}
                        <div className="text-[10px] text-gray-400">{k.kode}</div>
                      </td>
                      <td className="p-2.5 w-32">
                        {canManage ? (
                          <QcSelect id={`metode-${k.id}`} options={METODE_SINGKAT} value={k.metode} onChange={(v) => v && ubahMetodeKategori(k, v as MetodePengeluaran)} className="text-xs" />
                        ) : (
                          <b>{k.metode}</b>
                        )}
                      </td>
                      <td className="p-2.5 min-w-[200px]">{k.keterangan || "-"}</td>
                      <td className="p-2.5"><QcStatusBadge status={k.status} /></td>
                      {canManage && (
                        <td className="p-2.5">
                          <div className="flex items-center gap-1.5">
                            <EditIconButton onClick={() => setKategoriForm({ id: k.id, nama: k.nama, kode: k.kode, metode: k.metode, keterangan: k.keterangan ?? "", status: k.status })} />
                            <DeleteIconButton onClick={() => hapusKategori(k)} />
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-gray-500 mt-2 mb-0">Kategori nonaktif mengikuti metode prioritas sistem ({form.metodeSistem}).</p>
          </QcCard>

          <QcCard title="Aturan & Validasi" icon="ri-clipboard-line">
            <BarisAturan title="Blokir Pengeluaran Barang Expired" desc="Tidak dapat mengeluarkan stok yang sudah kedaluwarsa.">
              <Toggle id="blokir-expired" label="Blokir pengeluaran barang expired" checked={form.blokirExpired} disabled={readOnly} onChange={(v) => set("blokirExpired", v)} />
            </BarisAturan>
            <BarisAturan title="Blokir Barang Status Hold / Karantina / Reject" desc="Lot dengan status QC selain Released tidak dapat digunakan dalam transaksi pengeluaran.">
              <Toggle id="blokir-status" label="Blokir barang hold / karantina / reject" checked={form.blokirStatusQc} disabled={readOnly} onChange={(v) => set("blokirStatusQc", v)} />
            </BarisAturan>
            <BarisAturan
              title="Peringatan Stok Mendekati Expired"
              desc={
                <span className="inline-flex flex-wrap items-center gap-2">
                  Tampilkan notifikasi untuk stok dengan sisa umur ≤
                  <input
                    type="number"
                    min={1}
                    aria-label="Hari peringatan"
                    className="form-control !w-20 !py-1 text-xs"
                    value={form.hariPeringatan}
                    disabled={readOnly || !form.peringatanExpired}
                    onChange={(e) => set("hariPeringatan", Number(e.target.value))}
                  />
                  hari.
                </span>
              }
            >
              <Toggle id="peringatan-expired" label="Peringatan stok mendekati expired" checked={form.peringatanExpired} disabled={readOnly} onChange={(v) => set("peringatanExpired", v)} />
            </BarisAturan>
          </QcCard>
        </div>

        <div className="xl:col-span-4">
          <QcCard title="Pengaturan Umum" icon="ri-settings-4-line" bodyClassName="space-y-4">
            <div>
              <label htmlFor="metode-sistem" className={labelClass}>Metode Prioritas Sistem</label>
              <QcSelect id="metode-sistem" options={METODE_OPTIONS} value={form.metodeSistem} isDisabled={readOnly} onChange={(v) => v && set("metodeSistem", v as MetodePengeluaran)} />
              <p className="text-[11px] text-gray-500 mt-1 mb-0">Dipakai untuk kategori yang belum diatur atau nonaktif.</p>
            </div>
            <div>
              <label htmlFor="shelf-life" className={labelClass}>
                Batas Minimal Sisa Umur (Shelf Life) <span className="text-rose-500">*</span>
              </label>
              <div className="flex">
                <input id="shelf-life" type="number" min={1} className="form-control text-sm !rounded-e-none" value={form.batasShelfLifeHari} disabled={readOnly} onChange={(e) => set("batasShelfLifeHari", Number(e.target.value))} />
                <span className="inline-flex items-center px-3 border border-s-0 border-defaultborder rounded-e-md bg-gray-50 text-xs text-gray-600">hari</span>
              </div>
              <p className="text-[11px] text-gray-500 mt-1 mb-0">
                <i className="ri-information-line"></i> Stok dengan sisa umur &lt; {form.batasShelfLifeHari || 0} hari akan ditandai peringatan (mendekati expired).
              </p>
            </div>
            <div className="flex items-start justify-between gap-3 border-t border-gray-100 pt-4">
              <div>
                <div className="text-[13px] font-semibold text-gray-800">Validasi Ketat Saat Barang Keluar</div>
                <p className="text-xs text-gray-600 mb-0">Wajib menggunakan lot sesuai prioritas FIFO / FEFO.</p>
              </div>
              <Toggle id="validasi-ketat" label="Validasi ketat saat barang keluar" checked={form.validasiKetat} disabled={readOnly} onChange={(v) => set("validasiKetat", v)} />
            </div>
            <div className="flex items-start justify-between gap-3 border-t border-gray-100 pt-4">
              <div>
                <div className="text-[13px] font-semibold text-gray-800">Izinkan Penyimpangan (dengan Approval)</div>
                <p className="text-xs text-gray-600 mb-0">
                  {form.validasiKetat
                    ? "Penyimpangan tetap dapat dilakukan dengan alasan dan persetujuan atasan."
                    : "Validasi ketat nonaktif: penyimpangan langsung diproses dengan alasan, tanpa approval."}
                </p>
              </div>
              <Toggle id="izin-penyimpangan" label="Izinkan penyimpangan dengan approval" checked={form.izinPenyimpangan} disabled={readOnly || !form.validasiKetat} onChange={(v) => set("izinPenyimpangan", v)} />
            </div>
          </QcCard>
        </div>
      </div>

      <CrudModal
        isOpen={kategoriForm !== null}
        onClose={() => setKategoriForm(null)}
        title={kategoriForm?.id ? "Edit Kategori" : "Tambah Kategori"}
        onSubmit={simpanKategori}
        isLoading={savingKategori}
      >
        {kategoriForm && (
          <>
            <div>
              <label htmlFor="kat-nama" className={labelClass}>Nama Kategori <span className="text-rose-500">*</span></label>
              <input id="kat-nama" className="form-control w-full text-sm" value={kategoriForm.nama} onChange={(e) => setKategoriForm({ ...kategoriForm, nama: e.target.value })} placeholder="Mis. Pupuk" />
            </div>
            {!kategoriForm.id && (
              <div>
                <label htmlFor="kat-kode" className={labelClass}>Kode (opsional)</label>
                <input id="kat-kode" className="form-control w-full text-sm lowercase" value={kategoriForm.kode ?? ""} onChange={(e) => setKategoriForm({ ...kategoriForm, kode: e.target.value })} placeholder="Otomatis dari nama, mis. pupuk" />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="kat-metode" className={labelClass}>Metode Default</label>
                <QcSelect id="kat-metode" options={METODE_OPTIONS} value={kategoriForm.metode} onChange={(v) => v && setKategoriForm({ ...kategoriForm, metode: v as MetodePengeluaran })} />
              </div>
              <div>
                <label htmlFor="kat-status" className={labelClass}>Status</label>
                <QcSelect id="kat-status" options={STATUS_OPTIONS} value={kategoriForm.status ?? "Aktif"} onChange={(v) => v && setKategoriForm({ ...kategoriForm, status: v as "Aktif" | "Nonaktif" })} />
              </div>
            </div>
            <div>
              <label htmlFor="kat-ket" className={labelClass}>Keterangan</label>
              <input id="kat-ket" className="form-control w-full text-sm" value={kategoriForm.keterangan ?? ""} onChange={(e) => setKategoriForm({ ...kategoriForm, keterangan: e.target.value })} placeholder="Kosongkan untuk keterangan standar metode" />
            </div>
          </>
        )}
      </CrudModal>
    </div>
  );
}
