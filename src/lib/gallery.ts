import "server-only";
import { supabaseRead } from "./supabase/read";

export type GalleryCategory =
  | "personal"
  | "couple"
  | "wedding"
  | "group"
  | "family";

export const GALLERY_CATEGORIES: { id: GalleryCategory; label: string }[] = [
  { id: "personal", label: "Personal" },
  { id: "couple", label: "Couple" },
  { id: "wedding", label: "Wedding" },
  { id: "group", label: "Group" },
  { id: "family", label: "Family" },
];

export interface GalleryPhoto {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  category: GalleryCategory;
  featured?: boolean;
  hero?: boolean;
  /** always true now (every photo lives in Supabase and is deletable) */
  managed?: boolean;
}

export interface AdminPhoto extends GalleryPhoto {
  hidden: boolean;
}

interface PhotoRow {
  id: string;
  path: string;
  url: string;
  category: GalleryCategory;
  alt: string;
  width: number;
  height: number;
  featured: boolean;
  hero: boolean;
  sort: number;
}

function toPhoto(r: PhotoRow): GalleryPhoto {
  return {
    id: r.id,
    src: r.url,
    width: r.width,
    height: r.height,
    alt: r.alt,
    category: r.category,
    featured: r.featured,
    hero: r.hero,
    managed: true,
  };
}

async function fetchRows(): Promise<PhotoRow[]> {
  const db = supabaseRead();
  if (!db) return [];
  const { data, error } = await db
    .from("photos")
    .select("*")
    .order("sort", { ascending: true })
    .order("created_at", { ascending: true });
  if (error || !data) return [];
  return data as PhotoRow[];
}

export async function getGalleryPhotos(): Promise<GalleryPhoto[]> {
  return (await fetchRows()).map(toPhoto);
}

export async function getFeaturedPhotos(): Promise<GalleryPhoto[]> {
  return (await getGalleryPhotos()).filter((p) => p.featured);
}

/**
 * Hero background photos: one renders static, several rotate.
 * Falls back to a landscape featured photo, then any photo.
 */
export async function getHeroPhotos(): Promise<GalleryPhoto[]> {
  const all = await getGalleryPhotos();
  const chosen = all.filter((p) => p.hero);
  if (chosen.length > 0) return chosen;

  const pool = all.filter((p) => p.featured);
  const source = pool.length > 0 ? pool : all;
  const landscape = source.find((p) => p.width > p.height) ?? source[0];
  return landscape ? [landscape] : [];
}

export async function getAdminPhotos(): Promise<AdminPhoto[]> {
  return (await getGalleryPhotos()).map((p) => ({ ...p, hidden: false }));
}
