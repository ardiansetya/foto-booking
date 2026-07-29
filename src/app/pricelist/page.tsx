import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import ScrollReveal from "@/components/shared/ScrollReveal";
import PricedPackageCard from "@/components/pricing/PricedPackageCard";
import {
  PRICELIST_INQUIRY_MESSAGE,
  WHATSAPP_BASE_URL,
  WHATSAPP_NUMBER,
} from "@/lib/constants";
import { EDITING_NOTES, RULES } from "@/lib/data";
import { getPackages } from "@/lib/packages";

export const metadata: Metadata = {
  title: "Pricelist Paket Foto Wisuda",
  description:
    "Daftar harga paket foto wisuda Omegraduation lengkap dengan detail include tiap paket.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PricelistPage() {
  const { packages, note } = await getPackages();
  const waHref = `${WHATSAPP_BASE_URL}/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    PRICELIST_INQUIRY_MESSAGE,
  )}`;

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 min-h-screen py-16 md:py-24 transition-colors duration-300">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        {/* Header */}
        <div className="max-w-2xl mb-12">
          <span className="font-mono text-xs uppercase tracking-widest text-amber-500 dark:text-amber-400 block mb-3">
            Daftar Harga
          </span>
          <h1 className="text-4xl font-bold tracking-tighter text-zinc-900 dark:text-zinc-50 sm:text-5xl md:text-6xl mb-4 leading-tight">
            Pricelist Paket
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed">
            Semua harga sudah termasuk transport area Solo, Semarang, Jogja,
            Salatiga, dan Kudus.
          </p>
        </div>

        {/* Packages */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {packages.map((pkg, index) => (
            <ScrollReveal key={pkg.id} delay={index * 0.04}>
              <PricedPackageCard pkg={pkg} />
            </ScrollReveal>
          ))}
        </div>

        {note && (
          <p className="text-center text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-12">
            {note}
          </p>
        )}

        {/* Editing & Rules */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
            <h2 className="font-mono text-xs uppercase tracking-widest text-amber-500 dark:text-amber-400 mb-4">
              Editing
            </h2>
            <ul className="flex flex-col gap-3 text-sm text-zinc-650 dark:text-zinc-400">
              {EDITING_NOTES.map((item) => (
                <li key={item} className="flex gap-3 items-start">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400" />
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
            <h2 className="font-mono text-xs uppercase tracking-widest text-amber-500 dark:text-amber-400 mb-4">
              Rules
            </h2>
            <ul className="flex flex-col gap-3 text-sm text-zinc-650 dark:text-zinc-400">
              {RULES.map((item) => (
                <li key={item} className="flex gap-3 items-start">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400" />
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-amber-400 px-8 py-4 text-base font-medium text-zinc-950 transition-colors hover:bg-amber-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-50 dark:focus-visible:ring-offset-zinc-950"
          >
            <MessageCircle className="h-5 w-5" />
            Tanya & Booking via WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
