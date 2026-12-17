"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";

import type { HomeInclusionLevel } from "@/data/home-configurator";
import { homePricing } from "@/data/home-pricing";
import { cn } from "@/lib/cn";
import {
  addPlannerHomeViewContextToProject,
  buildPlannerDesignHref,
  readPlannerDesignSession,
} from "@/lib/planner-design-session";
import { matchesModelPlannerContext } from "@/lib/model-inquiry";
import { usePlannerHomeViewContext } from "@/lib/use-planner-home-view-context";

import { walkthroughQualification } from "@/data/project-next-steps";

type HomeDesignToolCalloutProps = {
  homeName: string;
  href?: string;
  variant: "primary" | "quiet";
  availability?: "available" | "coming-soon" | "preview-only";
  pricingSquareFeet?: number;
  appearance?: "editorial";
  editorialImage?: { src: string; alt: string };
  requiredChapterCount?: number;
  areaScope?: "model" | "combined-residences";
  plannerModelId?: string;
  reviewHref?: string;
  personalizedLookBookHref?: string;
};

export function HomeDesignToolCallout({
  homeName,
  href,
  variant,
  availability = "available",
  pricingSquareFeet,
  appearance,
  editorialImage,
  requiredChapterCount,
  areaScope,
  plannerModelId,
  reviewHref,
  personalizedLookBookHref,
}: HomeDesignToolCalloutProps) {
  const isPrimary = variant === "primary";
  const isPreviewOnly = availability === "preview-only";
  const isProjectSpecificDuplex =
    isPreviewOnly && homeName.toLowerCase().includes("salt spring");
  const isComingSoon = availability === "coming-soon";
  const headingId = `home-design-tool-${variant}-heading`;
  const plannerHomeContext = usePlannerHomeViewContext();
  const [firstNationsDesign, setFirstNationsDesign] = useState(false);
  useEffect(() => {
    const session = readPlannerDesignSession(window.location.search);
    if (session?.audience === "first-nations") {
      queueMicrotask(() => setFirstNationsDesign(true));
    }
  }, []);
  const [plannerActionError, setPlannerActionError] = useState("");
  const activePlannerContext =
    matchesModelPlannerContext(plannerHomeContext, { id: plannerModelId, name: homeName }) ? plannerHomeContext : undefined;

  function addHomeToProject() {
    if (!activePlannerContext || isPreviewOnly) return;
    const session = addPlannerHomeViewContextToProject(activePlannerContext);
    if (!session) {
      setPlannerActionError(
        "We couldn’t update this local project. Return to My Project and try again.",
      );
      return;
    }

    if (isComingSoon || !href) {
      window.location.assign(activePlannerContext.returnHref);
      return;
    }

    window.location.assign(
      buildPlannerDesignHref(`${window.location.pathname}${href}`, session),
    );
  }

  function openTierLookBook(tier: HomeInclusionLevel) {
    const url = new URL(window.location.href);
    url.searchParams.set("inclusionTier", tier);
    url.searchParams.delete("solaceTier");
    if (url.searchParams.get("lookbook") === "personalized") url.searchParams.delete("lookbook");
    url.hash = "home-inclusions";
    if (activePlannerContext) {
      const session = activePlannerContext.designSession ??
        addPlannerHomeViewContextToProject(activePlannerContext);
      if (!session) {
        setPlannerActionError(
          "We couldn’t update this local project. Return to My Project and try again.",
        );
        return;
      }
      window.location.assign(buildPlannerDesignHref(url.href, session));
      return;
    }
    window.location.assign(url.href);
  }

  return (
    <aside
      aria-labelledby={headingId}
      data-home-design-discovery={variant}
      data-home-design-availability={availability}
      className={cn(
        "border-t border-white/15 pt-7",
        isPrimary
          ? "mt-24 grid gap-12 lg:mt-32 lg:grid-cols-[0.9fr_1.1fr] lg:items-end lg:gap-24"
          : "grid max-w-5xl gap-8 md:grid-cols-[0.72fr_1.28fr] md:gap-14",
      )}
      data-home-design-presentation={appearance}
    >
      <div>
        <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/55">
          {isPreviewOnly
            ? isProjectSpecificDuplex
              ? "Project-Specific Duplex"
              : "Preview Model"
            : isComingSoon
            ? "Design Lookbook"
            : isPrimary
              ? "Interactive design experience"
              : "Continue the story"}
        </p>
        <h3
          id={headingId}
          className={cn(
            "mt-6 font-medium uppercase leading-[0.88] tracking-[-0.065em] text-white/88",
            isPrimary
              ? "max-w-3xl text-[clamp(3.5rem,7vw,7.5rem)]"
              : "max-w-xl text-[clamp(2.4rem,4.5vw,4.5rem)]",
          )}
        >
          {isPreviewOnly ? (
            isProjectSpecificDuplex ? (
              <>
                Duplex design
                <br />
                <span className="text-white/45">review.</span>
              </>
            ) : (
              <>
                Preview
                <br />
                <span className="text-white/45">model.</span>
              </>
            )
          ) : isComingSoon ? (
            <>
              Coming
              <br />
              <span className="text-white/45">Soon.</span>
            </>
          ) : isPrimary ? (
            <>
              Make {appearance === "editorial" ? homeName.replace(/\s+House$/, "") : homeName}
              <br />
              <span className="text-white/45">yours.</span>
            </>
          ) : (
            <>
              Like what you see?
              <br />
              <span className="text-white/45">Make it yours.</span>
            </>
          )}
        </h3>
        {appearance === "editorial" && editorialImage ? (
          <div className="home-pilot-design-image relative mt-8 aspect-[4/3] overflow-hidden">
            <Image src={editorialImage.src} alt={editorialImage.alt} fill quality={95} unoptimized sizes="(max-width: 1023px) 100vw, 35vw" className="object-cover" />
          </div>
        ) : null}
      </div>

      <div className={cn("max-w-2xl", isPrimary && "lg:justify-self-end")}>
        {isPrimary && !isPreviewOnly && !isComingSoon && !firstNationsDesign && activePlannerContext?.audience !== "first-nations" ? <p data-home-walkthrough-invitation className="mb-6 text-sm leading-7 text-white/60"><span className="font-medium text-white/84">Experience your home before it&apos;s built.</span> Explore an optional personalized architectural walkthrough of your selected design, interiors and finishes. {walkthroughQualification}</p> : null}
        {isPrimary && !isPreviewOnly && !isComingSoon && reviewHref && !activePlannerContext ? <Link href={reviewHref} className="mb-6 inline-flex min-h-11 items-center gap-3 border-b border-white/30 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/78 hover:text-white">Request a Project Review without a Look Book <ArrowRight aria-hidden="true" className="size-4" /></Link> : null}
        {appearance === "editorial" && requiredChapterCount ? <p className="mb-6 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#d5c29f]">{requiredChapterCount} required design chapters</p> : null}
        {appearance === "editorial" && areaScope === "combined-residences" && pricingSquareFeet ? <p className="mb-6 text-sm leading-7 text-white/80">Combined model area: {pricingSquareFeet.toLocaleString("en-CA")} sq. ft. Select each residence’s interior tier independently in the existing Look Book.</p> : null}
        {pricingSquareFeet && isPrimary ? (
          <div data-home-pricing>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
              Plan your budget
            </p>
            <p className="mt-3 text-sm leading-7 text-white/52">
              Starting House Delivery housing-package pricing for this {pricingSquareFeet.toLocaleString("en-CA")} sq. ft. home. All prices in CAD.
            </p>
            <p className="mt-4 text-sm leading-7 text-white/70">
              These are starting prices for the House Delivery housing package, not the completed cost of a finished home.
            </p>
            <div data-home-package-options={appearance === "editorial" ? "" : undefined} className="mt-7 grid gap-7 sm:grid-cols-2">
              {(["premium", "signature"] as const).map((tier) => {
                const option = homePricing[tier];
                return (
                  <div key={tier} data-home-package={appearance === "editorial" ? tier : undefined} className="border-t border-white/20 pt-5">
                    <h4 className="text-lg font-medium text-white/88">{option.label}</h4>
                    <p className="mt-3 text-sm text-white/60">
                      Housing package from <span className="whitespace-nowrap">${option.rate} / sq. ft.</span>
                    </p>
                    <p className="mt-3 text-2xl tracking-[-0.04em] text-white/90">
                      ${(option.rate * pricingSquareFeet).toLocaleString("en-CA")}
                    </p>
                    <p className="mt-1 text-xs text-white/50">Starting housing package</p>
                    <button
                      type="button"
                      disabled={isPreviewOnly || isComingSoon || !href}
                      onClick={() => openTierLookBook(tier)}
                      data-home-tier={tier}
                      className="mt-5 flex min-h-16 w-full items-center justify-center border border-white bg-white px-4 py-4 text-center text-[11px] font-semibold uppercase leading-5 tracking-[0.06em] text-[#0b0c10] transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Design My {homeName} — {option.label}{isPreviewOnly || isComingSoon || !href ? " — Coming soon" : ""}
                    </button>
                    <p className="mt-3 text-xs leading-5 text-white/55">
                      Create your personalized House Look Book.
                    </p>
                  </div>
                );
              })}
            </div>
            {personalizedLookBookHref && !activePlannerContext ? (
              <a href={personalizedLookBookHref} className="mt-6 inline-flex min-h-12 items-center gap-4 border-b border-white/40 text-left text-xs font-semibold uppercase tracking-[0.12em] text-white hover:border-white focus-visible:outline-2 focus-visible:outline-offset-4">
                Create a Look Book from an interior collection <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </a>
            ) : null}
            <div data-home-package-qualifications={appearance === "editorial" ? "" : undefined} className="mt-6 space-y-2 text-xs leading-6 text-white/55">
              <p>Final housing-package pricing varies with design selections, architectural complexity, glazing, structural requirements, project location and logistics. Highly customized homes and alternate structural systems, including timber, are priced project-specifically following review of the plans and specifications.</p>
              <p><strong>Package pricing includes the coordinated building package, standard project logistics and applicable import tariffs based on the confirmed project scope.</strong></p>
              <p>Appliances are selected separately.</p>
              <p><strong>Assembly &amp; erection can be provided as a separate project-specific package.</strong> With factory production typically completed in 40–45 days after approved drawings and payment, and site preparation progressing in parallel, House Delivery is designed to move projects from approval to assembly in months, subject to site readiness, shipping and local requirements.</p>
              <p>Remote, island, northern and special-access delivery requirements are quoted separately. Site work, foundations, services and local trades are project-specific. Applicable sales taxes are extra.</p>
            </div>
            {isPreviewOnly ? (
              <div className="mt-6 text-sm leading-7 text-white/52">
                <p>
                  Available to explore. Project selection, Design My Home and Look Book
                  configuration are coming soon.
                </p>
                {activePlannerContext ? (
                  <Link
                    href={activePlannerContext.returnHref}
                    className="mt-5 inline-flex min-h-12 items-center gap-3 border-b border-white/28 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/72 hover:border-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    Return to My Project
                    <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : isPreviewOnly ? (
          <>
            <div
              className={cn(
                "space-y-4 text-white/52",
                isPrimary
                  ? "text-base leading-8 lg:text-lg"
                  : "text-sm leading-7 sm:text-base",
              )}
            >
              {isProjectSpecificDuplex ? (
                <>
                  <p>
                    The Salt Spring contains two independent residences and is
                    configured on a project-specific basis. House Delivery will
                    coordinate finishes, inclusions and design direction with the
                    purchaser during project review.
                  </p>
                  <p>
                    My Look Book is not currently offered for this duplex model.
                  </p>
                  <p className="font-medium text-white/72">
                    Pricing is project-specific.
                  </p>
                </>
              ) : (
                <p>
                  Available to explore. Project selection, Design My Home and Look Book
                  configuration are coming soon.
                </p>
              )}
            </div>
            {activePlannerContext ? (
              <Link
                href={activePlannerContext.returnHref}
                className="group mt-7 inline-flex min-h-12 items-center gap-3 border-b border-white/28 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/72 transition-[border-color,color] hover:border-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Return to My Project
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform group-hover:translate-x-1"
                  strokeWidth={1.5}
                />
              </Link>
            ) : null}
          </>
        ) : isComingSoon ? (
          <>
            <div
              className={cn(
                "space-y-4 text-white/52",
                isPrimary
                  ? "text-base leading-8 lg:text-lg"
                  : "text-sm leading-7 sm:text-base",
              )}
            >
              <p>
                We’re currently preparing the curated interior and exterior
                design collections for this home.
              </p>
              <p>
                Explore the home today, and check back soon to create your
                personalized lookbook.
              </p>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4">
              {activePlannerContext && !activePlannerContext.designSession ? (
                <button
                  type="button"
                  onClick={addHomeToProject}
                  className="inline-flex min-h-12 items-center border border-white/32 px-5 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-white/78"
                >
                  Add {homeName} to My Project
                </button>
              ) : (
                <span
                  aria-disabled="true"
                  data-lookbook-coming-soon-cta
                  className="inline-flex min-h-12 items-center border border-white/16 px-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/38"
                >
                  Design Lookbook Coming Soon
                </span>
              )}
              <Link
                href="/#reserve"
                className="group inline-flex min-h-12 items-center gap-3 border-b border-white/28 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/72 transition-[border-color,color] hover:border-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Contact House Delivery
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform group-hover:translate-x-1"
                  strokeWidth={1.5}
                />
              </Link>
            </div>
          </>
        ) : (
          <>
            <p
              className={cn(
                "text-white/52",
                isPrimary
                  ? "text-base leading-8 lg:text-lg"
                  : "text-sm leading-7 sm:text-base",
              )}
            >
              {isPrimary
                ? `Choose the key finishes for ${homeName} and create your personal Look Book.`
                : `Explore the design options for ${homeName}.`}
            </p>
            {activePlannerContext && !activePlannerContext.designSession ? (
              <button
                type="button"
                onClick={addHomeToProject}
                className={cn(
                  "group mt-7 inline-flex min-h-12 items-center justify-between gap-10 border-b border-white/28 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-white/72 transition-[border-color,color] hover:border-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white",
                  isPrimary ? "min-w-64 pb-3" : "min-w-52 pb-2",
                )}
              >
                Add {homeName} to My Project
                <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" strokeWidth={1.5} />
              </button>
            ) : (
              <a
                href={href}
                className={cn(
                  "group mt-7 inline-flex min-h-12 items-center justify-between gap-10 border-b border-white/28 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/72 transition-[border-color,color] hover:border-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white",
                  isPrimary ? "min-w-64 pb-3" : "min-w-52 pb-2",
                )}
              >
                {activePlannerContext?.designSession
                  ? `Design ${homeName} for My Project`
                  : isPrimary
                    ? `Design My ${homeName}`
                    : `Explore ${homeName} Design Options`}
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform group-hover:translate-x-1"
                  strokeWidth={1.5}
                />
              </a>
            )}
          </>
        )}
        {plannerActionError ? <p role="alert" className="mt-4 text-xs leading-5 text-white/58">{plannerActionError}</p> : null}
      </div>
    </aside>
  );
}
