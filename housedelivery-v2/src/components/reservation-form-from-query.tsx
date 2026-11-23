"use client";

import { useSearchParams } from "next/navigation";
import { ReservationForm } from "@/components/reservation-form";
import type { HomeModel } from "@/data/models";
import { carriageHomes } from "@/data/carriage-homes";
import { catalogModels } from "@/data/catalog";
import { resolveInitialModelSlug } from "@/lib/model-inquiry";

export function ReservationFormFromQuery({ models }: { models: readonly HomeModel[] }) {
  const searchParams = useSearchParams();
  const initialModel = resolveInitialModelSlug(searchParams.get("model"), models);
  const design = searchParams.get("design");
  const selectedDesign = design?.startsWith("laneway-carriage:")
    ? carriageHomes.find(home => home.slug === design.slice("laneway-carriage:".length))
    : design?.startsWith("cmhc:")
      ? catalogModels.find(home => home.slug === design.slice("cmhc:".length))
      : undefined;
  const designInterest = selectedDesign
    ? `${design?.startsWith("cmhc:") ? "CMHC Pre-Reviewed" : "Laneway & Carriage"} / ${selectedDesign.name}`
    : undefined;
  const audience = searchParams.get("audience");
  const audienceLabel = audience === "first-nation" ? "First Nation / Indigenous Community"
    : audience === "general-contractor" ? "General Contractor"
    : audience === "developer" ? "Developer / Landowner"
    : audience === "municipality-non-profit" ? "Municipality / Non-Profit"
    : undefined;
  return <ReservationForm key={`${initialModel}:${designInterest ?? ""}:${audienceLabel ?? ""}`} models={models} initialModel={initialModel} designInterest={designInterest} audienceLabel={audienceLabel} />;
}
