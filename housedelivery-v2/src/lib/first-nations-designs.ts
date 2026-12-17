import { getHomeConfiguratorRegistration } from "@/data/home-configurators";
import { resolveLookBookConfiguration } from "@/lib/lookbook/validate-configuration";
import type {
  PlannerCatalogItem,
  PlannerDesignVariation,
  PlannerPortfolioLine,
} from "@/lib/project-planner";

// A tier or a stale "complete" flag alone cannot stand in for a saved Look Book.
// Older completed designs can predate tier selection and server configuration IDs.
export function resolveCurrentLookBook(
  model: PlannerCatalogItem,
  group: PlannerDesignVariation,
) {
  const config = group.configuration;
  if (
    group.status !== "complete" ||
    !config ||
    typeof group.lookBookReference !== "string" ||
    !group.lookBookReference.trim() ||
    config.lookBookPersonalization?.reference !== group.lookBookReference ||
    group.inclusionTier !== config.inclusionTier ||
    Boolean(group.culturalExteriorInterest) !==
      Boolean(config.culturalExteriorInterest)
  )
    return undefined;

  const registration = getHomeConfiguratorRegistration(
    "custom-home",
    model.id.replace(/^custom:/, ""),
  );
  if (!registration?.definition || registration.migrationStatus !== "canonical")
    return undefined;
  try {
    const definition = registration.definition;
    return {
      registration,
      definition,
      ...resolveLookBookConfiguration(definition, config),
    };
  } catch {
    return undefined;
  }
}

export function firstNationsDesigns(
  portfolio: readonly PlannerPortfolioLine[],
  catalog: readonly PlannerCatalogItem[],
) {
  const planningOnly: string[] = [];
  const unavailable: string[] = [];
  const outstanding = new Set<string>();
  let total = 0;
  for (const line of portfolio) {
    const model = catalog.find((item) => item.id === line.modelId);
    if (!model || model.selectionStatus === "preview-only") {
      unavailable.push(line.id);
      continue;
    }
    if (!model.designChapters.length || !model.buildMyHref) {
      planningOnly.push(model.name);
      continue;
    }
    const assigned = line.designVariations.reduce(
      (sum, group) => sum + group.assignedQuantity,
      0,
    );
    if (!line.designVariations.length || assigned !== line.quantity) {
      unavailable.push(line.id);
      continue;
    }
    for (const group of line.designVariations) {
      total++;
      if (!resolveCurrentLookBook(model, group)) outstanding.add(group.id);
    }
  }
  return {
    total,
    outstanding,
    planningOnly,
    unavailable,
    blocked: outstanding.size > 0 || unavailable.length > 0,
  };
}
