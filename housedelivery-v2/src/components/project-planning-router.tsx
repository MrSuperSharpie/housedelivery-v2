import { ArrowRight, ArrowUpLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const paths = [
  {
    id: "first-nation",
    name: "First Nation or Indigenous community",
    title: "Community housing",
    summary:
      "Start with your Nation’s housing priorities. Consider the mix of homes, land, servicing and opportunities for local trades and training.",
    image: "/First Nations 1.webp",
    explore: ["Explore First Nations housing", "/first-nations-inspired"],
    planner: "/first-nations-project-planner",
  },
  { id: "developer", name: "Developer or landowner" },
  { id: "general-contractor", name: "General contractor" },
  { id: "municipality-non-profit", name: "Municipality or nonprofit" },
] as const;

function Entry({
  href,
  title,
  detail,
}: {
  href: string;
  title: string;
  detail?: string;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="group flex min-h-16 items-center justify-between gap-5 border-b border-white/20 py-4 transition-colors hover:text-[#e2cda7] sm:min-h-[72px]"
    >
      <span className="text-lg leading-tight tracking-tight md:text-xl xl:text-2xl">
        {title}
        {detail && (
          <span className="mt-1.5 block max-w-md text-sm leading-relaxed tracking-normal text-white/70">
            {detail}
          </span>
        )}
      </span>
      <ArrowRight
        className="size-5 shrink-0 text-[#d5c29f] transition-transform motion-safe:group-hover:translate-x-1"
        aria-hidden
      />
    </Link>
  );
}

export function ProjectPlanningRouter({ audience }: { audience?: string }) {
  const selection = paths.find((item) => item.id === audience);
  if (selection && selection.id !== "first-nation") {
    return <OrganizationOptions audience={selection.id} />;
  }
  const selected = selection;
  return (
    <div className="mx-auto grid max-w-[1504px] gap-8 lg:grid-cols-[1fr_1.06fr] lg:items-center lg:gap-[6vw]">
      <div className="relative order-last h-[47vw] max-h-[800px] overflow-hidden lg:order-first lg:h-[min(77svh,770px)] lg:min-h-[500px]">
        <Image
          src={selected?.image ?? "/images/homes/mayne/mayne-hero.jpg"}
          alt=""
          fill
          sizes="(min-width: 1600px) 700px, (min-width: 1024px) 44vw, 100vw"
          quality={90}
          className="object-cover"
        />
      </div>
      <div>
        {selected ? (
          <Link
            href="/plan-a-housing-project"
            className="inline-flex min-h-11 items-center gap-3 text-sm text-[#d5c29f] hover:underline"
          >
            <ArrowUpLeft size={17} aria-hidden /> Change selection
          </Link>
        ) : (
          <p className="eyebrow">Plan a housing project</p>
        )}
        <h1 className="mt-5 text-balance text-[clamp(2.6rem,5.1vw,5.7rem)] font-medium leading-[.98] tracking-[-.06em]">
          {selected?.title ?? "What are you planning?"}
        </h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 lg:text-lg">
          {selected?.summary ??
            "Choose the role that fits you best. You can ask for a review now or work through the details at your own pace."}
        </p>
        {selected ? (
          <div
            className="mt-7 border-t border-white/25"
            data-project-planning-size
          >
            <Entry
              title="Request a project review"
              href="/?audience=first-nation#reserve"
              detail="Introduce your project and share your contact details. No design selections required."
            />
            <Entry
              title="Use the project planner"
              href={selected.planner}
              detail="Choose your homes, complete each configurable design group and review your project before submitting."
            />
            <Entry title={selected.explore[0]} href={selected.explore[1]} />
          </div>
        ) : (
          <div
            className="mt-7 border-t border-white/25"
            data-project-planning-audience
          >
            {paths.map((item) => (
              <Entry
                key={item.id}
                title={item.name}
                href={`/plan-a-housing-project?for=${item.id}`}
              />
            ))}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/20 py-4">
              <span className="text-lg tracking-tight md:text-xl xl:text-2xl">
                Homeowner or property owner
              </span>
              <div className="flex flex-wrap gap-x-5 text-sm text-[#d5c29f]">
                <Link
                  href="/#reserve"
                  className="inline-flex min-h-11 items-center hover:underline"
                >
                  Request a Project Review
                </Link>
                <Link
                  href="/#models"
                  className="inline-flex min-h-11 items-center hover:underline"
                >
                  Browse Homes
                </Link>
              </div>
            </div>
            <Link
              className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm text-[#d5c29f] underline underline-offset-4"
              href="/#reserve"
              prefetch={false}
            >
              Go straight to a project review
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

// Keep the existing two choices and destinations for the other organizations.
function OrganizationOptions({
  audience,
}: {
  audience: Exclude<(typeof paths)[number]["id"], "first-nation">;
}) {
  const labels = {
    developer: "Developer / Landowner",
    "general-contractor": "General Contractor",
    "municipality-non-profit": "Municipality / Non-Profit",
  };
  return (
    <div className="mx-auto max-w-[1504px]">
      <div className="grid grid-cols-12 gap-y-12 border-t border-white/12 pt-7 lg:gap-x-8">
        <p className="eyebrow col-span-12 lg:col-span-3">
          Plan a Housing Project
        </p>
        <div className="col-span-12 lg:col-span-8 lg:col-start-4">
          <h1 className="max-w-5xl text-[clamp(3.6rem,8vw,8.5rem)] font-medium leading-[0.82] tracking-[-0.075em] text-white/92">
            What are you
            <br />
            <span className="text-white/38">planning?</span>
          </h1>
        </div>
      </div>

      <div
        className="mt-16 border-y border-white/12 py-8 sm:py-10 lg:mt-24"
        data-project-planning-size
      >
        <Link
          href="/plan-a-housing-project"
          className="inline-flex min-h-11 items-center gap-3 text-sm text-[#d5c29f] hover:underline"
        >
          <ArrowUpLeft size={17} aria-hidden /> Change selection
        </Link>
        <p className="mt-8 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/38">
          {labels[audience]}
        </p>
        <h2 className="mt-5 text-[clamp(2.6rem,5vw,5.5rem)] font-medium leading-[0.88] tracking-[-0.065em] text-white/90">
          How would you like to begin?
        </h2>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          <Link
            href={`/?audience=${audience}#reserve`}
            className="inline-flex min-h-16 items-center justify-between gap-6 border border-white/22 px-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/78 transition-colors hover:border-white hover:bg-white hover:text-[#0b0c10] sm:px-6"
          >
            Request a Project Review{" "}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <Link
            href={`/project-portfolio-planner?audience=${audience}`}
            className="inline-flex min-h-16 items-center justify-between gap-6 bg-white px-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0b0c10] transition-colors hover:bg-white/82 sm:px-6"
          >
            Use the Project Planner{" "}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <p className="mt-5 max-w-xl text-xs leading-5 text-white/48">
          Request a review to introduce your project now, or use the planner to
          organize more details first.
        </p>
      </div>
    </div>
  );
}
