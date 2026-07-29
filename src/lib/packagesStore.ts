import { put } from "@vercel/blob";
import { PACKAGES_MANIFEST_PATH, type PackagesManifest } from "./packages";

export async function savePackagesManifest(
  manifest: PackagesManifest,
): Promise<void> {
  await put(PACKAGES_MANIFEST_PATH, JSON.stringify(manifest), {
    access: "public",
    contentType: "application/json",
    allowOverwrite: true,
    addRandomSuffix: false,
    cacheControlMaxAge: 60,
  });
}
