import { NextResponse } from "next/server";
import {
  GALLERY_BUCKET,
  isSupabaseConfigured,
  supabaseAdmin,
} from "@/lib/supabase/admin";
import { GALLERY_CATEGORIES } from "@/lib/gallery";

export const runtime = "nodejs";

// Delete storage objects not referenced by the photos table.
export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }
  const db = supabaseAdmin();

  const { data: rows } = await db.from("photos").select("path");
  if (!rows || rows.length === 0) {
    return NextResponse.json({ error: "table_empty" }, { status: 409 });
  }
  const keep = new Set(rows.map((r) => r.path as string));

  const orphans: string[] = [];
  for (const cat of GALLERY_CATEGORIES) {
    const { data: files } = await db.storage
      .from(GALLERY_BUCKET)
      .list(cat.id, { limit: 1000 });
    for (const f of files ?? []) {
      const path = `${cat.id}/${f.name}`;
      if (!keep.has(path)) orphans.push(path);
    }
  }

  if (orphans.length > 0) {
    await db.storage.from(GALLERY_BUCKET).remove(orphans);
  }
  return NextResponse.json({ ok: true, deleted: orphans.length });
}
