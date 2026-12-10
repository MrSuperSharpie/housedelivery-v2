import { ArrowDown, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { HeadlineReveal } from "@/components/headline-reveal";
import { SiteHeader } from "@/components/site-header";

import styles from "./modular-housing.module.css";

export const metadata: Metadata = {
  title: "Modular Housing",
  description:
    "Explore House Delivery's evolving modular housing collection and discuss a project for your home, development or community.",
  alternates: { canonical: "https://www.housedelivery.ca/modular-housing" },
  openGraph: {
    title: "Modular Housing | House Delivery",
    description:
      "Beautiful homes. Built differently. Discover House Delivery's evolving modular housing offering.",
    type: "website",
    images: [{
      url: "/executive/assets/architecture.webp",
      alt: "Contemporary home with warm timber, expansive glazing and outdoor living space",
    }],
  },
};

const inquiryHref = "/plan-a-housing-project";

export default function ModularHousingPage() {
  return (
    <>
      <SiteHeader />
      <main className="overflow-hidden bg-[#0b0c10] text-[#f7f7f3]">
        <section className={styles.hero} aria-labelledby="modular-title">
          <div className={styles.heroMedia}>
            <Image
              src="/executive/assets/architecture.webp"
              alt="Contemporary home with warm timber, expansive glazing and outdoor living space"
              fill
              preload
              quality={90}
              sizes="100vw"
              className={styles.heroImage}
            />
            <div className={styles.heroShade} />
          </div>

          <div className={`${styles.heroContent} relative z-10 mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12`}>
            <div className="flex items-center justify-between gap-6 pt-32 sm:pt-40">
              <p className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e7d7b9]">
                <span className="h-px w-7 bg-[#d5c29f]" />
                House Delivery / Modular Housing
              </p>
              <span className="hidden text-[10px] uppercase tracking-[0.2em] text-white/60 sm:block">Architecture. Delivered.</span>
            </div>

            <div className="mt-auto pb-10 sm:pb-14 lg:pb-16">
              <HeadlineReveal trigger="mount">
                <h1 id="modular-title" className="max-w-6xl text-[clamp(3.6rem,10vw,9.5rem)] font-medium leading-[0.85] tracking-[-0.075em]">
                  Beautiful homes.{" "}
                  <br />
                  <span className="text-[#d5c29f]">Built differently.</span>
                </h1>
              </HeadlineReveal>

              <div className="mt-10 grid gap-7 border-t border-white/35 pt-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
                <p className="max-w-2xl text-base leading-7 text-white/85 sm:text-lg sm:leading-8">
                  A smarter approach to housing, combining precision manufacturing,
                  architectural design, exceptional quality and lasting value.
                </p>
                <Link href={inquiryHref} className="group inline-flex min-h-14 items-center justify-between gap-8 bg-[#e7e3d8] px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#0b0c10] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-6">
                  Discuss Your Modular Housing Project
                  <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none" />
                </Link>
              </div>
              <a href="#the-approach" className="mt-8 inline-flex min-h-11 items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/65 transition-colors hover:text-white">
                Explore the approach <ArrowDown aria-hidden="true" className="size-4" />
              </a>
            </div>
          </div>
        </section>

        <section id="the-approach" aria-labelledby="approach-title" className="scroll-mt-20 bg-[#e7e3d8] px-5 py-24 text-[#0b0c10] sm:px-8 sm:py-32 lg:px-12 lg:py-40">
          <div className="mx-auto grid max-w-[1504px] gap-10 lg:grid-cols-12 lg:gap-x-8">
            <p className="col-span-full text-[10px] font-semibold uppercase tracking-[0.2em] text-black/50 lg:col-span-3">01 / The approach</p>
            <div className="lg:col-span-8 lg:col-start-5">
              <h2 id="approach-title" className="max-w-5xl text-[clamp(3.3rem,7vw,7.5rem)] font-medium leading-[0.88] tracking-[-0.07em]">
                A collection <span className="text-black/38">with purpose.</span>
              </h2>
              <p className="mt-12 max-w-3xl border-t border-black/20 pt-7 text-xl leading-9 tracking-[-0.025em] text-black/75 sm:text-2xl sm:leading-10">
                House Delivery is actively expanding its modular housing offering.
                We are bringing together a carefully selected collection of modular
                homes and housing solutions for individuals, developers,
                municipalities and First Nations communities across Canada.
              </p>
            </div>
          </div>
        </section>

        <section aria-label="Architectural interior" className={styles.interiorSection}>
          <Image
            src="/executive/assets/stunning-interiors.webp"
            alt="Warm contemporary living room with generous seating and carefully detailed finishes"
            fill
            quality={88}
            sizes="100vw"
            className={styles.interiorImage}
          />
        </section>

        <section aria-labelledby="collection-title" className="px-5 py-24 sm:px-8 sm:py-32 lg:px-12 lg:py-40">
          <div className="mx-auto max-w-[1504px]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d5c29f]">02 / The collection</p>
            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-x-8">
              <h2 id="collection-title" className="max-w-5xl text-[clamp(3.3rem,7vw,7.7rem)] font-medium leading-[0.88] tracking-[-0.07em] lg:col-span-8">
                The future of housing <span className="text-white/38">is taking shape.</span>
              </h2>
              <p className="max-w-xl border-t border-white/20 pt-7 text-base leading-8 text-white/68 sm:text-lg lg:col-span-4 lg:col-start-9 lg:self-end">
                Our modular housing collection is taking shape, with architectural
                designs, specifications and additional information being
                progressively added.
              </p>
            </div>
            <div className="mt-20 grid border-t border-white/16 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/56 sm:grid-cols-3 lg:mt-28">
              <p className="border-b border-white/16 py-6 sm:border-r sm:pr-6">Architectural design</p>
              <p className="border-b border-white/16 py-6 sm:border-r sm:px-6">Precision manufacturing</p>
              <p className="border-b border-white/16 py-6 sm:pl-6">Quality, durability &amp; lasting value</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="inquiry-title" className="bg-[#ded9cd] px-5 py-24 text-[#0b0c10] sm:px-8 sm:py-32 lg:px-12 lg:py-40">
          <div className="mx-auto grid max-w-[1504px] gap-12 lg:grid-cols-12 lg:gap-x-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-black/48 lg:col-span-3">03 / Begin a conversation</p>
            <div className="lg:col-span-8 lg:col-start-5">
              <h2 id="inquiry-title" className="max-w-5xl text-[clamp(3.2rem,6.7vw,7.3rem)] font-medium leading-[0.9] tracking-[-0.07em]">
                Let&apos;s talk about <span className="text-black/38">what comes next.</span>
              </h2>
              <p className="mt-8 max-w-2xl text-lg leading-8 text-black/70 sm:text-xl sm:leading-9">
                Planning a modular housing project? We welcome the opportunity to discuss your vision.
              </p>
              <Link href={inquiryHref} className="group mt-10 inline-flex min-h-14 items-center justify-between gap-10 bg-[#0b0c10] px-6 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#373a42] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0b0c10]">
                Discuss Your Modular Housing Project
                <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none" />
              </Link>
              <p className="mt-5 text-xs leading-6 text-black/50">Choose the pathway that fits your project and tell us what you are planning.</p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
