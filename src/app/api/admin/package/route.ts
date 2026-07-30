import { NextResponse } from "next/server";
import { getPackages } from "@/lib/packages";
import { isSupabaseConfigured, supabaseAdmin } from "@/lib/supabase/admin";
import type { Package } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(await getPackages());
}

// Replace the whole package list (admin edits locally, then saves).
export async function PUT(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }
  let body: { packages?: Partial<Package>[] };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!Array.isArray(body.packages)) {
    return NextResponse.json({ error: "missing_packages" }, { status: 400 });
  }

  const rows = body.packages
    .filter((p) => p && typeof p.name === "string" && p.name.trim() !== "")
    .map((p, i) => ({
      id: p.id?.trim() || `pkg-${Date.now()}-${i}`,
      name: (p.name as string).trim(),
      slug: p.slug?.trim() || `pkg-${i}`,
      description: p.description ?? "",
      people: p.people ?? "",
      duration: p.duration ?? "",
      photos: p.photos ?? "",
      price: typeof p.price === "number" ? p.price : null,
      includes: Array.isArray(p.includes)
        ? p.includes.filter((x) => x.trim() !== "")
        : [],
      sort: i,
    }));

  const db = supabaseAdmin();
  // Replace: clear then insert.
  await db.from("packages").delete().neq("id", "");
  if (rows.length > 0) {
    const { error } = await db.from("packages").insert(rows);
    if (error) {
      return NextResponse.json({ error: "insert_failed" }, { status: 500 });
    }
  }
  return NextResponse.json({ ok: true, count: rows.length });
}
