"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@supabase/supabase-js";
import {
  Eraser,
  Eye,
  Loader2,
  LogOut,
  MonitorPlay,
  Star,
  Trash2,
  Upload,
  Wrench,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { AdminPhoto, GalleryCategory } from "@/lib/gallery";

type Item = AdminPhoto & { temp?: boolean; path?: string };

const KEY = ["admin-photos"] as const;

const supabaseBrowser = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    "",
);

interface Props {
  initialPhotos: AdminPhoto[];
  categories: { id: GalleryCategory; label: string }[];
  storageReady: boolean;
}

interface Confirm {
  title: string;
  description: string;
  actionLabel: string;
  onConfirm: () => void;
}

async function toWebp(
  file: File,
): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  let { width, height } = bitmap;
  const max = 2000;
  if (width > max || height > max) {
    const s = Math.min(max / width, max / height);
    width = Math.round(width * s);
    height = Math.round(height * s);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, width, height);
  const blob = await new Promise<Blob>((res, rej) =>
    canvas.toBlob(
      (b) => (b ? res(b) : rej(new Error("convert_failed"))),
      "image/webp",
      0.82,
    ),
  );
  bitmap.close();
  return { blob, width, height };
}

export default function AdminGallery({
  initialPhotos,
  categories,
  storageReady,
}: Props) {
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState<GalleryCategory>(categories[0].id);
  const [temps, setTemps] = useState<Item[]>([]);
  const [pending, setPending] = useState<Item[]>([]); // uploaded, awaiting propagation
  const [removed, setRemoved] = useState<string[]>([]);
  const [featuredOverride, setFeaturedOverride] = useState<
    Record<string, boolean>
  >({});
  const [heroOverride, setHeroOverride] = useState<Record<string, boolean>>({});
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [repairing, setRepairing] = useState(false);
  const [confirmState, setConfirmState] = useState<Confirm | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const markBusy = (id: string) => setBusyIds((b) => [...b, id]);
  const clearBusy = (id: string) =>
    setBusyIds((b) => b.filter((x) => x !== id));

  // The manifest sits behind a 60s edge cache, so poll across that window
  // until the server reflects the change. Local overrides hold the UI steady
  // in the meantime.
  const revalidate = () => {
    for (const delay of [1000, 5000, 20000, 65000]) {
      setTimeout(() => qc.invalidateQueries({ queryKey: KEY }), delay);
    }
  };

  const { data: list = [] } = useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<AdminPhoto[]> => {
      const res = await fetch("/api/admin/photo");
      if (!res.ok) throw new Error("fetch_failed");
      const data = (await res.json()) as { photos: AdminPhoto[] };
      return data.photos;
    },
    initialData: initialPhotos,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      fetch("/api/admin/photo", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      }),
    // Optimistic state lives only in `removed`; the query cache stays pure
    // server data so override release can trust it.
    onMutate: (id) => {
      markBusy(id);
      setRemoved((r) => (r.includes(id) ? r : [...r, id]));
    },
    onError: (_e, id) => {
      setRemoved((r) => r.filter((x) => x !== id));
      setNotice("Gagal menghapus foto. Coba lagi.");
    },
    onSettled: (_d, _e, id) => {
      clearBusy(id);
      revalidate();
    },
  });

  const patchMutation = useMutation({
    mutationFn: (v: {
      id: string;
      featured?: boolean;
      hidden?: boolean;
      hero?: boolean;
    }) =>
      fetch("/api/admin/photo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(v),
      }),
    onMutate: (v) => {
      markBusy(v.id);
      if (typeof v.featured === "boolean") {
        setFeaturedOverride((o) => ({ ...o, [v.id]: v.featured as boolean }));
      }
      if (typeof v.hero === "boolean") {
        setHeroOverride((o) => ({ ...o, [v.id]: v.hero as boolean }));
      }
      if (v.hidden === false) setRemoved((r) => r.filter((x) => x !== v.id));
    },
    onError: (_e, v) => {
      setFeaturedOverride((o) => {
        const next = { ...o };
        delete next[v.id];
        return next;
      });
      setHeroOverride((o) => {
        const next = { ...o };
        delete next[v.id];
        return next;
      });
      setNotice("Gagal menyimpan perubahan. Coba lagi.");
    },
    onSettled: (_d, _e, v) => {
      clearBusy(v.id);
      revalidate();
    },
  });

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const arr = Array.from(files);
    const newTemps: Item[] = arr.map((f) => ({
      id: `tmp-${crypto.randomUUID()}`,
      src: URL.createObjectURL(f),
      width: 1,
      height: 1,
      alt: `Foto ${tab}`,
      category: tab,
      managed: true,
      hidden: false,
      temp: true,
    }));
    setTemps((prev) => [...prev, ...newTemps]);
    setUploading(true);

    const uploadCat = tab;
    const results = await Promise.all(
      arr.map(async (file): Promise<Item | null> => {
        try {
          const { blob, width, height } = await toWebp(file);
          // 1. Ask our server for a signed upload URL (auth via cookie).
          const signRes = await fetch("/api/admin/upload-url", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ category: uploadCat }),
          });
          if (!signRes.ok) return null;
          const { id, path, token, publicUrl } = (await signRes.json()) as {
            id: string;
            path: string;
            token: string;
            publicUrl: string;
          };
          // 2. Browser uploads straight to Supabase Storage.
          const up = await supabaseBrowser.storage
            .from("gallery")
            .uploadToSignedUrl(path, token, blob, { contentType: "image/webp" });
          if (up.error) return null;
          return {
            id,
            src: publicUrl,
            path,
            width,
            height,
            alt: `Foto ${uploadCat}`,
            category: uploadCat,
            managed: true,
            hidden: false,
          };
        } catch {
          return null;
        }
      }),
    );

    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    for (const t of newTemps) URL.revokeObjectURL(t.src);
    setTemps((prev) => prev.filter((t) => !newTemps.includes(t)));

    const uploaded = results.filter((r): r is Item => r !== null);

    // Register everything in one request: parallel per-file writes raced
    // and dropped photos from the manifest.
    if (uploaded.length > 0) {
      const res = await fetch("/api/admin/photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photos: uploaded.map(
            ({ id, src, path, width, height, alt, category }) => ({
              id,
              src,
              path,
              width,
              height,
              alt,
              category,
            }),
          ),
        }),
      });
      if (!res.ok) setNotice("Foto terupload tapi gagal disimpan ke galeri.");
    }

    setPending((prev) => [...prev, ...uploaded]);
    if (uploaded.length < arr.length) {
      setNotice(`${arr.length - uploaded.length} foto gagal diupload.`);
    }
    revalidate();
  };

  const runRepair = async () => {
    setRepairing(true);
    const res = await fetch("/api/admin/repair", { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as {
      blobsFound?: number;
      recovered?: number;
      total?: number;
    };
    setRepairing(false);
    setNotice(
      res.ok
        ? `Ditemukan ${data.blobsFound ?? 0} file di penyimpanan, ${data.recovered ?? 0} foto dipulihkan. Total sekarang ${data.total ?? 0}.`
        : "Gagal memulihkan galeri.",
    );
    qc.invalidateQueries({ queryKey: KEY });
  };

  const runCleanup = async () => {
    setCleaning(true);
    const res = await fetch("/api/admin/cleanup", { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { deleted?: number };
    setCleaning(false);
    setNotice(
      res.ok
        ? `${data.deleted ?? 0} file duplikat dihapus.`
        : "Gagal membersihkan penyimpanan.",
    );
  };

  const logout = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  };

  const pendingRef = useRef<Item[]>(pending);
  pendingRef.current = pending;

  // Release local overrides once the refetched list agrees with them.
  useEffect(() => {
    const pendingIds = new Set(pendingRef.current.map((p) => p.id));
    setPending((prev) => prev.filter((p) => !list.some((l) => l.id === p.id)));
    setRemoved((prev) => prev.filter((id) => list.some((l) => l.id === id)));
    const release = (
      prev: Record<string, boolean>,
      read: (p: AdminPhoto) => boolean | undefined,
    ) => {
      const next: Record<string, boolean> = {};
      let changed = false;
      for (const [id, v] of Object.entries(prev)) {
        const found = list.find((l) => l.id === id);
        if (found) {
          if (Boolean(read(found)) !== v) next[id] = v;
          else changed = true;
        } else if (pendingIds.has(id)) {
          next[id] = v;
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    };
    setFeaturedOverride((prev) => release(prev, (p) => p.featured));
    setHeroOverride((prev) => release(prev, (p) => p.hero));
  }, [list]);

  const applyLocal = <T extends Item>(p: T): T => {
    let next = p;
    if (p.id in featuredOverride)
      next = { ...next, featured: featuredOverride[p.id] };
    if (p.id in heroOverride) next = { ...next, hero: heroOverride[p.id] };
    return next;
  };

  const effective: AdminPhoto[] = list
    .filter((p) => !removed.includes(p.id))
    .map(applyLocal);
  const livePending = pending
    .filter((p) => !removed.includes(p.id))
    .map(applyLocal);
  const effectiveIds = new Set(effective.map((p) => p.id));

  const photos: Item[] = [
    ...temps.filter((p) => p.category === tab),
    ...livePending.filter((p) => p.category === tab && !effectiveIds.has(p.id)),
    ...effective.filter((p) => p.category === tab),
  ];

  const askDelete = (p: Item) =>
    setConfirmState({
      title: p.managed ? "Hapus foto?" : "Sembunyikan foto?",
      description: p.managed
        ? "Foto dihapus permanen dari website dan penyimpanan."
        : "Foto bawaan disembunyikan dari website.",
      actionLabel: p.managed ? "Hapus" : "Sembunyikan",
      onConfirm: () => deleteMutation.mutate(p.id),
    });

  const askCleanup = () =>
    setConfirmState({
      title: "Bersihkan penyimpanan?",
      description:
        "Menghapus file duplikat atau sisa yang tidak dipakai website. Foto aktif tidak terpengaruh.",
      actionLabel: "Bersihkan",
      onConfirm: runCleanup,
    });

  return (
    <div>
      {/* Tabs + actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => {
            const count =
              effective.filter((p) => p.category === c.id && !p.hidden).length +
              livePending.filter(
                (p) => p.category === c.id && !effectiveIds.has(p.id),
              ).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setTab(c.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  tab === c.id
                    ? "bg-amber-400 text-zinc-950"
                    : "bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800"
                }`}
              >
                {c.label}
                <span className="text-xs opacity-70">{count}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          {storageReady && (
            <button
              type="button"
              disabled={cleaning}
              onClick={askCleanup}
              className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
            >
              {cleaning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Eraser className="h-4 w-4" />
              )}
              Bersihkan
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Keluar
          </button>
        </div>
      </div>

      {/* Upload */}
      {storageReady && (
        <div className="mb-8">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => handleUpload(e.target.files)}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3 text-sm font-medium text-zinc-950 transition-colors hover:bg-amber-300 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {uploading
              ? "Mengupload..."
              : `Upload Foto ${categories.find((c) => c.id === tab)?.label}`}
          </button>
        </div>
      )}

      {/* Recovery: rows missing but files may still be in Supabase Storage */}
      {storageReady && list.length === 0 && (
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/20 p-4">
          <p className="text-sm text-amber-800 dark:text-amber-300">
            Galeri kosong. Jika file foto masih ada di penyimpanan, daftar foto
            bisa dipulihkan.
          </p>
          <button
            type="button"
            disabled={repairing}
            onClick={runRepair}
            className="shrink-0 inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-sm font-medium text-zinc-950 transition-colors hover:bg-amber-300 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
          >
            {repairing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wrench className="h-4 w-4" />
            )}
            {repairing ? "Memulihkan..." : "Pulihkan Galeri"}
          </button>
        </div>
      )}

      {/* Grid */}
      {photos.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400 py-12 text-center">
          Belum ada foto di kategori ini.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {photos.map((p) => {
            const busy = busyIds.includes(p.id);
            return (
              <div
                key={p.id}
                className={`group relative overflow-hidden rounded-xl border ${
                  p.hidden
                    ? "border-zinc-300 dark:border-zinc-700 opacity-50"
                    : "border-zinc-200 dark:border-zinc-800"
                }`}
              >
                <div className="relative aspect-square bg-zinc-200 dark:bg-zinc-800">
                  <Image
                    src={p.src}
                    alt={p.alt}
                    fill
                    sizes="(max-width: 640px) 50vw, 25vw"
                    unoptimized={p.temp}
                    className="object-cover"
                  />
                  {(p.temp || busy) && (
                    <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/40">
                      <Loader2 className="h-6 w-6 animate-spin text-white" />
                    </div>
                  )}
                  {!p.temp && (p.featured || p.hero) && (
                    <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
                      {p.featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-semibold text-zinc-950">
                          <Star className="h-3 w-3" />
                          Unggulan
                        </span>
                      )}
                      {p.hero && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                          <MonitorPlay className="h-3 w-3" />
                          Hero
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {!p.temp && (
                  <div className="flex items-center justify-between gap-1 p-2 bg-white dark:bg-zinc-900">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        patchMutation.mutate({ id: p.id, featured: !p.featured })
                      }
                      title={p.featured ? "Lepas unggulan" : "Jadikan unggulan"}
                      className={`p-1.5 rounded-md transition-colors disabled:opacity-40 ${
                        p.featured
                          ? "text-amber-500"
                          : "text-zinc-400 hover:text-amber-500"
                      }`}
                    >
                      <Star className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        patchMutation.mutate({ id: p.id, hero: !p.hero })
                      }
                      title={
                        p.hero
                          ? "Lepas dari hero"
                          : "Pakai sebagai background hero"
                      }
                      className={`p-1.5 rounded-md transition-colors disabled:opacity-40 ${
                        p.hero
                          ? "text-emerald-500"
                          : "text-zinc-400 hover:text-emerald-500"
                      }`}
                    >
                      <MonitorPlay className="h-4 w-4" />
                    </button>

                    {p.hidden ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          patchMutation.mutate({ id: p.id, hidden: false })
                        }
                        title="Tampilkan lagi"
                        className="p-1.5 rounded-md text-zinc-400 hover:text-emerald-500 transition-colors disabled:opacity-40"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || !storageReady}
                        onClick={() => askDelete(p)}
                        title={p.managed ? "Hapus foto" : "Sembunyikan foto"}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-red-500 transition-colors disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Confirm dialog */}
      <AlertDialog
        open={confirmState !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmState(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmState?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmState?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                confirmState?.onConfirm();
                setConfirmState(null);
              }}
            >
              {confirmState?.actionLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Notice dialog */}
      <AlertDialog
        open={notice !== null}
        onOpenChange={(open) => {
          if (!open) setNotice(null);
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Informasi</AlertDialogTitle>
            <AlertDialogDescription>{notice}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setNotice(null)}>
              Tutup
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
