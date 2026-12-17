import { ArrowDown, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export function PlannerIntroduction() {
  return (
    <section
      aria-labelledby="planner-title"
      className="mx-auto max-w-[1600px] px-5 pb-7 pt-28 sm:px-8 sm:pb-10 lg:px-12 lg:pt-32"
    >
      <div className="grid items-stretch gap-7 md:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div className="self-center md:py-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-[#d2b68a]">
            First Nation or Indigenous community · Project planner
          </p>
          <h1
            id="planner-title"
            className="mt-5 text-[clamp(2.55rem,5.4vw,5.4rem)] font-medium leading-[1.01] tracking-[-0.055em] text-balance"
          >
            Plan housing for your community.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 lg:text-lg">
            Choose a mix of homes for your Nation. Identify local participation
            priorities and the site questions you want to bring to council.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-1">
            <a
              href="#planner-workspace"
              className="inline-flex min-h-12 items-center gap-6 bg-[#e7e3d8] px-5 text-sm font-medium text-[#0b0c10] transition-colors hover:bg-white"
            >
              Open planner <ArrowDown size={16} aria-hidden="true" />
            </a>
            <Link
              href="/?audience=first-nation#reserve"
              prefetch={false}
              className="inline-flex min-h-12 items-center gap-2 text-sm font-medium underline decoration-white/35 underline-offset-4 hover:decoration-white"
            >
              Request a project review{" "}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="relative aspect-[2.25] overflow-hidden bg-white/5 md:aspect-auto">
          <Image
            src="/First Nations 1.webp"
            alt="Timber gathering space overlooking a forested coastline"
            fill
            loading="eager"
            fetchPriority="high"
            quality={90}
            sizes="(min-width: 1600px) 720px, (min-width: 1100px) 50vw, 95vw"
            className="object-cover"
          />
        </div>
      </div>
      <div className="mt-6 grid gap-x-8 gap-y-2 border-t border-white/20 pt-4 text-sm leading-relaxed text-white/70 lg:grid-cols-2 lg:gap-14">
        <p>
          <strong className="font-medium text-white">8 steps.</strong> Choose
          homes and save a Look Book for each configurable design group before
          Readiness. Funding questions are optional.
        </p>
        <p>
          Your draft stays in this browser as you plan. Pricing, funding,
          financing and approvals require separate review.
        </p>
      </div>
    </section>
  );
}
