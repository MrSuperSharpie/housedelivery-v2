import {
  getProjectCoordinatedCategories,
  getRequiredCategories,
  type HomeConfiguratorDefinition,
  type HomeCoordinatedCategory,
  type HomeInclusionLevel,
} from "@/data/home-configurator";
import type { DuplexTiers } from "@/data/duplex-home-pricing";

export const mechanicalSystems = [
  {
    name: "Heating and cooling",
    description: "A heating and cooling system with temperature controls. The design depends on the home and local climate.",
    functionality: "Set the temperature at the thermostat. The system adds or removes heat to maintain it.",
    performance: "To confirm for the site — heating and cooling capacity (kW) and efficiency at local design temperatures.",
    warranty: "To confirm for the selected equipment — years of parts and labour coverage, exclusions and service conditions.",
  },
  {
    name: "Fresh air ventilation",
    description: "A ventilation unit, air distribution and controls. Heat or energy recovery depends on the design.",
    functionality: "Brings in outdoor air and removes stale air and moisture. Airflow controls allow extra ventilation when needed.",
    performance: "To confirm — airflow (L/s) at design pressure, sound level (dBA) and, where applicable, recovery efficiency (%) at the rated outdoor temperature.",
    warranty: "To confirm for the unit and any recovery core — parts and labour periods, maintenance requirements and exclusions.",
  },
] as const;

export function isEquipment(id: string) {
  return id === "appliances" || id === "hvac";
}

// Present project decisions after the finish choices. They are never counted as
// confirmed finishes or saved as default selections in a customer's record.
export function getEquipmentCategories(definition: HomeConfiguratorDefinition): HomeCoordinatedCategory[] {
  const count = getRequiredCategories(definition).length;
  return [
    {
      kind: "coordinated",
      id: "appliances",
      number: String(count + 1).padStart(2, "0"),
      title: "Appliances",
      shortTitle: "Appliances",
      coordinatedMessage: "Optional",
      description: "Choose the kitchen suite below or supply your own appliances. The suite includes a refrigerator, range or cooktop and oven, hood and dishwasher. Choose a washer and dryer separately.",
    },
    {
      kind: "coordinated",
      id: "hvac",
      number: String(count + 2).padStart(2, "0"),
      title: "Heating, cooling and ventilation",
      shortTitle: "Heating, cooling and ventilation",
      coordinatedMessage: "Required",
      description: "A mechanical designer will confirm the equipment for your home and location. Equipment supply, local installation and commissioning are reviewed separately.",
    },
  ];
}

export function getStudioCoordinatedCategories(definition: HomeConfiguratorDefinition) {
  return [
    ...getProjectCoordinatedCategories(definition).filter(({ id }) => !isEquipment(id)),
    ...getEquipmentCategories(definition),
  ];
}

// Kitchen offers only. The finish catalogue controls which collections a home
// supports. An offer is never an order, a laundry selection or a supply decision.
export const kitchenSuiteBrands = {
  essential: "Whirlpool",
  premium: "KitchenAid",
  signature: "THOR Kitchen",
} as const satisfies Record<HomeInclusionLevel | "essential", string>;

type EquipmentLevel = keyof typeof kitchenSuiteBrands;

export function applianceBrandLines(
  definition: HomeConfiguratorDefinition,
  tier?: EquipmentLevel | DuplexTiers,
) {
  const describe = (level?: EquipmentLevel) => {
    if (!level) return "Choose a finish collection to see the optional kitchen suite.";
    const brands = level === "essential" ? undefined : definition.approvedApplianceBrands?.[level];
    const kitchen = brands?.kitchen?.trim() || kitchenSuiteBrands[level];
    const laundry = brands?.laundry?.trim();
    return `Kitchen brand · ${kitchen} / ${laundry ? "Laundry brand · " + laundry : "Laundry optional"}`;
  };
  if (typeof tier === "object") {
    return [`Residence A · ${describe(tier.a)}`, `Residence B · ${describe(tier.b)}`];
  }
  return [describe(tier)];
}
