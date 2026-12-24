import { Refrigerator, Thermometer, Wind } from "lucide-react";

import type { HomeConfiguratorDefinition, HomeCoordinatedCategory } from "@/data/home-configurator";
import { getEquipmentCategories, mechanicalSystems } from "@/data/home-equipment";

const fields = [
  ["description", "Description"],
  ["functionality", "Functionality"],
  ["performance", "Performance"],
  ["warranty", "Warranty"],
] as const;

export function EquipmentDetails({
  category,
  brands,
  studio = false,
}: {
  category: HomeCoordinatedCategory;
  brands: readonly string[];
  studio?: boolean;
}) {
  const appliances = category.id === "appliances";
  const accent = studio ? "text-[#d8c4a5]" : "text-[#725430]";
  return (
    <div data-equipment={category.id} className={studio ? "text-white" : "text-[#211e18]"}>
      <div className={`flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.17em] ${accent}`}>
        {appliances && <Refrigerator aria-hidden="true" className="size-5" strokeWidth={1.5} />}
        {category.number} / {category.coordinatedMessage}
      </div>
      <h3 className="mt-3 text-3xl font-medium leading-[1.08] tracking-[-0.04em] print:text-[26px]">
        {category.title}
      </h3>
      <p className="mt-3 max-w-4xl text-[15px] leading-6 opacity-85 print:text-[14px] print:leading-5">
        {category.description}
      </p>
      {appliances ? (
        <div className="mt-4 space-y-1 text-sm font-medium leading-5">
          {brands.map((line) => <p key={line}>{line}</p>)}
        </div>
      ) : (
        <>
          <div className={`mt-6 grid gap-7 print:grid-cols-2 ${studio ? "@2xl:grid-cols-2" : "md:grid-cols-2 lg:gap-14"}`}>
            {mechanicalSystems.map((system, index) => {
              const Icon = index === 0 ? Thermometer : Wind;
              return (
                <section key={system.name} data-mechanical-system={system.name} className="border-t border-current/25 pt-5">
                  <h4 className="flex items-center gap-3 text-xl font-medium leading-6 tracking-[-0.03em]">
                    <Icon className={`size-6 shrink-0 ${accent}`} strokeWidth={1.5} aria-hidden="true" />
                    {system.name}
                  </h4>
                  <dl className="mt-4 grid gap-4 text-sm leading-[1.5] print:gap-3 print:text-[13.5px]">
                    {fields.map(([key, label]) => (
                      <div key={key}>
                        <dt className={`text-[10px] font-semibold uppercase tracking-[0.14em] print:tracking-[0.08em] ${accent}`}>{label}</dt>
                        <dd className="mt-1 opacity-85">{system[key]}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              );
            })}
          </div>
          <p className="mt-7 border-t border-current/25 pt-4 text-sm font-medium leading-5">
            Before final pricing and design freeze, confirm who supplies each item, the laundry choice, performance ratings and warranty terms.
          </p>
        </>
      )}
    </div>
  );
}

export function HomeEquipmentPage({
  definition,
  brands,
}: {
  definition: HomeConfiguratorDefinition;
  brands: readonly string[];
}) {
  return (
    <section data-look-book-print-page data-look-book-layout="equipment" className="bg-[#f4f1e9] text-[#211e18]">
      <div className="look-book-page-inner flex flex-col gap-10 print:gap-7">
        <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-current pb-5">
          <h2 className="text-4xl font-medium tracking-[-0.055em] lg:text-5xl print:text-[43px]!">Home equipment</h2>
          <p className="text-[11px] font-medium uppercase tracking-[0.13em]">{definition.residenceLabel} / For review</p>
        </header>
        {getEquipmentCategories(definition).map((category) => (
          <div key={category.id} data-look-book-category={category.id} data-look-book-state="coordinated"
            className="last:border-t last:border-current/25 last:pt-8 print:last:pt-6">
            <EquipmentDetails category={category} brands={brands} />
          </div>
        ))}
      </div>
    </section>
  );
}
