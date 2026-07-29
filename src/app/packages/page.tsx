import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import BookingSteps from "@/components/home/BookingSteps";
import PackageCard from "@/components/packages/PackageCard";
import ScrollReveal from "@/components/shared/ScrollReveal";
import {
  PRICELIST_INQUIRY_MESSAGE,
  WHATSAPP_BASE_URL,
  WHATSAPP_NUMBER,
} from "@/lib/constants";
import { FAQS } from "@/lib/data";
import { getPackages } from "@/lib/packages";

export const metadata: Metadata = {
  title: "Paket Foto Wisuda",
  description:
    "Pilihan paket foto wisuda: Bronze, Silver, Couple, Luxury, dan Grub. Include transport area Solo, Semarang, Jogja, Salatiga, Kudus.",
  alternates: { canonical: "/packages" },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.answer,
    },
  })),
};

export const dynamic = "force-dynamic";

export default async function PackagesPage() {
  const { packages, note } = await getPackages();
  const inquiryHref = `${WHATSAPP_BASE_URL}/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    PRICELIST_INQUIRY_MESSAGE,
  )}`;
  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 min-h-screen py-16 md:py-24 transition-colors duration-300">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: static JSON-LD structured data for SEO
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        {/* Page Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="font-mono text-xs uppercase tracking-widest text-amber-500 dark:text-amber-400 block mb-3">
            Pilihan Layanan
          </span>
          <h1 className="text-4xl font-bold tracking-tighter text-zinc-900 dark:text-zinc-50 sm:text-5xl md:text-6xl mb-4 leading-tight">
            Paket &amp; Harga Foto
          </h1>
          <p className="text-zinc-650 dark:text-zinc-400 text-sm leading-relaxed mb-6">
            Pilih paket terbaik yang sesuai dengan konsep wisuda Anda. Chat
            kami untuk info harga dan cek ketersediaan jadwal.
          </p>
          <a
            href={inquiryHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-amber-400 px-7 py-3.5 text-sm font-medium text-zinc-950 transition-colors hover:bg-amber-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-50 dark:focus-visible:ring-offset-zinc-950"
          >
            <MessageCircle className="h-5 w-5" />
            Tanya Harga via WhatsApp
          </a>
        </div>

        {/* Packages Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {packages.map((pkg, index) => (
            <ScrollReveal key={pkg.id} delay={index * 0.05}>
              <PackageCard pkg={pkg} />
            </ScrollReveal>
          ))}
        </div>

        {/* Add-on Note */}
        <p className="text-center text-sm text-zinc-600 dark:text-zinc-400 mb-24">
          {note}
        </p>

        {/* SOP Booking Process Section (Reused Component) */}
        <div className="border-t border-zinc-200 dark:border-zinc-900">
          <BookingSteps />
        </div>

        {/* FAQ Section */}
        <section className="border-t border-zinc-200 dark:border-zinc-900 pt-24 pb-12">
          <div className="max-w-3xl mx-auto">
            <ScrollReveal>
              <div className="text-center mb-16">
                <span className="font-mono text-xs uppercase tracking-widest text-amber-500 dark:text-amber-400 block mb-3">
                  Tanya Jawab
                </span>
                <h2 className="text-3xl font-bold tracking-tighter text-zinc-900 dark:text-zinc-50 sm:text-4xl leading-tight">
                  Frequently Asked Questions
                </h2>
              </div>
            </ScrollReveal>

            {/* Native details-summary accordions (zero JS, fully accessible) */}
            <div className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-900 border-t border-b border-zinc-200 dark:border-zinc-900">
              {FAQS.map((faq, index) => (
                <ScrollReveal key={faq.id} delay={index * 0.05}>
                  <details className="group py-6">
                    <summary className="flex justify-between items-center cursor-pointer text-base font-semibold text-zinc-800 dark:text-zinc-100 focus-visible:outline-none focus-visible:text-amber-500 dark:focus-visible:text-amber-400 transition-colors list-none select-none">
                      <span>{faq.question}</span>
                      <span className="text-zinc-500 group-open:rotate-45 transition-transform duration-200 text-xl font-light leading-none">
                        +
                      </span>
                    </summary>
                    <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed pl-1">
                      {faq.answer}
                    </p>
                  </details>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
