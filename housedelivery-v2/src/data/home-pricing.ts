import type {
  HomeConfiguration,
  HomeConfiguratorDefinition,
  HomeInclusionLevel,
} from "@/data/home-configurator";

export const homePricing = {
  premium: { label: "Premium", rate: 250 },
  signature: { label: "Signature", rate: 300 },
} as const;

export function getConfirmedHomeFinishLevels(
  definition: HomeConfiguratorDefinition,
  configuration: HomeConfiguration,
): readonly HomeInclusionLevel[] {
  const levels = new Set<HomeInclusionLevel>();
  for (const category of definition.categories) {
    if (category.kind === "coordinated") continue;
    if (category.kind === "flooring") {
      for (const zone of category.zones) {
        const selected = configuration.flooringSelections[zone.id];
        if (selected?.status !== "confirmed") continue;
        const option = zone.options.find((item) => item.id === selected.optionId);
        if (option && !option.shared) levels.add(option.level);
      }
    } else {
      const selected = configuration.inclusionSelections[category.id];
      if (selected?.status !== "confirmed") continue;
      const option = category.options.find((item) => item.id === selected.optionId);
      if (option && !option.shared) levels.add(option.level);
    }
  }
  return [...levels];
}

export function getHomeConfigurationFinishLevel(
  definition: HomeConfiguratorDefinition,
  configuration: HomeConfiguration,
): HomeInclusionLevel | undefined {
  const levels = getConfirmedHomeFinishLevels(definition, configuration);
  if (levels.length > 1) return undefined;
  const saved = configuration.finishLevel;
  if (saved && levels[0] && saved !== levels[0]) return undefined;
  return saved ?? levels[0];
}

export function getHomeTierDefinition(
  definition: HomeConfiguratorDefinition,
  tier: HomeInclusionLevel,
): HomeConfiguratorDefinition {
  return {
    ...definition,
    categories: definition.categories.map((category) => {
      if (category.kind === "coordinated") return category;
      if (category.kind === "flooring") {
        return {
          ...category,
          zones: category.zones.map((zone) => ({
            ...zone,
            options: zone.options.filter((option) => (option.shared || option.level === tier) && !option.legacyOnly),
          })),
        };
      }
      return {
        ...category,
        options: category.options.filter((option) => (option.shared || option.level === tier) && !option.legacyOnly),
      };
    }),
  };
}

// Saved project choices must obey the selected tier too. Removing an incompatible
// choice invalidates completion so it cannot survive in the summary or Look Book.
export function applyHomeTier(
  definition: HomeConfiguratorDefinition,
  configuration: HomeConfiguration,
): HomeConfiguration {
  if (definition.homeId !== configuration.homeId) {
    throw new Error("The configuration must belong to the selected home.");
  }
  const inclusionSelections: HomeConfiguration["inclusionSelections"] = {};
  const flooringSelections: HomeConfiguration["flooringSelections"] = {};
  for (const category of definition.categories) {
    if (category.kind === "coordinated") continue;
    if (category.kind === "flooring") {
      for (const zone of category.zones) {
        const selected = configuration.flooringSelections[zone.id];
        if (selected && zone.options.some((option) => option.id === selected.optionId)) {
          flooringSelections[zone.id] = selected;
        }
      }
    } else {
      const selected = configuration.inclusionSelections[category.id];
      if (selected && category.options.some((option) => option.id === selected.optionId)) {
        inclusionSelections[category.id] = selected;
      }
    }
  }
  const removed =
    Object.keys(inclusionSelections).length !== Object.keys(configuration.inclusionSelections).length ||
    Object.keys(flooringSelections).length !== Object.keys(configuration.flooringSelections).length;
  const first = definition.categories.find(
    (category) => category.kind === "room-look" || category.kind === "standard",
  );
  if (first && (first.kind === "room-look" || first.kind === "standard") && !inclusionSelections[first.id] && first.options[0]) {
    inclusionSelections[first.id] = { optionId: first.options[0].id, status: "draft" };
  }
  return {
    ...configuration,
    inclusionSelections,
    flooringSelections,
    ...(removed ? { reviewStatus: "draft" as const, lookBookPersonalization: null } : {}),
  };
}
