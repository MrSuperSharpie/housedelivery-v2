import { ArrowDown, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { HeadlineReveal } from "@/components/headline-reveal";
import { SiteHeader } from "@/components/site-header";

import { ModularEngineeringSection } from "./modular-engineering-section";
import styles from "./modular-housing.module.css";

const imageRoot = "/images/modular-housing";
const inquiryHref = "/plan-a-housing-project";

export const metadata: Metadata = {
  title: "Modular Housing",
  description:
    "Explore House Delivery's developing multi-module and single-module housing collections for homes and communities across Canada.",
  alternates: { canonical: "https://www.housedelivery.ca/modular-housing" },
  openGraph: {
    title: "Modular Housing | House Delivery",
    description:
      "Beautiful homes. Built differently. Explore two approaches to modular housing from House Delivery.",
    type: "website",
    images: [{
      url: `${imageRoot}/multi-module-hero.webp`,
      alt: "Illustrative concept of a cedar and charcoal multi-module home among trees",
    }],
  },
};

export default function ModularHousingPage() {
  return (
    <>
      <SiteHeader />
      <main className="overflow-hidden bg-[#0b0c10] text-[#f7f7f3]">
        <section className={styles.hero} aria-labelledby="modular-title">
          <div className={styles.heroMedia}>
            <Image
              src={`${imageRoot}/multi-module-hero.webp`}
              alt="Illustrative architectural concept of a multi-module cedar and charcoal home in a forest setting"
              fill
              preload
              quality={88}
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
              <span className="hidden text-[10px] uppercase tracking-[0.2em] text-white/70 sm:block">Architecture. Delivered.</span>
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
                <p className="max-w-2xl text-base leading-7 text-white/90 sm:text-lg sm:leading-8">
                  A smarter approach to housing, combining precision manufacturing,
                  architectural design, exceptional quality and lasting value.
                </p>
                <Link href={inquiryHref} className="group inline-flex min-h-14 items-center justify-between gap-8 bg-[#e7e3d8] px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#0b0c10] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-6">
                  Discuss Your Modular Housing Project
                  <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none" />
                </Link>
              </div>
              <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                <a href="#the-approach" className="inline-flex min-h-11 items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75 transition-colors hover:text-white">
                  Explore the approach <ArrowDown aria-hidden="true" className="size-4" />
                </a>
                <p className="text-[10px] uppercase tracking-[0.12em] text-white/65">Illustrative architectural concept</p>
              </div>
            </div>
          </div>
        </section>

        <section id="the-approach" aria-labelledby="approach-title" className="scroll-mt-20 bg-[#e7e3d8] px-5 py-24 text-[#0b0c10] sm:px-8 sm:py-32 lg:px-12 lg:py-40">
          <div className="mx-auto grid max-w-[1504px] gap-10 lg:grid-cols-12 lg:gap-x-8">
            <p className="col-span-full text-[10px] font-semibold uppercase tracking-[0.2em] text-black/50 lg:col-span-3">01 / The approach</p>
            <div className="lg:col-span-8 lg:col-start-5">
              <h2 id="approach-title" className="max-w-5xl text-[clamp(3.3rem,7vw,7.5rem)] font-medium leading-[0.88] tracking-[-0.07em]">
                Two ways to <span className="text-black/38">imagine home.</span>
              </h2>
              <p className="mt-12 max-w-3xl border-t border-black/20 pt-7 text-xl leading-9 tracking-[-0.025em] text-black/75 sm:text-2xl sm:leading-10">
                House Delivery is actively developing and expanding its modular housing collection for homeowners, developers, municipalities and First Nations communities across Canada.
              </p>
              <p className="mt-6 max-w-2xl text-base leading-8 text-black/65 sm:text-lg">
                From connected, larger-scale architecture to one beautifully considered module, our focus remains quality, durability and lasting value.
              </p>
              <div className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-black/20 pt-6 text-[10px] font-semibold uppercase tracking-[0.15em]">
                <a className="inline-flex min-h-11 items-center gap-2 hover:underline" href="#multi-module">Explore multi-module <ArrowDown aria-hidden="true" className="size-4" /></a>
                <a className="inline-flex min-h-11 items-center gap-2 hover:underline" href="#single-module">Explore single-module <ArrowDown aria-hidden="true" className="size-4" /></a>
              </div>
            </div>
          </div>
        </section>

        <section id="multi-module" aria-labelledby="multi-module-title" className="scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32 lg:px-12 lg:py-40">
          <div className="mx-auto max-w-[1504px]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d5c29f]">02 / Multi-Module Housing</p>
            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-x-8">
              <h2 id="multi-module-title" className="max-w-5xl text-[clamp(3.3rem,7vw,7.5rem)] font-medium leading-[0.88] tracking-[-0.07em] lg:col-span-8">
                Architectural freedom. <span className="text-white/45">Precision manufacturing.</span>
              </h2>
              <div className="max-w-xl border-t border-white/25 pt-7 text-base leading-8 text-white/75 sm:text-lg lg:col-span-4 lg:col-start-9 lg:self-end">
                <p>Explore larger residential designs created by connecting and stacking factory-manufactured volumetric modules.</p>
                <p className="mt-5">The approach opens up architectural flexibility while placing quality and durability at the centre. It has potential for individual residences and larger housing developments across Canada.</p>
              </div>
            </div>
            <figure className="mt-16 sm:mt-24">
              <div className={styles.multiImageFrame}>
                <Image src={`${imageRoot}/multi-module-mountain.webp`} alt="Illustrative concept of connected and stacked cedar residential modules in a mountain landscape" fill sizes="(max-width: 767px) 100vw, 92vw" className={styles.coverImage} />
              </div>
              <figcaption className={styles.caption}><span>Connected architecture / Multi-module concept</span><span>Illustrative architectural concept</span></figcaption>
            </figure>
          </div>
        </section>

        <section id="single-module" aria-labelledby="single-module-title" className="scroll-mt-20 bg-[#e7e3d8] px-5 py-24 text-[#0b0c10] sm:px-8 sm:py-32 lg:px-12 lg:py-40">
          <div className="mx-auto max-w-[1504px]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-black/50">03 / Single-Module Housing</p>
            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-x-8">
              <h2 id="single-module-title" className="max-w-5xl text-[clamp(3.3rem,7vw,7.5rem)] font-medium leading-[0.88] tracking-[-0.07em] lg:col-span-8">
                Intelligently designed. <span className="text-black/38">Beautifully appointed.</span>
              </h2>
              <div className="max-w-xl border-t border-black/20 pt-7 text-base leading-8 text-black/70 sm:text-lg lg:col-span-4 lg:col-start-9 lg:self-end">
                <p>Our developing collection includes compact, self-contained modular residences inspired by a 40-foot high-cube transport format.</p>
                <p className="mt-5">Thoughtful space planning, contemporary architecture and beautifully appointed interiors come together within a single factory-manufactured residential module, designed to simplify transportation, delivery and installation.</p>
              </div>
            </div>
            <figure className="mt-16 sm:mt-24">
              <div className={styles.exteriorFrame}>
                <picture>
                  <source media="(max-width: 767px)" srcSet={`${imageRoot}/single-module-charcoal-mobile.webp`} />
                  <Image src={`${imageRoot}/single-module-charcoal-desktop.webp`} alt="Illustrative concept of a charcoal-clad single-module residence with generous glazing among trees" fill sizes="(max-width: 767px) 100vw, 92vw" className={styles.coverImage} />
                </picture>
              </div>
              <figcaption className={`${styles.caption} ${styles.darkCaption}`}><span>A residence of its own / Single-module concept</span><span>Illustrative architectural concept</span></figcaption>
            </figure>
          </div>
        </section>

        <section aria-labelledby="interiors-title" className="px-5 py-24 sm:px-8 sm:py-32 lg:px-12 lg:py-40">
          <div className="mx-auto max-w-[1504px]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d5c29f]">04 / Inside a single module</p>
            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-x-8">
              <h2 id="interiors-title" className="max-w-5xl text-[clamp(3.3rem,7vw,7.5rem)] font-medium leading-[0.88] tracking-[-0.07em] lg:col-span-8">
                Considered from <span className="text-white/45">end to end.</span>
              </h2>
              <p className="max-w-xl border-t border-white/25 pt-7 text-base leading-8 text-white/75 sm:text-lg lg:col-span-4 lg:col-start-9 lg:self-end">
                A warm, open living space and carefully detailed private rooms show the design possibilities within a single module. Final designs and specifications are being developed.
              </p>
            </div>
            <figure className="mt-16 sm:mt-24">
              <div className={styles.livingFrame}>
                <picture>
                  <source media="(max-width: 767px)" srcSet={`${imageRoot}/single-module-living-mobile.webp`} />
                  <Image src={`${imageRoot}/single-module-living-desktop.webp`} alt="Illustrative concept of an open-plan modular residence living area and kitchen with warm wood finishes" fill sizes="(max-width: 767px) 100vw, 92vw" className={styles.coverImage} />
                </picture>
              </div>
              <figcaption className={styles.caption}><span>Living / Kitchen</span><span>Illustrative architectural concept</span></figcaption>
            </figure>
            <div className={styles.rooms}>
              <figure>
                <div className={styles.bedroomFrame}>
                  <Image src={`${imageRoot}/single-module-bedroom.webp`} alt="Illustrative concept of a calm bedroom with warm wood finishes and forest views" fill sizes="(max-width: 767px) 100vw, 56vw" className={styles.coverImage} />
                </div>
                <figcaption className={styles.caption}><span>Rest / Bedroom</span><span>Illustrative concept</span></figcaption>
              </figure>
              <figure className={styles.bathroomFigure}>
                <div className={styles.bathroomFrame}>
                  <Image src={`${imageRoot}/single-module-bathroom.webp`} alt="Illustrative concept of a bathroom with warm wood and natural stone finishes" fill sizes="(max-width: 767px) 100vw, 38vw" className={styles.coverImage} />
                </div>
                <figcaption className={styles.caption}><span>Restore / Bathroom</span><span>Illustrative concept</span></figcaption>
              </figure>
            </div>
          </div>
        </section>

        <ModularEngineeringSection />

        <section aria-labelledby="inquiry-title" className="bg-[#ded9cd] px-5 py-14 text-[#0b0c10] sm:px-8 sm:py-16 lg:px-12 lg:py-20">
          <div className="mx-auto max-w-[1504px]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-black/48">06 / Begin a conversation</p>
            <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
              <div>
                <h2 id="inquiry-title" className="max-w-2xl text-[clamp(2rem,3.6vw,3.5rem)] font-medium leading-[1.05] tracking-[-0.055em]">
                  Planning a modular housing project?
                </h2>
                <p className="mt-4 max-w-2xl text-base leading-7 text-black/70 sm:text-lg">
                  We welcome the opportunity to discuss your vision.
                </p>
              </div>
              <Link href={inquiryHref} className="group inline-flex min-h-14 items-center justify-between gap-10 bg-[#0b0c10] px-6 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#373a42] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0b0c10]">
                Discuss Your Modular Housing Project
                <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none" />
              </Link>
            </div>
            <p className="mt-12 max-w-3xl border-t border-black/20 pt-5 text-sm leading-6 text-black/55">
              Our modular housing collection is taking shape, with architectural designs, specifications and additional information being progressively added.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
