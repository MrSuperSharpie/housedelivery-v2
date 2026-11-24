import { randomUUID } from "node:crypto";

import {
  getHomeConfiguratorJourneyCategories,
  isHomeInclusionLevel,
  type HomeConfiguration,
  type HomeConfiguratorDefinition,
} from "@/data/home-configurator";
import { getConfirmedHomeFinishLevels } from "@/data/home-pricing";
import { getDuplexTierDefinition } from "@/data/duplex-home-pricing";
import { getHomeTierDefinition } from "@/data/home-pricing";
import { createLookBookReference } from "@/data/home-look-book";
import { getHomeConfiguratorRegistration } from "@/data/home-configurators";
import {
  projectTimings,
  projectTypes,
  propertyStatuses,
  type LookBookAttribution,
  type LookBookContact,
  type FollowUpSource,
  type LookBookLeadState,
  type PropertyFeasibility,
  type StoredLookBook,
  type StoredLookBookSelection,
} from "@/lib/lookbook/types";

import { parseConfigurationId } from "@/lib/lookbook/configuration-id";

export { parseConfigurationId };

export class LookBookValidationError extends Error {}

export function singleLine(value: unknown, maximumLength: number) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ").slice(0, maximumLength);
}

export function multiline(value: unknown, maximumLength: number) {
  if (typeof value !== "string") return "";
  return value
    .trim()
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .slice(0, maximumLength);
}

function optionalSingleLine(value: unknown, maximumLength: number) {
  return singleLine(value, maximumLength) || undefined;
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function createConfigurationId() {
  return randomUUID();
}

export function parseContact(value: unknown): LookBookContact {
  if (!isRecord(value)) {
    throw new LookBookValidationError("Contact details are required.");
  }

  const firstName = singleLine(value.firstName, 80);
  const email = singleLine(value.email, 254).toLowerCase();
  const phone = optionalSingleLine(value.phone, 50);

  if (!firstName || !isEmail(email)) {
    throw new LookBookValidationError(
      "First name and a valid email address are required.",
    );
  }

  return { firstName, email, ...(phone ? { phone } : {}) };
}

export function parseAttribution(value: unknown): LookBookAttribution {
  if (!isRecord(value)) {
    return { anonymousSessionId: randomUUID() };
  }

  const anonymousSessionId =
    parseConfigurationId(value.anonymousSessionId) ?? randomUUID();
  const initialReferrer = optionalSingleLine(value.initialReferrer, 1_000);
  const landingPath = optionalSingleLine(value.landingPath, 500);
  const utmSource = optionalSingleLine(value.utmSource, 200);
  const utmMedium = optionalSingleLine(value.utmMedium, 200);
  const utmCampaign = optionalSingleLine(value.utmCampaign, 300);
  const utmContent = optionalSingleLine(value.utmContent, 300);
  const utmTerm = optionalSingleLine(value.utmTerm, 300);
  const utmId = optionalSingleLine(value.utmId, 300);

  return {
    anonymousSessionId,
    ...(initialReferrer ? { initialReferrer } : {}),
    ...(landingPath ? { landingPath } : {}),
    ...(utmSource ? { utmSource } : {}),
    ...(utmMedium ? { utmMedium } : {}),
    ...(utmCampaign ? { utmCampaign } : {}),
    ...(utmContent ? { utmContent } : {}),
    ...(utmTerm ? { utmTerm } : {}),
    ...(utmId ? { utmId } : {}),
  };
}

function enumValue<T extends string>(
  value: unknown,
  allowed: readonly T[],
): T | undefined {
  const normalized = singleLine(value, 100);
  return allowed.find((candidate) => candidate === normalized);
}

export function parsePropertyFeasibility(
  value: unknown,
  submittedAt = new Date().toISOString(),
): PropertyFeasibility {
  if (!isRecord(value)) {
    throw new LookBookValidationError("Property details are required.");
  }

  const municipality = singleLine(value.municipality, 160);
  const province = singleLine(value.province, 80);
  const postalCode = singleLine(value.postalCode, 20).toUpperCase();
  const propertyStatus = enumValue(value.propertyStatus, propertyStatuses);
  const projectType = enumValue(value.projectType, projectTypes);
  const timing = enumValue(value.timing, projectTimings);
  const address = optionalSingleLine(value.address, 240);
  const unitCountRaw = Number(value.unitCount);
  const unitCount =
    Number.isInteger(unitCountRaw) && unitCountRaw > 0 && unitCountRaw <= 10_000
      ? unitCountRaw
      : undefined;
  const notes = multiline(value.notes, 2_000) || undefined;

  if (
    !municipality ||
    !province ||
    !postalCode ||
    !propertyStatus ||
    !projectType ||
    !timing
  ) {
    throw new LookBookValidationError(
      "Municipality, province, postal code, property status, project type, and timing are required.",
    );
  }

  return {
    municipality,
    province,
    postalCode,
    propertyStatus,
    projectType,
    timing,
    ...(address ? { address } : {}),
    ...(unitCount ? { unitCount } : {}),
    ...(notes ? { notes } : {}),
    submittedAt,
  };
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

export function parseCompletedLookBook(
  homeSlugValue: unknown,
  configurationValue: unknown,
) {
  const homeSlug = singleLine(homeSlugValue, 100);
  const registration = getHomeConfiguratorRegistration("custom-home", homeSlug);
  const definition = registration?.definition;

  if (!registration || registration.migrationStatus !== "canonical" || !definition) {
    throw new LookBookValidationError("This home does not have an active Look Book.");
  }

  const resolved = resolveLookBookConfiguration(definition, configurationValue);
  return { registration, definition, ...resolved };
}

export function personalizeStoredConfiguration(
  configuration: HomeConfiguration,
  definition: HomeConfiguratorDefinition,
  contact: LookBookContact,
  completedAt: string,
  existing?: HomeConfiguration["lookBookPersonalization"],
) {
  const preparedAt = existing?.preparedAt ?? completedAt;
  return {
    ...configuration,
    lookBookPersonalization: {
      customer: { firstName: contact.firstName },
      preparedAt,
      reference:
        existing?.reference ??
        createLookBookReference(definition.homeId, new Date(preparedAt)),
    },
  } satisfies HomeConfiguration;
}

export function classifyEmailLead(
  assistanceRequested: boolean,
  existing?: Pick<
    StoredLookBook,
    "leadState" | "followUpRequested" | "followUpRequestedAt" | "followUpSource"
  >,
  requestedAt = new Date().toISOString(),
): {
  leadState: LookBookLeadState;
  followUpRequested: boolean;
  followUpRequestedAt?: string;
  followUpSource?: FollowUpSource;
} {
  const followUpRequested =
    assistanceRequested || existing?.followUpRequested || false;
  if (!followUpRequested) {
    return { leadState: "known_engaged", followUpRequested: false };
  }
  return {
    leadState: existing?.leadState ?? "known_engaged",
    followUpRequested: true,
    followUpRequestedAt: existing?.followUpRequestedAt ?? requestedAt,
    followUpSource:
      existing?.followUpSource ?? "email_assistance_checkbox",
  };
}

export function attachPropertyFeasibility(
  existing: StoredLookBook,
  propertyFeasibility: PropertyFeasibility,
  requestedAt = new Date().toISOString(),
): StoredLookBook {
  return {
    ...existing,
    leadState: existing.leadState,
    followUpRequested: true,
    followUpRequestedAt: existing.followUpRequestedAt ?? requestedAt,
    followUpSource: existing.followUpSource ?? "property_check",
    propertyFeasibility,
    updatedAt: requestedAt,
  };
}
