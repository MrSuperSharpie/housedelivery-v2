import type { Metadata } from "next";

import { ProjectPlanningRouter } from "@/components/project-planning-router";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Plan a Housing Project",
  alternates: { canonical: "/plan-a-housing-project" },
  description:
    "Choose the House Delivery pathway for an individual home or a multi-home housing project.",
};

export default async function PlanAHousingProjectPage({ searchParams }: { searchParams: Promise<{ for?: string | string[] }> }) {
  const audience = (await searchParams).for;
  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-[#0b0c10] px-5 pb-16 pt-28 text-white sm:px-8 lg:px-12">
        <ProjectPlanningRouter audience={typeof audience === "string" ? audience : undefined} />
      </main>
    </>
  );
}
