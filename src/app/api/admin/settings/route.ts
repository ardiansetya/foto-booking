import { NextResponse } from "next/server";
import { getPackages } from "@/lib/packages";
import { isSupabaseConfigured, supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET() {
  const { note, editing, rules } = await getPackages();
  return NextResponse.json({ note, editing, rules });
}

// Update the pricelist text blocks (note, editing, rules).
export async function PUT(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }
  let body: { note?: string; editing?: string[]; rules?: string[] };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const clean = (arr?: string[]) =>
    Array.isArray(arr) ? arr.map((s) => s.trim()).filter((s) => s !== "") : [];

  const rows = [
    { key: "packages_note", value: body.note ?? "" },
    { key: "editing", value: clean(body.editing) },
    { key: "rules", value: clean(body.rules) },
  ];

  const { error } = await supabaseAdmin()
    .from("site_settings")
    .upsert(rows, { onConflict: "key" });
  if (error) {
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
