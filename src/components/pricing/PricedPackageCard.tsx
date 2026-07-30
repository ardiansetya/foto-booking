import { MessageCircle } from "lucide-react";
import { WHATSAPP_BASE_URL, WHATSAPP_NUMBER } from "@/lib/constants";
import type { Package } from "@/lib/types";

function bookingMessage(pkg: Package): string {
  const price =
    typeof pkg.price === "number"
      ? ` (Rp ${pkg.price.toLocaleString("id-ID")})`
      : "";
  return `Halo kak, saya mau booking paket ${pkg.name}${price} di Omegraduation.

Nama :
Wisuda kampus :
Lokasi foto :
Tanggal :
Jam :
Instagram :
Instagram MUA :
Instagram Kebaya :


terima kasih`;
}

export default function PricedPackageCard({ pkg }: { pkg: Package }) {
  const waHref = `${WHATSAPP_BASE_URL}/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    bookingMessage(pkg),
  )}`;

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 flex flex-col h-full transition-colors duration-300">
      <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
        {pkg.name}
      </h3>

      {typeof pkg.price === "number" && (
        <p className="mt-1 mb-4 text-2xl font-extrabold text-amber-600 dark:text-amber-400 font-mono tracking-tight">
          Rp {pkg.price.toLocaleString("id-ID")}
        </p>
      )}

      {pkg.description && (
        <p className="text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed mb-4">
          {pkg.description}
        </p>
      )}

      <ul className="flex flex-col gap-2 text-xs text-zinc-650 dark:text-zinc-400 mb-6">
        {pkg.includes.map((inc) => (
          <li key={inc} className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400" />
            <span>{inc}</span>
          </li>
        ))}
      </ul>

      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto inline-flex items-center justify-center gap-2 rounded-full bg-amber-400 px-6 py-3 text-xs font-medium text-zinc-950 transition-colors hover:bg-amber-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-50 dark:focus-visible:ring-offset-zinc-950"
      >
        <MessageCircle className="h-4 w-4" />
        Booking Paket Ini
      </a>
    </div>
  );
}
