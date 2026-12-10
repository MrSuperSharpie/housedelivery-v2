import {
  ArrowDown,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  Droplets,
  Factory,
  Fan,
  Flame,
  HardHat,
  House,
  PanelsTopLeft,
  Ruler,
  ShieldCheck,
  ThermometerSnowflake,
  Truck,
  Zap,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { HeadlineReveal } from "@/components/headline-reveal";
import { SiteHeader } from "@/components/site-header";

import styles from "./modular-housing.module.css";

const imageRoot = "/images/modular-housing";
const inquiryHref = "/plan-a-housing-project";

const standards = [
  { title: "CSA A277", description: "Certified factory manufacturing, independent inspections and quality assurance.", icon: Factory },
  { title: "Canadian Building Codes", description: "Applicable national, provincial, territorial and local building requirements.", icon: Building2 },
  { title: "Structural Engineering", description: "Project-specific Canadian wind, snow, seismic and structural loading requirements.", icon: Ruler },
  { title: "Structural Steel and Welding", description: "Applicable CSA S16, CSA S136, CSA W47.1 and CSA W59 standards where steel systems are used.", icon: ShieldCheck },
  { title: "Energy Performance", description: "Climate-appropriate insulation, thermal efficiency, airtightness and high-performance glazing.", icon: ThermometerSnowflake },
  { title: "Windows and Doors", description: "Applicable NAFS and Canadian Supplement standards for the selected products.", icon: PanelsTopLeft },
  { title: "Electrical Systems", description: "Canadian Electrical Code requirements and certified electrical components.", icon: Zap },
  { title: "Plumbing Systems", description: "Applicable Canadian plumbing standards and certified fixtures.", icon: Droplets },
  { title: "Mechanical Systems", description: "Certified equipment and climate-appropriate heating, ventilation and cooling.", icon: Fan },
  { title: "Fire and Life Safety", description: "Applicable fire resistance, emergency egress and occupant safety requirements.", icon: Flame },
  { title: "Manufacturing Quality", description: "Documented inspections, material traceability and rigorous production quality controls.", icon: ClipboardCheck },
] as const;

const deliverySteps = [
  { title: "Design & engineering", description: "Architectural design and project-specific engineering.", icon: Ruler },
  { title: "Factory manufacturing", description: "Certified factory manufacturing.", icon: Factory },
  { title: "Quality assurance", description: "Independent quality assurance and inspection.", icon: BadgeCheck },
  { title: "Coordinated delivery", description: "Coordinated transportation and delivery.", icon: Truck },
  { title: "Permanent installation", description: "Permanent installation through qualified Canadian contractors and trades.", icon: HardHat },
] as const;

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

        <section id="engineered-for-canada" aria-labelledby="engineered-title" className="scroll-mt-20 bg-[#e7e3d8] px-5 py-24 text-[#0b0c10] sm:px-8 sm:py-32 lg:px-12 lg:py-40">
          <div className="mx-auto max-w-[1504px]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-black/50">05 / Engineered for Canada</p>
            <div className="mt-8 grid gap-12 lg:grid-cols-12 lg:gap-x-8">
              <h2 id="engineered-title" className="max-w-5xl text-[clamp(3.3rem,7vw,7.5rem)] font-medium leading-[0.88] tracking-[-0.07em] lg:col-span-9">
                Engineered for Canada. <span className="text-black/38">Built with confidence.</span>
              </h2>
              <div className="lg:col-span-7 lg:col-start-5">
                <p className="border-t border-black/20 pt-7 text-2xl leading-9 tracking-[-0.03em] sm:text-3xl sm:leading-10">
                  Exceptional architecture deserves exceptional manufacturing.
                </p>
                <p className="mt-8 max-w-2xl text-base leading-8 text-black/70 sm:text-lg">
                  All of House Delivery&apos;s approved modular manufacturing partners hold the applicable Canadian manufacturing certifications and meet rigorous engineering, building performance and quality assurance standards.
                </p>
                <p className="mt-5 max-w-2xl text-base leading-8 text-black/70 sm:text-lg">
                  We work exclusively with appropriately certified modular manufacturing partners.
                </p>
                <p className="mt-5 max-w-2xl text-base leading-8 text-black/70 sm:text-lg">
                  Our approach combines precision factory manufacturing, advanced engineering, climate-appropriate building systems and professional Canadian installation to deliver exceptional quality, durability and lasting value.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="canadian-standards" aria-labelledby="standards-title" className="scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32 lg:px-12 lg:py-40">
          <div className="mx-auto max-w-[1504px]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d5c29f]">06 / Standards & quality</p>
            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-x-8">
              <h2 id="standards-title" className="max-w-5xl text-[clamp(3.3rem,7vw,7.5rem)] font-medium leading-[0.88] tracking-[-0.07em] lg:col-span-8">
                Canadian standards. <span className="text-white/45">Uncompromising quality.</span>
              </h2>
              <p className="max-w-xl border-t border-white/25 pt-7 text-base leading-8 text-white/75 sm:text-lg lg:col-span-4 lg:col-start-9 lg:self-end">
                A disciplined framework connects certified manufacturing with the engineering, systems and inspections each project requires.
              </p>
            </div>

            <div className="mt-16 grid border-t border-white/20 sm:grid-cols-2 lg:mt-24 lg:grid-cols-3">
              {standards.map(({ title, description, icon: Icon }, index) => (
                <article key={title} className="flex min-h-44 flex-col justify-between gap-6 border-b border-white/20 px-0 py-7 sm:min-h-56 sm:border-r sm:px-6 lg:min-h-64 lg:px-8 [&:nth-child(2n)]:sm:border-r-0 [&:nth-child(2n)]:lg:border-r [&:nth-child(3n)]:lg:border-r-0">
                  <div className="flex items-start justify-between gap-5 text-[#d5c29f]">
                    <Icon aria-hidden="true" className="size-6 stroke-[1.25]" />
                    <span className="text-[10px] font-semibold tracking-[0.16em] text-white/45">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <div>
                    <h3 className="text-xl font-medium tracking-[-0.035em] sm:text-2xl">{title}</h3>
                    <p className="mt-3 max-w-sm text-sm leading-6 text-white/62 sm:text-base sm:leading-7">{description}</p>
                  </div>
                </article>
              ))}
            </div>
            <p className="mt-8 max-w-3xl text-sm leading-7 text-white/55 sm:text-base">
              Factory certification governs manufacturing. Qualified Canadian professionals separately address project-specific engineering and building-code compliance, with permits and approvals determined by the applicable authority.
            </p>
          </div>
        </section>

        <section id="canadian-living" aria-labelledby="living-title" className="scroll-mt-20 bg-[#ded9cd] px-5 py-24 text-[#0b0c10] sm:px-8 sm:py-32 lg:px-12 lg:py-40">
          <div className="mx-auto max-w-[1504px]">
            <div className="flex items-center justify-between gap-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-black/50">07 / Designed for Canadian living</p>
              <House aria-hidden="true" className="size-8 stroke-1 text-black/35" />
            </div>
            <div className="mt-8 grid gap-12 lg:grid-cols-12 lg:gap-x-8">
              <h2 id="living-title" className="max-w-5xl text-[clamp(3.3rem,7vw,7.5rem)] font-medium leading-[0.88] tracking-[-0.07em] lg:col-span-9">
                Designed for <span className="text-black/38">Canadian living.</span>
              </h2>
              <div className="border-t border-black/20 pt-7 lg:col-span-7 lg:col-start-6">
                <p className="text-xl leading-9 tracking-[-0.025em] text-black/80 sm:text-2xl sm:leading-10">
                  Permanent residential construction, thoughtfully engineered for Canada&apos;s diverse climates, including northern and remote communities.
                </p>
                <p className="mt-7 max-w-2xl text-base leading-8 text-black/65 sm:text-lg">
                  Climate-appropriate building systems bring thermal comfort, durability and energy efficiency together with intelligent architectural design. Each solution is developed for its location, use and project requirements.
                </p>
              </div>
            </div>
            <div className="mt-20 grid gap-4 border-t border-black/20 pt-6 text-[10px] font-semibold uppercase tracking-[0.15em] text-black/55 sm:grid-cols-4 lg:mt-28">
              <span>Permanent residences</span><span>Thermal comfort</span><span>Lasting durability</span><span>Energy efficiency</span>
            </div>
          </div>
        </section>

        <section id="delivery-approach" aria-labelledby="delivery-title" className="scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32 lg:px-12 lg:py-40">
          <div className="mx-auto max-w-[1504px]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d5c29f]">08 / An integrated approach</p>
            <h2 id="delivery-title" className="mt-8 max-w-6xl text-[clamp(3.3rem,7vw,7.5rem)] font-medium leading-[0.88] tracking-[-0.07em]">
              From precision manufacturing <span className="text-white/45">to permanent installation.</span>
            </h2>
            <ol className="mt-16 grid border-t border-white/20 sm:grid-cols-2 lg:mt-24 lg:grid-cols-5">
              {deliverySteps.map(({ title, description, icon: Icon }, index) => (
                <li key={title} className="flex min-h-44 flex-col justify-between gap-6 border-b border-white/20 py-7 sm:min-h-52 sm:border-r sm:px-6 lg:min-h-64 lg:px-5 [&:nth-child(2n)]:sm:border-r-0 [&:nth-child(2n)]:lg:border-r [&:last-child]:lg:border-r-0">
                  <div className="flex items-start justify-between gap-4 text-[#d5c29f]">
                    <Icon aria-hidden="true" className="size-6 stroke-[1.25]" />
                    <span className="text-[10px] font-semibold tracking-[0.16em] text-white/45">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <div>
                    <h3 className="text-lg font-medium leading-6 tracking-[-0.03em]">{title}</h3>
                    <p className="mt-3 text-sm leading-6 text-white/62">{description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="inquiry-title" className="bg-[#ded9cd] px-5 py-24 text-[#0b0c10] sm:px-8 sm:py-32 lg:px-12 lg:py-40">
          <div className="mx-auto grid max-w-[1504px] gap-12 lg:grid-cols-12 lg:gap-x-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-black/48 lg:col-span-3">09 / Begin a conversation</p>
            <div className="lg:col-span-8 lg:col-start-5">
              <h2 id="inquiry-title" className="max-w-5xl text-[clamp(3.2rem,6.7vw,7.3rem)] font-medium leading-[0.9] tracking-[-0.07em]">
                The future of housing <span className="text-black/38">is taking shape.</span>
              </h2>
              <p className="mt-8 max-w-2xl text-lg leading-8 text-black/70 sm:text-xl sm:leading-9">
                Our modular housing collection is taking shape, with architectural designs, specifications and additional information being progressively added.
              </p>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-black/70 sm:text-xl sm:leading-9">
                Planning a modular housing project? We welcome the opportunity to discuss your vision.
              </p>
              <Link href={inquiryHref} className="group mt-10 inline-flex min-h-14 items-center justify-between gap-10 bg-[#0b0c10] px-6 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#373a42] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0b0c10]">
                Discuss Your Modular Housing Project
                <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none" />
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
