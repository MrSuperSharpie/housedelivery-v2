import Link from "next/link";

const footerLinkClassName = "flex min-h-11 items-center transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:block sm:min-h-0";

export function SiteFooter() {
  return (
    <footer className="bg-[#0b0c10] px-5 pb-10 pt-20 text-white sm:px-8 lg:px-12 lg:pt-28">
      <div className="mx-auto max-w-[1504px]">
        <div className="grid gap-12 border-b border-white/15 pb-16 md:grid-cols-2 lg:grid-cols-[1.5fr_0.7fr_0.7fr]">
          <div>
            <p className="text-4xl font-medium tracking-[-0.06em] sm:text-6xl">
              House Delivery Inc.
            </p>
            <p className="mt-5 max-w-sm text-sm leading-6 text-white/43">
              Pre-engineered component homes, coordinated from first
              feasibility through site assembly.
            </p>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-[0.2em] text-white/30">
              Explore
            </p>
            <div className="mt-5 space-y-3 text-sm text-white/62">
              <Link className={footerLinkClassName} href="/#models">
                Home models
              </Link>
              <Link className={footerLinkClassName} href="/modular-housing">
                Modular Housing
              </Link>
              <Link className={footerLinkClassName} href="/inclusions">
                Inclusions Library
              </Link>
              <Link className={footerLinkClassName} href="/how-it-works">
                Delivery process
              </Link>
              <Link
                className={footerLinkClassName}
                href="/first-nations-inspired"
              >
                First Nations designs
              </Link>
              <Link className={footerLinkClassName} href="/#certainty">
                Project certainty
              </Link>
            </div>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-[0.2em] text-white/30">
              Connect
            </p>
            <div className="mt-5 space-y-3 text-sm text-white/62">
              <Link className={footerLinkClassName} href="/warranty">
                Warranty &amp; Support
              </Link>
              <a
                className={footerLinkClassName}
                href="mailto:hello@housedelivery.ca"
              >
                Email
              </a>
              <Link className={footerLinkClassName} href="/plan-a-housing-project">
                Start your project
              </Link>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-7 text-[9px] uppercase tracking-[0.16em] text-white/28 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p>© 2026 House Delivery Inc. All rights reserved.</p>
            <Link
              className="transition-colors hover:text-white/70"
              href="/privacy"
            >
              Privacy &amp; Cookies
            </Link>
          </div>
          <p>Homes delivered, not just built.</p>
        </div>

        <div className="mt-8 border-t border-white/10 pt-8">
          <p className="max-w-5xl text-sm leading-6 text-neutral-400">
            A proudly Qalipu First Nation-owned business, operating with
            respect on the traditional and unceded territories of the Musqueam,
            Squamish, and Tsleil-Waututh Nations.
          </p>
        </div>
      </div>
    </footer>
  );
}
