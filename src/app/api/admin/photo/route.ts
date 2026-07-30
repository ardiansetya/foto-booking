import { NextResponse } from "next/server";
import { type GalleryCategory, getAdminPhotos } from "@/lib/gallery";
import { GALLERY_BUCKET, isSupabaseConfigured, supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

interface RegisterInput {
  id?: string;
  path?: string;
  src?: string;
  width?: number;
  height?: number;
  alt?: string;
  category?: GalleryCategory;
}

// List all photos for the admin manager.
export async function GET() {
  return NextResponse.json({ photos: await getAdminPhotos() });
}

// Register photos already uploaded to Supabase Storage by the client.
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }
  let body: RegisterInput | { photos?: RegisterInput[] };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const incoming: RegisterInput[] =
    "photos" in body && Array.isArray(body.photos)
      ? body.photos
      : [body as RegisterInput];

  const rows = incoming
    .filter((p) => p.id && p.src && p.path && p.category)
    .map((p) => ({
      id: p.id as string,
      path: p.path as string,
      url: p.src as string,
      category: p.category as GalleryCategory,
      alt: p.alt || `Foto ${p.category}`,
      width: p.width ?? 1200,
      height: p.height ?? 800,
    }));
  if (rows.length === 0) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  const { error } = await supabaseAdmin()
    .from("photos")
    .upsert(rows, { onConflict: "id" });
  if (error) {
    return NextResponse.json({ error: "insert_failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, added: rows.length });
}

// Delete a photo (row + storage object).
export async function DELETE(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }
  let id = "";
  try {
    id = ((await request.json()) as { id?: string }).id ?? "";
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!id) return NextResponse.json({ error: "no_id" }, { status: 400 });

  const db = supabaseAdmin();
  const { data } = await db.from("photos").select("path").eq("id", id).single();
  if (data?.path) {
    await db.storage.from(GALLERY_BUCKET).remove([data.path]);
  }
  await db.from("photos").delete().eq("id", id);
  return NextResponse.json({ ok: true });
}

// Update flags: featured / hero.
export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }
  let body: { id?: string; featured?: boolean; hero?: boolean };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: "no_id" }, { status: 400 });

  const patch: Record<string, boolean> = {};
  if (typeof body.featured === "boolean") patch.featured = body.featured;
  if (typeof body.hero === "boolean") patch.hero = body.hero;
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "no_fields" }, { status: 400 });
  }

  const { error } = await supabaseAdmin()
    .from("photos")
    .update(patch)
    .eq("id", body.id);
  if (error) {
    return NextResponse.json({ error: "update_failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
