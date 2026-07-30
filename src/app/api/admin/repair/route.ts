import { NextResponse } from "next/server";
import { GALLERY_CATEGORIES } from "@/lib/gallery";
import {
  GALLERY_BUCKET,
  isSupabaseConfigured,
  publicUrl,
  supabaseAdmin,
} from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 60;

// Rebuild rows from storage objects that have no matching photos row.
export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }
  const db = supabaseAdmin();

  const { data: rows } = await db.from("photos").select("path");
  const known = new Set((rows ?? []).map((r) => r.path as string));

  const inserts: {
    id: string;
    path: string;
    url: string;
    category: string;
    alt: string;
    width: number;
    height: number;
  }[] = [];

  for (const cat of GALLERY_CATEGORIES) {
    const { data: files } = await db.storage
      .from(GALLERY_BUCKET)
      .list(cat.id, { limit: 1000 });
    for (const f of files ?? []) {
      const path = `${cat.id}/${f.name}`;
      if (known.has(path)) continue;
      inserts.push({
        id: f.name.replace(/\.[^.]+$/, ""),
        path,
        url: publicUrl(path),
        category: cat.id,
        alt: `Foto ${cat.id}`,
        width: 1200,
        height: 800,
      });
    }
  }

  if (inserts.length > 0) {
    await db.from("photos").upsert(inserts, { onConflict: "id" });
  }
  return NextResponse.json({ ok: true, recovered: inserts.length });
}
