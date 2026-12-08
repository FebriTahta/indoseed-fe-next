"use client";

import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { buttonClass } from "@/app/(components)/(content-layout)/shared/buttonStyles";
import { QcInfoList } from "../../../qc/shared/QcCard";
import QcSelect from "../../../qc/shared/QcSelect";
import QcReasonModal from "../../../qc/shared/QcReasonModal";
import { monitoringExpiredService } from "@/app/services/monitoringExpiredService";
import { MonitoringExpiredMeta, TindakLanjutExpired } from "@/app/types/monitoringExpired";
import { formatDate, formatDateTime, getErrorMessage, toDateInputValue } from "@/app/lib/format";
import { ExpiredModal, formatQty, SisaUmur, StatusExpiredBadge, StatusPengajuanBadge, TindakanChip } from "./shared";

interface Props {
  tindakLanjutId: string | null;
  meta: MonitoringExpiredMeta | null;
  canApprove: boolean;
  username?: string;
  onClose: () => void;
  onChanged: () => void;
}

const labelClass = "block text-xs font-semibold text-gray-700 mb-1";
const inputClass = "form-control w-full text-sm";

function Langkah({ icon, tone, judul, children }: { icon: string; tone: string; judul: string; children: React.ReactNode }) {
  return (
    <li className="relative flex gap-3 pb-4 last:pb-0">
      <span className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm ${tone}`}>
        <i className={icon}></i>
      </span>
      <div className="text-xs">
        <div className="font-semibold text-gray-800">{judul}</div>
        <div className="text-gray-600">{children}</div>
      </div>
    </li>
  );
}

export default function TindakLanjutDetailModal({ tindakLanjutId, meta, canApprove, username, onClose, onChanged }: Props) {
  const [tl, setTl] = useState<TindakLanjutExpired | null>(null);
  const [keputusan, setKeputusan] = useState<"setuju" | "tolak" | null>(null);
  const [formSelesai, setFormSelesai] = useState(false);
  const [hasil, setHasil] = useState("");
  const [statusQc, setStatusQc] = useState<string | null>(null);
  const [expiredBaru, setExpiredBaru] = useState("");
  const [jumlah, setJumlah] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFormSelesai(false);
    setError(null);
    if (!tindakLanjutId) {
      setTl(null);
      return;
    }
    let active = true;
    monitoringExpiredService
      .getRiwayatById(tindakLanjutId)
      .then((res) => active && setTl(res.data))
      .catch((err) => toast.error(getErrorMessage(err, "Gagal memuat tindak lanjut")));
    return () => {
      active = false;
    };
  }, [tindakLanjutId]);

  const aturan = meta?.jenisTindakan.find((j) => j.kode === tl?.jenisTindakan);
  const menunggu = tl?.status === "Menunggu Approval";
  const diproses = tl?.status === "Diproses";
  const pengajuSendiri = Boolean(tl && username && tl.dibuatOleh === username);
  const bolehMemutuskan = canApprove && menunggu && !pengajuSendiri;

  const bukaSelesai = () => {
    if (!tl) return;
    setHasil("");
    setStatusQc(null);
    setExpiredBaru("");
    setJumlah(tl.jumlah ? String(tl.jumlah) : "");
    setError(null);
    setFormSelesai(true);
  };

  const putuskan = async (catatan: string) => {
    if (!tl || !keputusan) return;
    try {
      const res = await monitoringExpiredService.putuskan(tl.id, keputusan === "setuju", catatan || undefined);
      toast.success(res.message);
      setKeputusan(null);
      setTl(res.data);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal menyimpan keputusan"));
    }
  };

  const selesaikan = async () => {
    if (!tl) return;
    setError(null);
    if (hasil.trim().length < 3) return setError("Hasil / keputusan wajib diisi minimal 3 karakter.");
    if (aturan?.wajibStatusQc && !statusQc) return setError("Pilih keputusan status QC lot.");
    if (expiredBaru && expiredBaru <= toDateInputValue()) return setError("Tanggal expired baru harus setelah hari ini.");
    const qty = Number(jumlah);
    if (aturan?.kurangiStok && (!qty || qty <= 0)) return setError("Jumlah yang dikurangi harus lebih dari 0.");
    setSaving(true);
    try {
      const res = await monitoringExpiredService.selesaikan(tl.id, {
        hasil: hasil.trim(),
        statusQcAkhir: statusQc,
        tanggalExpiredBaru: expiredBaru || null,
        jumlah: aturan?.kurangiStok ? qty : null,
      });
      toast.success(res.message);
      setTl(res.data);
      setFormSelesai(false);
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menyelesaikan tindak lanjut"));
    } finally {
      setSaving(false);
    }
  };

  const statusQcOptions = (meta?.statusQc ?? []).map((s) => ({ value: s, label: s }));

  const footer = tl && (
    <>
      {bolehMemutuskan && (
        <>
          <button type="button" onClick={() => setKeputusan("tolak")} className={buttonClass("danger")}>
            <i className="ri-close-line"></i> Tolak
          </button>
          <button type="button" onClick={() => setKeputusan("setuju")} className={buttonClass("primary")}>
            <i className="ri-check-line"></i> Setujui
          </button>
        </>
      )}
      {diproses && !formSelesai && (
        <button type="button" onClick={bukaSelesai} className={buttonClass("primary")}>
          <i className="ri-checkbox-circle-line"></i> Selesaikan
        </button>
      )}
      {formSelesai && (
        <>
          <button type="button" onClick={() => setFormSelesai(false)} className={buttonClass("outline")} disabled={saving}>
            Batal
          </button>
          <button type="button" onClick={selesaikan} className={buttonClass("primary")} disabled={saving}>
            {saving ? <i className="ri-loader-4-line animate-spin"></i> : <i className="ri-save-line"></i>} Simpan Hasil
          </button>
        </>
      )}
    </>
  );

  return (
    <>
      <ExpiredModal open={Boolean(tindakLanjutId)} onClose={onClose} maxWidthClass="max-w-3xl" title={tl ? `Tindak Lanjut ${tl.noTindakLanjut}` : "Detail Tindak Lanjut"} footer={footer}>
        {!tl ? (
          <p className="text-sm text-gray-400">Memuat...</p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <TindakanChip jenis={tl.jenisTindakan} />
              <StatusPengajuanBadge status={tl.status} />
              <span className="text-[11px] text-gray-500">Status lot saat diajukan:</span>
              <StatusExpiredBadge status={tl.statusExpired} />
            </div>

            {menunggu && pengajuSendiri && canApprove && (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Pengajuan ini Anda buat sendiri — keputusan harus diberikan atasan lain.
              </div>
            )}
            {menunggu && !canApprove && (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">Menunggu persetujuan atasan (Admin / Superadmin).</div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <QcInfoList
                items={[
                  { label: "Barang", value: `${tl.kodeBarang} — ${tl.namaBarang}` },
                  { label: "Varietas", value: tl.varietas },
                  { label: "No. Lot", value: <b>{tl.noLot}</b> },
                  { label: "Gudang", value: tl.namaGudang },
                  { label: "Expired saat diajukan", value: formatDate(tl.tanggalExpired) },
                  { label: "Sisa umur saat diajukan", value: <SisaUmur hari={tl.sisaUmurHari} status={tl.statusExpired} /> },
                  { label: "Stok lot saat ini", value: tl.stokLot ? `${formatQty(tl.stokLot.stokSisa, tl.stokLot.satuan)} • QC ${tl.stokLot.statusQc}` : "-" },
                ]}
              />
              <QcInfoList
                items={[
                  { label: "Rekomendasi sistem", value: tl.rekomendasi },
                  { label: "PIC", value: tl.pic },
                  { label: "Deadline", value: formatDate(tl.deadline) },
                  { label: "Jumlah", value: tl.jumlah ? formatQty(tl.jumlah, tl.satuan) : null },
                  { label: "Catatan", value: tl.catatan },
                  { label: "Hasil / keputusan", value: tl.hasil },
                ]}
              />
            </div>

            <div>
              <h6 className="text-xs font-semibold text-emerald-800 mb-2">Alur Penanganan</h6>
              <ol className="relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-px before:bg-gray-200">
                <Langkah icon="ri-file-add-line" tone="bg-emerald-50 text-emerald-700" judul="Diajukan">
                  {tl.dibuatOleh ?? "-"} • {formatDateTime(tl.createdAt)}
                </Langkah>
                {aturan?.butuhApproval && (
                  <Langkah
                    icon={tl.status === "Ditolak" ? "ri-close-line" : tl.disetujuiOleh ? "ri-check-line" : "ri-time-line"}
                    tone={tl.status === "Ditolak" ? "bg-rose-50 text-rose-600" : tl.disetujuiOleh ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}
                    judul={tl.status === "Ditolak" ? "Ditolak" : tl.disetujuiOleh ? "Disetujui" : "Menunggu approval"}
                  >
                    {tl.disetujuiOleh ? `${tl.disetujuiOleh} • ${formatDateTime(tl.tanggalApproval)}` : "Belum diputuskan"}
                    {tl.catatanApproval && <div className="italic">“{tl.catatanApproval}”</div>}
                    {tl.statusQcSebelum && tl.status !== "Ditolak" && (
                      <div>
                        Status QC lot {tl.statusQcSebelum} → {tl.jenisTindakan === "Karantina" ? "Karantina" : "Hold"} selama penanganan
                      </div>
                    )}
                  </Langkah>
                )}
                {tl.status !== "Ditolak" && (
                  <Langkah
                    icon={tl.status === "Selesai" ? "ri-checkbox-circle-line" : "ri-loader-2-line"}
                    tone={tl.status === "Selesai" ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}
                    judul={tl.status === "Selesai" ? "Selesai" : "Penyelesaian"}
                  >
                    {tl.status === "Selesai" ? (
                      <>
                        {tl.diselesaikanOleh} • {formatDateTime(tl.tanggalSelesai)}
                        {tl.statusQcAkhir && <div>Status QC lot akhir: {tl.statusQcAkhir}</div>}
                        {tl.tanggalExpiredBaru && (
                          <div>
                            Expired diperbarui: {formatDate(tl.tanggalExpiredLama)} → {formatDate(tl.tanggalExpiredBaru)}
                          </div>
                        )}
                        {aturan?.kurangiStok && tl.jumlah && <div>Stok dikurangi {formatQty(tl.jumlah, tl.satuan)}</div>}
                      </>
                    ) : (
                      "Belum diselesaikan"
                    )}
                  </Langkah>
                )}
              </ol>
            </div>

            {formSelesai && (
              <div className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-3 space-y-3">
                <h6 className="text-xs font-semibold text-emerald-800 mb-0">Hasil Penanganan</h6>
                <div>
                  <label htmlFor="sl-hasil" className={labelClass}>
                    Hasil / Keputusan <span className="text-rose-500">*</span>
                  </label>
                  <textarea id="sl-hasil" rows={2} className={inputClass} value={hasil} onChange={(e) => setHasil(e.target.value)} placeholder="Mis. Memenuhi standar mutu / Dimusnahkan sesuai SOP" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="sl-qc" className={labelClass}>
                      Status QC lot {aturan?.wajibStatusQc && <span className="text-rose-500">*</span>}
                    </label>
                    <QcSelect id="sl-qc" options={statusQcOptions} value={statusQc} onChange={setStatusQc} placeholder={aturan?.wajibStatusQc ? "Pilih keputusan" : "Tidak berubah"} isClearable={!aturan?.wajibStatusQc} />
                  </div>
                  {aturan?.bolehPerpanjang && (
                    <div>
                      <label htmlFor="sl-expired" className={labelClass}>
                        Expired baru (opsional)
                      </label>
                      <input id="sl-expired" type="date" className={inputClass} value={expiredBaru} onChange={(e) => setExpiredBaru(e.target.value)} />
                    </div>
                  )}
                  {aturan?.kurangiStok && (
                    <div>
                      <label htmlFor="sl-jumlah" className={labelClass}>
                        Jumlah aktual ({tl.satuan}) <span className="text-rose-500">*</span>
                      </label>
                      <input id="sl-jumlah" type="number" min={0} step="any" className={inputClass} value={jumlah} onChange={(e) => setJumlah(e.target.value)} />
                    </div>
                  )}
                </div>
                {aturan?.kurangiStok && <p className="mb-0 text-[11px] text-gray-600">Stok lot akan dikurangi sejumlah ini.</p>}
                {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>}
              </div>
            )}
          </div>
        )}
      </ExpiredModal>

      <QcReasonModal
        isOpen={keputusan !== null}
        title={keputusan === "setuju" ? "Setujui tindak lanjut?" : "Tolak tindak lanjut?"}
        description={
          keputusan === "setuju"
            ? tl?.jenisTindakan === "Karantina"
              ? "Lot akan berstatus QC Karantina dan diblokir dari pengeluaran sampai penanganan selesai."
              : tl?.jenisTindakan === "Pengujian Ulang"
                ? "Lot akan ditahan (Hold) selama pengujian ulang."
                : "Tindak lanjut akan diproses oleh PIC."
            : "Pengajuan dibatalkan; lot dapat diajukan ulang dengan tindakan lain."
        }
        tone={keputusan === "setuju" ? "success" : "danger"}
        details={tl && `${tl.noTindakLanjut} • ${tl.jenisTindakan} • ${tl.noLot}`}
        label={keputusan === "setuju" ? "Catatan (opsional)" : "Alasan penolakan"}
        required={keputusan === "tolak"}
        submitText={keputusan === "setuju" ? "Ya, Setujui" : "Ya, Tolak"}
        onClose={() => setKeputusan(null)}
        onSubmit={putuskan}
      />
    </>
  );
}
