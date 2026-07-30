"use client";

import { Images, Tag } from "lucide-react";
import { useState } from "react";
import type { AdminPhoto, GalleryCategory } from "@/lib/gallery";
import AdminGallery from "./AdminGallery";
import PackageManager from "./PackageManager";

interface Props {
  initialPhotos: AdminPhoto[];
  categories: { id: GalleryCategory; label: string }[];
  storageReady: boolean;
}

export default function AdminTabs(props: Props) {
  const [view, setView] = useState<"photos" | "packages">("photos");

  return (
    <div>
      <div className="flex gap-2 mb-8">
        <button
          type="button"
          onClick={() => setView("photos")}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
            view === "photos"
              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
              : "bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800"
          }`}
        >
          <Images className="h-4 w-4" />
          Foto
        </button>
        <button
          type="button"
          onClick={() => setView("packages")}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
            view === "packages"
              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
              : "bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800"
          }`}
        >
          <Tag className="h-4 w-4" />
          Paket & Harga
        </button>
      </div>

      {view === "photos" ? <AdminGallery {...props} /> : <PackageManager />}
    </div>
  );
}
