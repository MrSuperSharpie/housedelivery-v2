import type { Metadata } from "next";

import { FirstNationsProjectPlanner } from "@/components/first-nations-project-planner";
import { PlannerIntroduction } from "@/components/planner-introduction";
import { SiteHeader } from "@/components/site-header";
import {
  firstNationsFundingCorridors,
  firstNationsPlannerCatalog,
} from "@/data/first-nations-planner";

export const metadata: Metadata = {
  title: "First Nations Project & Portfolio Planner",
  description:
    "Build a preliminary community housing portfolio, explore planning readiness and prepare for a House Delivery project review.",
};

export default function FirstNationsProjectPlannerPage() {
  return (
    <>
      <SiteHeader showProjectReviewAction={false} />
      <main className="bg-[#0b0c10] text-white">
        <PlannerIntroduction />
        <FirstNationsProjectPlanner
          catalog={firstNationsPlannerCatalog}
          fundingCorridors={firstNationsFundingCorridors}
        />
      </main>
    </>
  );
}
