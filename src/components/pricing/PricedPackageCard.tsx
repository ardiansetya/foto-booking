import type { Package } from "@/lib/types";

export default function PricedPackageCard({ pkg }: { pkg: Package }) {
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

      <ul className="flex flex-col gap-2 text-xs text-zinc-650 dark:text-zinc-400 mt-auto">
        {pkg.includes.map((inc) => (
          <li key={inc} className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400" />
            <span>{inc}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
