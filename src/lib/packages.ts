import "server-only";
import {
  EDITING_NOTES as DEFAULT_EDITING,
  PACKAGES as DEFAULT_PACKAGES,
  PACKAGES_NOTE as DEFAULT_NOTE,
  RULES as DEFAULT_RULES,
} from "./data";
import { supabaseRead } from "./supabase/read";
import type { Package } from "./types";

export interface PricingData {
  packages: Package[];
  note: string;
  editing: string[];
  rules: string[];
}

const DEFAULTS: PricingData = {
  packages: DEFAULT_PACKAGES,
  note: DEFAULT_NOTE,
  editing: DEFAULT_EDITING,
  rules: DEFAULT_RULES,
};

interface PackageRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  people: string;
  duration: string;
  photos: string;
  price: number | null;
  includes: string[];
  sort: number;
}

function toPackage(r: PackageRow): Package {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description,
    people: r.people,
    duration: r.duration,
    photos: r.photos,
    includes: r.includes ?? [],
    price: r.price ?? undefined,
  };
}

/** Pricing data from Supabase, falling back to the code defaults. */
export async function getPackages(): Promise<PricingData> {
  const db = supabaseRead();
  if (!db) return DEFAULTS;

  const [pkgRes, setRes] = await Promise.all([
    db.from("packages").select("*").order("sort", { ascending: true }),
    db.from("site_settings").select("key,value"),
  ]);

  const packages =
    pkgRes.data && pkgRes.data.length > 0
      ? (pkgRes.data as PackageRow[]).map(toPackage)
      : DEFAULTS.packages;

  const settings = new Map(
    (setRes.data ?? []).map((r) => [r.key as string, r.value as unknown]),
  );
  const note = settings.has("packages_note")
    ? String(settings.get("packages_note"))
    : DEFAULTS.note;
  const editing = Array.isArray(settings.get("editing"))
    ? (settings.get("editing") as string[])
    : DEFAULTS.editing;
  const rules = Array.isArray(settings.get("rules"))
    ? (settings.get("rules") as string[])
    : DEFAULTS.rules;

  return { packages, note, editing, rules };
}
