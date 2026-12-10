"use client";

import { ArrowLeft, Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { HousingConciergeLauncher } from "@/components/housing-concierge-launcher";
import { cn } from "@/lib/cn";
import { readPlannerHomeViewReturnHref } from "@/lib/planner-design-session";
import { usePlannerHomeViewContext } from "@/lib/use-planner-home-view-context";

const links = [
  { label: "Homes", href: "/#home-types" },
  { label: "Modular Housing", href: "/modular-housing" },
  { label: "Inclusions", href: "/inclusions" },
  { label: "How it works", href: "/how-it-works" },
  { label: "First Nations", href: "/first-nations-inspired" },
  { label: "CMHC", href: "/#cmhc" },
  { label: "Why House Delivery Inc.", href: "/#certainty" },
] as const;

export function SiteHeader({
  showProjectReviewAction = true,
}: {
  showProjectReviewAction?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [plannerReturnHref, setPlannerReturnHref] = useState<string>();
  const plannerHomeContext = usePlannerHomeViewContext();

  useEffect(() => {
    if (!isOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      menuButton.current?.focus();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  useEffect(() => {
    let active = true;
    window.queueMicrotask(() => {
      if (active) {
        setPlannerReturnHref(
          readPlannerHomeViewReturnHref(window.location.search),
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#0b0c10]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1600px] items-center justify-between px-5 sm:px-8 lg:px-8 xl:px-10 2xl:px-12">
        <Link href="/" className="group flex shrink-0 items-center">
          <Image
            src="/images/brand/house-delivery-logo-tan.png"
            alt="House Delivery Inc."
            width={1370}
            height={537}
            sizes="(max-width: 639px) 96px, (max-width: 1023px) 128px, 140px"
            quality={100}
            unoptimized={true}
            className="h-12 w-auto object-contain sm:h-16 lg:h-[58px] xl:h-16 2xl:h-[70px]"
          />
        </Link>

        <nav
          className="hidden items-center gap-4 xl:flex xl:gap-5 2xl:gap-7"
          aria-label="Primary"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap text-[11px] text-white/60 transition-colors hover:text-white xl:text-xs"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2 lg:gap-4 xl:gap-5">
          <a
            href="mailto:hello@housedelivery.ca"
            className="hidden whitespace-nowrap text-[11px] text-white/60 transition-colors hover:text-white 2xl:block 2xl:text-xs"
          >
            hello@housedelivery.ca
          </a>
          <HousingConciergeLauncher />
          {showProjectReviewAction ? (
            <Link
              href="/plan-a-housing-project"
              className="hidden whitespace-nowrap border border-white bg-white px-4 py-3 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#0b0c10] transition-colors hover:bg-transparent hover:text-white xl:block xl:px-5 xl:text-[10px] 2xl:text-[11px] 2xl:tracking-[0.16em]"
            >
              Start your project
            </Link>
          ) : null}
          <button
            ref={menuButton}
            type="button"
            className="grid size-11 place-items-center xl:hidden"
            onClick={() => setIsOpen((open) => !open)}
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            aria-label={isOpen ? "Close navigation" : "Open navigation"}
          >
            {isOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <nav
        id="mobile-navigation"
        className={cn(
          "overflow-y-auto overscroll-contain border-t border-white/10 bg-[#0b0c10] transition-[max-height,opacity] duration-300 xl:hidden",
          isOpen
            ? "visible max-h-[calc(100dvh-76px)] opacity-100"
            : "invisible max-h-0 opacity-0",
        )}
        aria-label="Mobile"
        aria-hidden={!isOpen}
      >
        <div className="space-y-1 px-5 py-5 sm:px-8">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="block border-b border-white/10 py-4 text-sm text-white/75"
              onClick={() => setIsOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          {showProjectReviewAction ? (
            <Link
              href="/plan-a-housing-project"
              className="mt-5 block bg-white px-5 py-4 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#0b0c10]"
              onClick={() => setIsOpen(false)}
            >
              Start your project
            </Link>
          ) : null}
        </div>
      </nav>

      {plannerHomeContext || plannerReturnHref ? (
        <div className="absolute inset-x-0 top-full border-b border-black/14 bg-[#e7e3d8] text-[#111216] shadow-[0_12px_32px_rgba(0,0,0,0.12)]">
          <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-5 py-3 sm:px-8 md:flex-row md:items-center md:justify-between md:gap-8 lg:px-12">
            {plannerHomeContext ? (
              <div data-planner-home-context className="flex flex-wrap items-center gap-x-7 gap-y-1">
                <div>
                  <p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-black/42">Inside My Project</p>
                  <p className="mt-1 text-sm font-medium tracking-[-0.02em]">{plannerHomeContext.projectName}</p>
                </div>
                <p className="text-xs text-black/58">{plannerHomeContext.totalHomes} homes total</p>
                <p className="text-xs font-medium">{plannerHomeContext.homeName} × {plannerHomeContext.homeQuantity}</p>
              </div>
            ) : null}
            <Link
              href={plannerHomeContext?.returnHref ?? plannerReturnHref!}
              className="inline-flex min-h-10 shrink-0 items-center gap-3 text-[9px] font-semibold uppercase tracking-[0.17em] text-black/72 transition-colors hover:text-black"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              Return to My Project
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
