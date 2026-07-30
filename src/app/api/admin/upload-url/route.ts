import { NextResponse } from "next/server";
import { type GalleryCategory, GALLERY_CATEGORIES } from "@/lib/gallery";
import {
  GALLERY_BUCKET,
  isSupabaseConfigured,
  publicUrl,
  supabaseAdmin,
} from "@/lib/supabase/admin";

export const runtime = "nodejs";

const VALID = new Set<string>(GALLERY_CATEGORIES.map((c) => c.id));

// Create a signed upload URL so the browser uploads straight to Supabase
// Storage (no serverless relay). Auth is enforced by the admin cookie via
// middleware on /api/admin/*.
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }
  let body: { category?: GalleryCategory };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const category = body.category;
  if (!category || !VALID.has(category)) {
    return NextResponse.json({ error: "bad_category" }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const path = `${category}/${id}.webp`;
  const { data, error } = await supabaseAdmin()
    .storage.from(GALLERY_BUCKET)
    .createSignedUploadUrl(path);
  if (error || !data) {
    return NextResponse.json({ error: "sign_failed" }, { status: 500 });
  }
  return NextResponse.json({
    id,
    path,
    token: data.token,
    publicUrl: publicUrl(path),
  });
}
