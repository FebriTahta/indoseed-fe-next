"use client";

import React, { useEffect, useId, useState } from "react";
import { ConfirmDialog } from "@/app/(components)/(content-layout)/shared/ConfirmDialog";
import { TindakLanjutPayload } from "@/app/services/karantinaService";
import { KARANTINA_STATUS, KarantinaBenih } from "@/app/types/qc";
import { toDateInputValue } from "@/app/lib/format";

interface TindakLanjutModalProps {
  item: KarantinaBenih | null;
  opsi: string[];
  defaultPic?: string;
  onClose: () => void;
  /** Kembalikan `true` bila berhasil agar modal ditutup. */
  onSubmit: (payload: TindakLanjutPayload) => Promise<boolean>;
}

const inputClass =
  "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none transition-colors focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500";

const KEPUTUSAN = [
  { value: KARANTINA_STATUS.HOLD, label: "Hold", hint: "Perbaikan lalu retest / rilis ulang" },
  { value: KARANTINA_STATUS.REJECT, label: "Reject", hint: "Tidak dapat dipakai, disposisi" },
] as const;

/** Form keputusan hold / reject beserta rencana tindak lanjut kasus NCR. */
export default function TindakLanjutModal({ item, opsi, defaultPic = "", onClose, onSubmit }: TindakLanjutModalProps) {
  const ids = { tindak: useId(), pic: useId(), target: useId(), catatan: useId() };
  const [form, setForm] = useState<TindakLanjutPayload>({ keputusan: "Hold", tindakLanjut: "", picTindakLanjut: "", targetTindakLanjut: "", catatan: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!item) return;
    setForm({
      keputusan: item.keputusanNcr === KARANTINA_STATUS.REJECT ? "Reject" : "Hold",
      tindakLanjut: item.tindakLanjut || "",
      picTindakLanjut: item.picTindakLanjut || defaultPic,
      targetTindakLanjut: item.targetTindakLanjut ? toDateInputValue(item.targetTindakLanjut) : "",
      catatan: item.catatanTindakLanjut || "",
    });
    setError("");
  }, [item, defaultPic]);

  const set = (patch: Partial<TindakLanjutPayload>) => {
    setForm((f) => ({ ...f, ...patch }));
    setError("");
  };

  const submit = async () => {
    if (!form.tindakLanjut.trim() || !form.picTindakLanjut.trim() || !form.targetTindakLanjut) {
      setError("Tindak lanjut, PIC, dan target penyelesaian wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      if (await onSubmit({ ...form, catatan: form.catatan?.trim() || null })) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ConfirmDialog
      open={item !== null}
      title="Tindak Lanjut Kasus"
      message="Tetapkan keputusan dan rencana tindak lanjut untuk batch yang tidak lulus QC."
      details={
        item && (
          <div className="space-y-1">
            <div className="flex justify-between gap-2">
              <span className="font-semibold">{item.noNcr}</span>
              <span>{item.kodeBatch}</span>
            </div>
            <p className="text-gray-500">{item.ketidaksesuaian}</p>
          </div>
        )
      }
      tone="warning"
      icon="ri-tools-line"
      confirmText="Simpan Tindak Lanjut"
      loading={saving}
      onConfirm={submit}
      onCancel={onClose}
    >
      <div className="space-y-3">
        <fieldset>
          <legend className="block text-xs font-medium text-gray-700 mb-1.5">Keputusan</legend>
          <div className="grid grid-cols-2 gap-2">
            {KEPUTUSAN.map((k) => (
              <label
                key={k.value}
                className={`cursor-pointer rounded-lg border px-3 py-2 text-xs transition-colors ${
                  form.keputusan === k.value ? "border-emerald-500 bg-emerald-50" : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <input type="radio" name="keputusan" className="sr-only" checked={form.keputusan === k.value} onChange={() => set({ keputusan: k.value })} />
                <span className="block font-semibold text-gray-800">{k.label}</span>
                <span className="text-gray-500">{k.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor={ids.tindak} className="block text-xs font-medium text-gray-700 mb-1.5">
            Tindak lanjut <span className="text-rose-500">*</span>
          </label>
          <input id={ids.tindak} list={`${ids.tindak}-opsi`} value={form.tindakLanjut} onChange={(e) => set({ tindakLanjut: e.target.value })} placeholder="Pilih atau ketik tindak lanjut" className={inputClass} />
          <datalist id={`${ids.tindak}-opsi`}>
            {opsi.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor={ids.pic} className="block text-xs font-medium text-gray-700 mb-1.5">
              PIC <span className="text-rose-500">*</span>
            </label>
            <input id={ids.pic} value={form.picTindakLanjut} onChange={(e) => set({ picTindakLanjut: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label htmlFor={ids.target} className="block text-xs font-medium text-gray-700 mb-1.5">
              Target selesai <span className="text-rose-500">*</span>
            </label>
            <input id={ids.target} type="date" min={toDateInputValue(new Date())} value={form.targetTindakLanjut} onChange={(e) => set({ targetTindakLanjut: e.target.value })} className={inputClass} />
          </div>
        </div>
        <div>
          <label htmlFor={ids.catatan} className="block text-xs font-medium text-gray-700 mb-1.5">
            Catatan
          </label>
          <textarea id={ids.catatan} rows={2} value={form.catatan || ""} onChange={(e) => set({ catatan: e.target.value })} className={inputClass} />
        </div>
        {error && <p className="text-xs text-rose-600">{error}</p>}
      </div>
    </ConfirmDialog>
  );
}
