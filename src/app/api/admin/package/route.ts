import { NextResponse } from "next/server";
import { getPackages, type PackagesManifest } from "@/lib/packages";
import { savePackagesManifest } from "@/lib/packagesStore";
import type { Package } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  const manifest = await getPackages();
  return NextResponse.json(manifest);
}

// Replace the whole package list at once (admin edits locally, then saves).
export async function PUT(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }

  let body: Partial<PackagesManifest>;
  try {
    body = (await request.json()) as Partial<PackagesManifest>;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!Array.isArray(body.packages)) {
    return NextResponse.json({ error: "missing_packages" }, { status: 400 });
  }

  const packages: Package[] = body.packages
    .filter((p) => p && typeof p.name === "string" && p.name.trim() !== "")
    .map((p, i) => ({
      id: p.id?.trim() || `pkg-${Date.now()}-${i}`,
      name: p.name.trim(),
      slug: p.slug?.trim() || `pkg-${i}`,
      description: p.description ?? "",
      people: p.people ?? "",
      duration: p.duration ?? "",
      photos: p.photos ?? "",
      includes: Array.isArray(p.includes)
        ? p.includes.filter((x) => x.trim() !== "")
        : [],
      price: typeof p.price === "number" ? p.price : undefined,
    }));

  await savePackagesManifest({
    note: typeof body.note === "string" ? body.note : "",
    packages,
  });
  return NextResponse.json({ ok: true, count: packages.length });
}
