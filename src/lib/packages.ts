import "server-only";
import { list } from "@vercel/blob";
import { PACKAGES as DEFAULT_PACKAGES, PACKAGES_NOTE } from "./data";
import type { Package } from "./types";

export const PACKAGES_MANIFEST_PATH = "packages/manifest.json";

export interface PackagesManifest {
  note: string;
  packages: Package[];
}

export const DEFAULT_MANIFEST: PackagesManifest = {
  note: PACKAGES_NOTE,
  packages: DEFAULT_PACKAGES,
};

export async function readPackagesManifest(): Promise<PackagesManifest | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  const { blobs } = await list({ prefix: PACKAGES_MANIFEST_PATH });
  const found = blobs.find((b) => b.pathname === PACKAGES_MANIFEST_PATH);
  if (!found) return null;
  const res = await fetch(found.url, { cache: "no-store" });
  if (!res.ok) throw new Error(`packages_read_failed_${res.status}`);
  const data = (await res.json()) as Partial<PackagesManifest>;
  return {
    note: data.note ?? PACKAGES_NOTE,
    packages: Array.isArray(data.packages) ? data.packages : [],
  };
}

/** Packages for public pages: Blob-managed when present, else the defaults. */
export async function getPackages(): Promise<PackagesManifest> {
  try {
    const m = await readPackagesManifest();
    if (m && m.packages.length > 0) return m;
  } catch {
    // fall through to defaults
  }
  return DEFAULT_MANIFEST;
}
