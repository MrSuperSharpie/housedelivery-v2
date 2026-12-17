import {
  getHomeConfiguratorJourneyCategories,
  isHomeInclusionLevel,
  type HomeConfiguration,
  type HomeConfiguratorDefinition,
} from "@/data/home-configurator";
import { getConfirmedHomeFinishLevels, getHomeTierDefinition } from "@/data/home-pricing";
import { getDuplexTierDefinition } from "@/data/duplex-home-pricing";
import type { StoredLookBookSelection } from "@/lib/lookbook/types";

export class LookBookValidationError extends Error {}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function resolveLookBookConfiguration(
  definition: HomeConfiguratorDefinition,
  value: unknown,
) {
  if (!isRecord(value)) {
    throw new LookBookValidationError("A completed configuration is required.");
  }

  if (
    value.homeId !== definition.homeId ||
    value.schemaVersion !== definition.configurationVersion ||
    !isRecord(value.inclusionSelections) ||
    !isRecord(value.flooringSelections)
  ) {
    throw new LookBookValidationError("The configuration is not valid for this home.");
  }

  const inclusionTier = isHomeInclusionLevel(value.inclusionTier) ? value.inclusionTier : undefined;
  const selectionDefinition = inclusionTier
    ? definition.homeId === "salt-spring"
      ? getDuplexTierDefinition(definition, { a: inclusionTier, b: inclusionTier }, inclusionTier)
      : getHomeTierDefinition(definition, inclusionTier)
    : definition;
  const inclusionSelections: HomeConfiguration["inclusionSelections"] = {};
  const flooringSelections: HomeConfiguration["flooringSelections"] = {};
  const selections: StoredLookBookSelection[] = [];

  for (const category of getHomeConfiguratorJourneyCategories(selectionDefinition)) {
    if (category.kind === "standard" || category.kind === "room-look") {
      const rawSelection = value.inclusionSelections[category.id];
      if (!isRecord(rawSelection) || rawSelection.status !== "confirmed") {
        throw new LookBookValidationError("Every design chapter must be complete.");
      }
      const option = category.options.find(
        (candidate) => candidate.id === rawSelection.optionId,
      );
      if (!option) {
        throw new LookBookValidationError("A selected design option is invalid.");
      }
      inclusionSelections[category.id] = {
        optionId: option.id,
        status: "confirmed",
      };
      selections.push({
        categoryId: category.id,
        categoryTitle: category.title,
        optionId: option.id,
        optionNumber: option.optionNumber,
        optionName: option.name,
        tier: option.shared ? "shared" : option.level,
      });
      continue;
    }

    for (const zone of category.zones) {
      const rawSelection = value.flooringSelections[zone.id];
      if (!isRecord(rawSelection) || rawSelection.status !== "confirmed") {
        throw new LookBookValidationError("Every flooring selection must be complete.");
      }
      const option = zone.options.find(
        (candidate) => candidate.id === rawSelection.optionId,
      );
      if (!option) {
        throw new LookBookValidationError("A selected flooring option is invalid.");
      }
      flooringSelections[zone.id] = {
        optionId: option.id,
        status: "confirmed",
      };
      selections.push({
        categoryId: category.id,
        categoryTitle: category.title,
        zoneId: zone.id,
        zoneTitle: zone.title,
        optionId: option.id,
        optionNumber: option.optionNumber,
        optionName: option.name,
        tier: option.level,
      });
    }
  }

  const configuration: HomeConfiguration = {
    schemaVersion: definition.configurationVersion,
    homeId: definition.homeId,
    inclusionSelections,
    flooringSelections,
    reviewStatus: "ready-for-review",
    lookBookPersonalization: null,
    ...(value.finishLevel === "premium" || value.finishLevel === "signature"
      ? { finishLevel: value.finishLevel }
      : {}),
    ...(inclusionTier ? { inclusionTier } : {}),
    ...(typeof value.culturalExteriorInterest === "boolean"
      ? { culturalExteriorInterest: value.culturalExteriorInterest }
      : {}),
  };

  if (value.finishLevel !== undefined && value.finishLevel !== "premium" && value.finishLevel !== "signature") {
    throw new LookBookValidationError("Select a valid finish collection.");
  }
  if (definition.homeId === "salt-spring") {
    for (const residence of ["a", "b"] as const) {
      const levels = new Set(
        definition.categories.flatMap((category) => {
          if (category.kind !== "room-look" || category.residence !== residence) return [];
          const selection = inclusionSelections[category.id];
          const option = category.options.find((item) => item.id === selection?.optionId);
          return option && !option.shared ? [option.level] : [];
        }),
      );
      if (levels.size > 1) {
        throw new LookBookValidationError(
          `Residence ${residence.toUpperCase()} must use one finish collection across its interior chapters.`,
        );
      }
    }
  } else {
    const confirmedLevels = getConfirmedHomeFinishLevels(definition, configuration);
    if (
      confirmedLevels.length > 1 ||
      (configuration.finishLevel && confirmedLevels[0] !== configuration.finishLevel)
    ) {
      throw new LookBookValidationError(
        "Premium and Signature finishes must be saved as separate home designs.",
      );
    }
  }

  return { configuration, selections };
}
