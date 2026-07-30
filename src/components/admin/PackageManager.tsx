"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { Package } from "@/lib/types";

const KEY = ["admin-packages"] as const;

interface Manifest {
  note: string;
  packages: Package[];
  editing: string[];
  rules: string[];
}

function blankPackage(): Package {
  const id = `pkg-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  return {
    id,
    name: "",
    slug: id,
    description: "",
    people: "",
    duration: "",
    photos: "",
    includes: [],
    price: undefined,
  };
}

export default function PackageManager() {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Package[]>([]);
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState("");
  const [rules, setRules] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);

  const { data } = useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<Manifest> => {
      const res = await fetch("/api/admin/package");
      if (!res.ok) throw new Error("fetch_failed");
      return (await res.json()) as Manifest;
    },
  });

  // Load server data into the editable draft once (and after a save resets it).
  useEffect(() => {
    if (data && !dirty) {
      setDraft(data.packages);
      setNote(data.note);
      setEditing((data.editing ?? []).join("\n"));
      setRules((data.rules ?? []).join("\n"));
    }
  }, [data, dirty]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const [pkgRes, setRes] = await Promise.all([
        fetch("/api/admin/package", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ packages: draft }),
        }),
        fetch("/api/admin/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            note,
            editing: editing.split("\n"),
            rules: rules.split("\n"),
          }),
        }),
      ]);
      if (!pkgRes.ok || !setRes.ok) throw new Error("save_failed");
    },
    onSuccess: async () => {
      setDirty(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      await qc.invalidateQueries({ queryKey: KEY });
    },
  });

  const update = (i: number, patch: Partial<Package>) => {
    setDirty(true);
    setDraft((prev) => prev.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  };
  const remove = (i: number) => {
    setDirty(true);
    setDraft((prev) => prev.filter((_, idx) => idx !== i));
  };
  const add = () => {
    setDirty(true);
    setDraft((prev) => [...prev, blankPackage()]);
  };

  const inputClass =
    "w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 focus-visible:border-amber-400";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Tambah, ubah, atau hapus paket. Perubahan tampil di halaman pricelist
          setelah disimpan.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={add}
            className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 px-4 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Tambah Paket
          </button>
          <button
            type="button"
            disabled={!dirty || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
            className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2 text-sm font-medium text-zinc-950 transition-colors hover:bg-amber-300 disabled:opacity-50 disabled:pointer-events-none"
          >
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saved ? "Tersimpan" : "Simpan"}
          </button>
        </div>
      </div>

      {/* Note */}
      <div className="mb-6">
        <label
          htmlFor="pkg-note"
          className="text-sm font-medium text-zinc-800 dark:text-zinc-200 block mb-2"
        >
          Catatan tambahan (mis. Add wisudawan 100K)
        </label>
        <input
          id="pkg-note"
          type="text"
          value={note}
          onChange={(e) => {
            setDirty(true);
            setNote(e.target.value);
          }}
          className={inputClass}
        />
      </div>

      {/* Editing & Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
        <div>
          <label
            htmlFor="pkg-editing"
            className="text-sm font-medium text-zinc-800 dark:text-zinc-200 block mb-2"
          >
            Editing (satu poin per baris)
          </label>
          <textarea
            id="pkg-editing"
            rows={4}
            data-lenis-prevent
            value={editing}
            onChange={(e) => {
              setDirty(true);
              setEditing(e.target.value);
            }}
            className={`${inputClass} resize-y scrollbar-clean`}
          />
        </div>
        <div>
          <label
            htmlFor="pkg-rules"
            className="text-sm font-medium text-zinc-800 dark:text-zinc-200 block mb-2"
          >
            Rules (satu poin per baris)
          </label>
          <textarea
            id="pkg-rules"
            rows={4}
            data-lenis-prevent
            value={rules}
            onChange={(e) => {
              setDirty(true);
              setRules(e.target.value);
            }}
            className={`${inputClass} resize-y scrollbar-clean`}
          />
        </div>
      </div>

      {/* Package cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {draft.map((p, i) => (
          <div
            key={p.id}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-2">
              <input
                type="text"
                value={p.name}
                placeholder="Nama paket"
                onChange={(e) => update(i, { name: e.target.value })}
                className={`${inputClass} font-semibold`}
              />
              <button
                type="button"
                onClick={() => remove(i)}
                title="Hapus paket"
                className="shrink-0 p-2 rounded-md text-zinc-400 hover:text-red-500 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-xs text-zinc-500 block mb-1">
                  Harga (Rp)
                </span>
                <input
                  type="number"
                  value={p.price ?? ""}
                  placeholder="350000"
                  onChange={(e) =>
                    update(i, {
                      price:
                        e.target.value === ""
                          ? undefined
                          : Number(e.target.value),
                    })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <span className="text-xs text-zinc-500 block mb-1">
                  Kapasitas
                </span>
                <input
                  type="text"
                  value={p.people}
                  placeholder="1 Wisudawan"
                  onChange={(e) => update(i, { people: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <span className="text-xs text-zinc-500 block mb-1">
                Deskripsi
              </span>
              <input
                type="text"
                value={p.description}
                onChange={(e) => update(i, { description: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <span className="text-xs text-zinc-500 block mb-1">
                Include (satu per baris)
              </span>
              <textarea
                rows={5}
                data-lenis-prevent
                value={p.includes.join("\n")}
                onChange={(e) =>
                  update(i, { includes: e.target.value.split("\n") })
                }
                className={`${inputClass} resize-y scrollbar-clean`}
              />
            </div>
          </div>
        ))}
      </div>

      {draft.length === 0 && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400 py-8 text-center">
          Belum ada paket. Klik "Tambah Paket".
        </p>
      )}
    </div>
  );
}
