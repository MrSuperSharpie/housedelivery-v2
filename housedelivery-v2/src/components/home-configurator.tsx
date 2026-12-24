"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";

import {
  DesignStudioImageNote,
  designStudioProjectConditions,
} from "@/components/design-studio-image-note";
import { HomeConfigurationProgress } from "@/components/home-configuration-progress";
import { HomeConfigurationSummary } from "@/components/home-configuration-summary";
import { HomeCoordinatedCategory } from "@/components/home-coordinated-category";
import { HomeConfiguratorJourney } from "@/components/home-configurator-journey";
import { HomeFlooringCategory } from "@/components/home-flooring-category";
import { HomeImagePreview } from "@/components/home-image-preview";
import { HomeInclusionCategory } from "@/components/home-inclusion-category";
import { HomeLookBook } from "@/components/home-look-book";
import { PersonalizedLookBookActions } from "@/components/personalized-lookbook-actions";
import { SavedLookBook } from "@/components/saved-lookbook";
import { getInclusionPackage } from "@/data/inclusions";
import { applyInteriorCollection, getInteriorCollection, representativeFinishCaption, type PersonalizedLookBookOffer } from "@/data/personalized-lookbook";
import { applianceBrandLines, getStudioCoordinatedCategories } from "@/data/home-equipment";
import {
  createDefaultHomeConfiguration,
  getDisplayedFlooringOption,
  getDisplayedInclusionOption,
  hasDesignBoardImages,
  getHomeConfiguratorJourneyCategories,
  isCategoryComplete,
  isHomeInclusionLevel,
  type HomeConfiguration,
  type HomeConfiguratorDefinition,
  type HomeFlooringCategory as HomeFlooringCategoryData,
  type HomeInclusionCategory as HomeInclusionCategoryData,
  type HomeSelectableInclusionCategory,
  type HomeInclusionLevel,
} from "@/data/home-configurator";
import {
  getCulturalDesignImage,
  indigenousArtworkCostNotice,
  indigenousIllustrativeNotice,
} from "@/data/first-nations-cultural-design";
import {
  applyHomeTier,
  getConfirmedHomeFinishLevels,
  getHomeConfigurationFinishLevel,
  getHomeTierDefinition,
  homePricing,
} from "@/data/home-pricing";
import { getDuplexTierDefinition, getSavedDuplexTiers, type DuplexTiers } from "@/data/duplex-home-pricing";
import {
  createLookBookReference,
  type LookBookCustomer,
} from "@/data/home-look-book";
import {
  attributionEventProperties,
  trackLookBookEvent,
} from "@/lib/lookbook/analytics";
import { captureFirstTouchAttribution } from "@/lib/lookbook/attribution";
import {
  buildPlannerDesignHref,
  getLegacyPlannerConfigurationKey,
  getLocalPlannerDesign,
  getPlannerConfigurationKey,
  getPlannerReturnKey,
  plannerInclusionTierLabels,
  plannerInclusionTierNote,
  readPlannerDesignSession,
  readPlannerHomeViewContext,
  rememberPlannerInclusionTier,
  type PlannerDesignReturn,
  type PlannerDesignSession,
} from "@/lib/planner-design-session";
import { usesPlannerInclusionTier } from "@/lib/project-planner";

type HomeConfiguratorProps = {
  definition: HomeConfiguratorDefinition;
  directSourceImages?: boolean;
  inclusionTier?: HomeInclusionLevel;
  plannerTier?: HomeInclusionLevel;
  residenceBTier?: HomeInclusionLevel;
  personalizedOffer?: PersonalizedLookBookOffer;
};

type HomeImagePreviewTarget = {
  categoryId: string;
  optionId: string;
  zoneId?: string;
  returnFocusId: string;
};

type FinishLevelDrafts = Partial<Record<HomeInclusionLevel, HomeConfiguration>>;

function standaloneConfigurationKey(homeId: string) {
  return `house-delivery:design-studio:v1:${homeId}`;
}

function isSavedConfiguration(
  value: unknown,
  definition: HomeConfiguratorDefinition,
): value is HomeConfiguration {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const candidate = value as Partial<HomeConfiguration>;
  return candidate.homeId === definition.homeId &&
    candidate.schemaVersion === definition.configurationVersion &&
    Boolean(candidate.inclusionSelections) &&
    typeof candidate.inclusionSelections === "object" &&
    Boolean(candidate.flooringSelections) &&
    typeof candidate.flooringSelections === "object";
}

function readFinishLevelDrafts(
  value: string | null,
  definition: HomeConfiguratorDefinition,
): FinishLevelDrafts {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const record = parsed as Record<string, unknown>;
    return Object.fromEntries(
      (["premium", "signature"] as const).flatMap((tier) =>
        isSavedConfiguration(record[tier], definition)
          ? [[tier, record[tier]] as const]
          : [],
      ),
    );
  } catch {
    return {};
  }
}

function getCategoryImagePreviewTarget(
  category: HomeInclusionCategoryData,
  configuration: HomeConfiguration,
): HomeImagePreviewTarget | undefined {
  if (category.kind === "coordinated") return undefined;

  if (category.kind === "standard" || category.kind === "room-look") {
    const option = getDisplayedInclusionOption(category, configuration);
    if (!option) return undefined;

    return {
      categoryId: category.id,
      optionId: option.id,
      returnFocusId: `home-option-preview-trigger-${option.id}`,
    };
  }

  const zone =
    category.zones.find(
      (candidate) =>
        configuration.flooringSelections[candidate.id]?.status !== "confirmed",
    ) ?? category.zones[0];
  const option = zone
    ? getDisplayedFlooringOption(zone, configuration)
    : undefined;
  if (!zone || !option) return undefined;

  return {
    categoryId: category.id,
    zoneId: zone.id,
    optionId: option.id,
    returnFocusId: `home-option-preview-trigger-${option.id}`,
  };
}

const configurationOrientation = [
  {
    label: "Choose",
    detail: () => "Key room looks and finishes",
  },
  {
    label: "Build",
    detail: (homeName: string) => `Your personalized ${homeName}`,
  },
  {
    label: "Review",
    detail: () => "Your complete Look Book",
  },
] as const;

const plannerConfigurationOrientation = [
  {
    label: "Choose",
    detail: () => "Key room looks and finishes",
  },
  {
    label: "Design",
    detail: (homeName: string) => `Your personalized ${homeName}`,
  },
  {
    label: "Review",
    detail: () => "Your complete My Look Book",
  },
] as const;

function getNextIncompleteCategory(
  definition: HomeConfiguratorDefinition,
  configuration: HomeConfiguration,
  currentCategoryId: string,
) {
  const requiredCategories = getHomeConfiguratorJourneyCategories(definition);
  const currentIndex = requiredCategories.findIndex(
    (category) => category.id === currentCategoryId,
  );
  const searchOrder = [
    ...requiredCategories.slice(currentIndex + 1),
    ...requiredCategories.slice(0, currentIndex),
  ];

  return searchOrder.find(
    (category) => !isCategoryComplete(category, configuration),
  );
}

function focusConfigurationTarget(targetId: string) {
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      const target = document.getElementById(targetId);
      if (!target) return;

      const top = target.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      target?.focus({ preventScroll: true });
    });
  });
}

function PlannerDesignContext({
  session,
}: {
  session: PlannerDesignSession;
}) {
  const culturalImage = session.culturalExteriorInterest
    ? getCulturalDesignImage(session.modelId.replace(/^custom:/, ""))
    : undefined;

  return (
    <aside
      data-planner-design-context
      className="mb-8 border border-white/18 bg-white/[0.035] p-5 text-white sm:p-6"
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/48">
            Project Design Center
          </p>
          <p className="mt-3 text-sm text-white/62">
            Project: {session.projectName}
            {session.projectId ? ` · ${session.projectId}` : ""}
          </p>
          <h2 className="mt-2 text-2xl font-medium tracking-[-0.04em] text-white/92 sm:text-3xl">
            {session.homeName} — {session.designLabel}
          </h2>
        </div>
        <dl className="grid gap-4 text-xs sm:grid-cols-2 lg:min-w-[28rem]">
          <div className="border-t border-white/14 pt-3">
            <dt className="text-[8px] font-semibold uppercase tracking-[0.16em] text-white/42">
              Assigned quantity
            </dt>
            <dd className="mt-2 text-white/72">
              {session.assignedQuantity}{" "}
              {session.assignedQuantity === 1 ? "home" : "homes"}
            </dd>
          </div>
          <div className="border-t border-white/14 pt-3">
            <dt className="text-[8px] font-semibold uppercase tracking-[0.16em] text-white/42">
              Delivery group
            </dt>
            <dd className="mt-2 text-white/72">{session.deliveryGroup}</dd>
          </div>
        </dl>
      </div>

      {culturalImage ? (
        <section
          data-planner-exterior-direction="indigenous-inspiration"
          className="mt-6 grid overflow-hidden border border-white/16 bg-black/20 lg:grid-cols-[0.72fr_1.28fr]"
        >
          <div className="relative min-h-52 bg-white/5 lg:min-h-60">
            <Image
              src={culturalImage.src}
              alt={culturalImage.alt}
              fill
              unoptimized
              sizes="(min-width: 1024px) 38vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-white/44">
              Exterior Direction / Carried Through This Design
            </p>
            <h3 className="mt-3 text-2xl font-medium tracking-[-0.04em] text-white/92">
              Indigenous Inspiration
            </h3>
            <p className="mt-3 max-w-2xl text-xs leading-6 text-white/58">
              This selected exterior direction remains attached to this Design
              Group while the interior finishes, fixtures and materials are
              configured below. It will also carry into the project Look Book
              and Opportunity Report.
            </p>
            <div className="mt-5 border-t border-white/14 pt-4">
              <p className="text-[8px] font-semibold uppercase tracking-[0.16em] text-white/52">
                Artwork &amp; Cultural Elements / Additional Cost
              </p>
              <p className="mt-2 max-w-3xl text-[11px] leading-5 text-white/52">
                {indigenousArtworkCostNotice}
              </p>
              <p className="mt-2 max-w-3xl text-[10px] leading-5 text-white/38">
                {indigenousIllustrativeNotice}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      <a
        href={session.returnHref}
        className="mt-5 inline-flex min-h-10 items-center border-b border-white/28 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/62 transition-colors hover:border-white hover:text-white"
      >
        ← Return to My Project
      </a>
    </aside>
  );
}

function PlannerSavedDesign({
  definition,
  session,
}: {
  definition: HomeConfiguratorDefinition;
  session: PlannerDesignSession;
}) {
  const [configuration, setConfiguration] = useState<HomeConfiguration | null>();
  useEffect(() => {
    let active = true;
    window.queueMicrotask(() => {
      if (!active) return;
      try {
        const variation = getLocalPlannerDesign(session)?.variation;
        const legacy = window.localStorage.getItem(getLegacyPlannerConfigurationKey(session));
        const saved = variation?.configuration ?? (legacy ? JSON.parse(legacy) as HomeConfiguration : null);
        setConfiguration(
          saved?.homeId === definition.homeId &&
          saved.schemaVersion === definition.configurationVersion &&
          saved.lookBookPersonalization
            ? saved
            : null,
        );
      } catch {
        setConfiguration(null);
      }
    });
    return () => { active = false; };
  }, [definition.homeId, definition.configurationVersion, session]);

  return (
    <>
      <div id={configuration ? undefined : "home-look-book"} className="look-book-screen-control mx-auto max-w-[1504px] scroll-mt-24 px-5 py-8 text-white sm:px-8 lg:px-12">
        <a href={session.returnHref} className="text-sm underline underline-offset-4">← Return to My Project</a>
        {configuration === null ? <p className="mt-4">This Look Book is not available on this device.</p> : null}
      </div>
      {configuration ? (
        <SavedLookBook
          definition={definition}
          configuration={configuration}
          localPlannerView
          firstNationsReturnHref={session.audience === "first-nations" ? session.returnHref : undefined}
        />
      ) : null}
    </>
  );
}

export function TieredHomeConfigurator(props: Omit<HomeConfiguratorProps, "inclusionTier" | "plannerTier">) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const session = useMemo(() => readPlannerDesignSession(search), [search]);
  const homeContext = readPlannerHomeViewContext(search);
  const context = session ?? homeContext;
  const isTieredPlanner = Boolean(
    context &&
    context.modelId === `custom:${props.definition.homeId}` &&
    usesPlannerInclusionTier(context.audience),
  );
  const value = searchParams.get("inclusionTier") ??
    (props.definition.homeId === "solace" ? searchParams.get("solaceTier") : null);
  const tier = isTieredPlanner
    ? session?.inclusionTier
    : isHomeInclusionLevel(value) ? value : undefined;
  const residenceBTier = searchParams.get("residenceBTier") === "signature" ? "signature" : "premium";
  const personalizedOffer = !isTieredPlanner && searchParams.get("lookbook") === "personalized"
    ? props.personalizedOffer
    : undefined;

  if (isTieredPlanner && session && searchParams.get("plannerView") === "look-book") {
    return <PlannerSavedDesign definition={props.definition} session={session} />;
  }

  if (isTieredPlanner && !tier && context) {
    const linkStyle = "inline-flex min-h-11 items-center border border-white/35 px-5 text-xs font-semibold uppercase tracking-widest hover:bg-white hover:text-black";
    return (
      <section id="home-inclusions" className="scroll-mt-24 bg-[#0b0c10] px-5 py-24 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1504px]">
          <h2 className="text-3xl font-medium tracking-tight">Choose an inclusion tier</h2>
          <p className="mt-4 text-sm text-white/65">
            {session ? "Choose Premium or Signature for this Design Group." : "Choose Premium or Signature in the home’s inclusion packages to start your design."}
          </p>
          {session ? (
            <>
              <p className="mt-2 text-sm text-white/65">{plannerInclusionTierNote}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a className={linkStyle} href={buildPlannerDesignHref(`${pathname}?inclusionTier=premium`, session)}>{plannerInclusionTierLabels.premium}</a>
                <a className={linkStyle} href={buildPlannerDesignHref(`${pathname}?inclusionTier=signature`, session)}>{plannerInclusionTierLabels.signature}</a>
              </div>
            </>
          ) : null}
          <a className="mt-6 inline-block text-sm underline underline-offset-4" href={context.returnHref}>← Return to My Project</a>
        </div>
      </section>
    );
  }

  return <HomeConfigurator key={personalizedOffer ? "personalized" : tier ?? "default"} {...props} personalizedOffer={personalizedOffer} inclusionTier={tier} plannerTier={isTieredPlanner ? tier : undefined} residenceBTier={isTieredPlanner && tier ? tier : residenceBTier} />;
}

export function HomeConfigurator({
  definition: originalDefinition,
  directSourceImages = false,
  inclusionTier,
  plannerTier,
  residenceBTier = "premium",
  personalizedOffer,
}: HomeConfiguratorProps) {
  const [personalizedPreset, setPersonalizedPreset] = useState(personalizedOffer?.presets[0]);
  const [selectedTier, setSelectedTier] = useState<HomeInclusionLevel | undefined>(personalizedOffer?.presets[0]?.tier ?? inclusionTier);
  const [finishLevelDrafts, setFinishLevelDrafts] = useState<FinishLevelDrafts>({});
  const [mixedSavedDesign, setMixedSavedDesign] = useState(false);
  const availableTiers = [...new Set(personalizedOffer?.presets.map((preset) => preset.tier))];
  const isDuplex = originalDefinition.homeId === "salt-spring";
  const [duplexTiers, setDuplexTiers] = useState<DuplexTiers>({ a: inclusionTier ?? "premium", b: residenceBTier });
  const applianceOffers = applianceBrandLines(originalDefinition, isDuplex ? duplexTiers : selectedTier);
  const definition = useMemo(
    () => isDuplex ? getDuplexTierDefinition(originalDefinition, duplexTiers, plannerTier) : selectedTier ? getHomeTierDefinition(originalDefinition, selectedTier) : originalDefinition,
    [originalDefinition, selectedTier, isDuplex, duplexTiers, plannerTier],
  );
  const useDirectSourceImages =
    directSourceImages || hasDesignBoardImages(definition);
  const [configuration, setConfiguration] = useState<HomeConfiguration>(() => {
    const initial = createDefaultHomeConfiguration(originalDefinition);
    const tierConfiguration = selectedTier || isDuplex ? applyHomeTier(definition, initial) : initial;
    const configured = personalizedOffer && personalizedPreset
      ? applyInteriorCollection(definition, tierConfiguration, personalizedOffer, personalizedPreset)
      : tierConfiguration;
    return {
      ...configured,
      ...(selectedTier && !isDuplex ? { finishLevel: selectedTier } : {}),
      ...(plannerTier ? { inclusionTier: plannerTier } : {}),
    };
  });
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(
    () => getHomeConfiguratorJourneyCategories(definition)[0]?.id ?? null,
  );
  const [activeFlooringZoneId, setActiveFlooringZoneId] = useState<
    string | null
  >(() => {
    const firstCategory = getHomeConfiguratorJourneyCategories(definition)[0];
    return firstCategory?.kind === "flooring"
      ? firstCategory.zones[0]?.id ?? null
      : null;
  });
  const [imagePreviewTarget, setImagePreviewTarget] =
    useState<HomeImagePreviewTarget | null>(null);
  const [plannerSession, setPlannerSession] =
    useState<PlannerDesignSession>();
  const [plannerConfigurationHydrated, setPlannerConfigurationHydrated] =
    useState(false);
  const configuratorStarted = useRef(false);
  const configuratorCompleted = useRef(false);
  const [analyticsAttribution] = useState(() =>
    captureFirstTouchAttribution(),
  );
  const analyticsBase = useMemo(
    () => ({
      home_slug: definition.homeId,
      home_name: definition.homeName,
      home_family: "custom-home",
      ...attributionEventProperties(analyticsAttribution),
    }),
    [analyticsAttribution, definition.homeId, definition.homeName],
  );
  const closeImagePreview = useCallback(() => {
    setImagePreviewTarget(null);
  }, [setImagePreviewTarget]);

  function chooseCollection(preset: NonNullable<typeof personalizedPreset>) {
    if (!personalizedOffer || (preset.id === personalizedPreset?.id && preset.tier === selectedTier)) return;
    const drafts = { ...finishLevelDrafts };
    if (selectedTier) drafts[selectedTier] = configuration;
    const nextDefinition = getHomeTierDefinition(originalDefinition, preset.tier);
    const compatibleConfiguration = applyHomeTier(nextDefinition, drafts[preset.tier] ?? configuration);
    const next = preset.tier !== selectedTier && drafts[preset.tier]
      ? { ...compatibleConfiguration, finishLevel: preset.tier }
      : { ...applyInteriorCollection(nextDefinition, compatibleConfiguration, personalizedOffer, preset), finishLevel: preset.tier };
    drafts[preset.tier] = next;
    setFinishLevelDrafts(drafts);
    setSelectedTier(preset.tier);
    setPersonalizedPreset(preset);
    setConfiguration(next);
    setActiveCategoryId(getHomeConfiguratorJourneyCategories(nextDefinition).find((category) => !isCategoryComplete(category, next))?.id ?? null);
    setActiveFlooringZoneId(null);
    closeImagePreview();
  }

  function changeResidenceTier(residence: "a" | "b", tier: HomeInclusionLevel) {
    const nextTiers = { ...duplexTiers, [residence]: tier };
    const nextDefinition = getDuplexTierDefinition(originalDefinition, nextTiers);
    const next = applyHomeTier(nextDefinition, configuration);
    setDuplexTiers(nextTiers);
    setConfiguration(next);
    setActiveCategoryId(getHomeConfiguratorJourneyCategories(nextDefinition).find((category) => !isCategoryComplete(category, next))?.id ?? null);
    closeImagePreview();
  }

  function changeFinishLevel(tier: HomeInclusionLevel) {
    if (isDuplex || tier === selectedTier) return;
    if (personalizedOffer) {
      const preset = personalizedOffer.presets.find((candidate) => candidate.tier === tier);
      if (preset) chooseCollection(preset);
      return;
    }
    const drafts: FinishLevelDrafts = { ...finishLevelDrafts };
    if (selectedTier) {
      drafts[selectedTier] = configuration;
    } else {
      drafts.premium = drafts.premium ?? applyHomeTier(getHomeTierDefinition(originalDefinition, "premium"), configuration);
      drafts.signature = drafts.signature ?? applyHomeTier(getHomeTierDefinition(originalDefinition, "signature"), configuration);
    }
    const nextDefinition = getHomeTierDefinition(originalDefinition, tier);
    const next = {
      ...applyHomeTier(nextDefinition, drafts[tier] ?? configuration),
      finishLevel: tier,
    };
    drafts[tier] = next;
    setFinishLevelDrafts(drafts);
    setSelectedTier(tier);
    setConfiguration(next);
    setActiveCategoryId(getHomeConfiguratorJourneyCategories(nextDefinition).find((category) => !isCategoryComplete(category, next))?.id ?? null);
    setActiveFlooringZoneId(null);
    closeImagePreview();

    const storageKey = plannerSession
      ? getPlannerConfigurationKey(plannerSession)
      : standaloneConfigurationKey(originalDefinition.homeId);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      window.localStorage.setItem(`${storageKey}:finish-drafts`, JSON.stringify(drafts));
    } catch {
      // The current design still works when browser storage is unavailable.
    }
    const url = new URL(window.location.href);
    url.searchParams.set("inclusionTier", tier);
    url.searchParams.delete("solaceTier");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }

  useEffect(() => {
    if (personalizedOffer) return;
    let active = true;
    window.queueMicrotask(() => {
      if (!active) return;
      try {
        const candidate = readPlannerDesignSession(window.location.search);
        const session = candidate?.modelId === `custom:${originalDefinition.homeId}` ? candidate : undefined;
        if (session) setPlannerSession(session);
        const storageKey = session
          ? getPlannerConfigurationKey(session)
          : standaloneConfigurationKey(originalDefinition.homeId);
        const saved = window.localStorage.getItem(storageKey);
        const previous = session && !saved
          ? getLocalPlannerDesign(session)?.variation.configuration
          : undefined;
        const legacy = session && plannerTier && !saved && !previous
          ? window.localStorage.getItem(getLegacyPlannerConfigurationKey(session))
          : null;
        const serialized = saved ?? legacy;
        const restored: unknown = serialized ? JSON.parse(serialized) : previous;
        const drafts = readFinishLevelDrafts(
          window.localStorage.getItem(`${storageKey}:finish-drafts`),
          originalDefinition,
        );
        if (session && plannerTier) rememberPlannerInclusionTier(session);
        if (isSavedConfiguration(restored, originalDefinition)) {
          const savedConfiguration = restored as HomeConfiguration & {
            culturalDesignDirection?: { choice?: string };
          };
          const { culturalDesignDirection, ...currentConfiguration } = savedConfiguration;
            const culturalExteriorInterest =
              session?.culturalExteriorInterest ??
              savedConfiguration.culturalExteriorInterest ??
              (culturalDesignDirection
                ? culturalDesignDirection.choice === "explore"
                : undefined);
            const restoredConfiguration = {
              ...currentConfiguration,
              ...(plannerTier ? { inclusionTier: plannerTier } : {}),
              ...(culturalExteriorInterest !== undefined
                ? { culturalExteriorInterest }
                : {}),
            };
            if (isDuplex) {
              const restoredTiers = plannerTier
                ? { a: plannerTier, b: plannerTier }
                : getSavedDuplexTiers(originalDefinition, restoredConfiguration, { a: selectedTier ?? "premium", b: residenceBTier });
              setDuplexTiers(restoredTiers);
              setConfiguration(applyHomeTier(getDuplexTierDefinition(originalDefinition, restoredTiers, plannerTier), restoredConfiguration));
            } else {
              const savedTier = getHomeConfigurationFinishLevel(originalDefinition, restoredConfiguration);
              const mixed = getConfirmedHomeFinishLevels(originalDefinition, restoredConfiguration).length > 1;
              setMixedSavedDesign(mixed);
              if (savedTier) drafts[savedTier] = restoredConfiguration;
              if (mixed) {
                drafts.premium = drafts.premium ?? applyHomeTier(getHomeTierDefinition(originalDefinition, "premium"), restoredConfiguration);
                drafts.signature = drafts.signature ?? applyHomeTier(getHomeTierDefinition(originalDefinition, "signature"), restoredConfiguration);
              }
              const tier = inclusionTier ?? savedTier;
              setFinishLevelDrafts(drafts);
              setSelectedTier(tier);
              setConfiguration(tier
                ? {
                    ...applyHomeTier(getHomeTierDefinition(originalDefinition, tier), drafts[tier] ?? restoredConfiguration),
                    finishLevel: tier,
                    ...(culturalExteriorInterest !== undefined ? { culturalExteriorInterest } : {}),
                  }
                : restoredConfiguration);
            }
        } else if (session?.culturalExteriorInterest !== undefined) {
          setFinishLevelDrafts(drafts);
          setConfiguration((current) => ({
            ...(inclusionTier && drafts[inclusionTier]
              ? applyHomeTier(getHomeTierDefinition(originalDefinition, inclusionTier), drafts[inclusionTier])
              : current),
            ...(inclusionTier ? { finishLevel: inclusionTier } : {}),
            culturalExteriorInterest: session.culturalExteriorInterest,
          }));
        } else {
          setFinishLevelDrafts(drafts);
          if (inclusionTier && drafts[inclusionTier]) {
            setConfiguration({ ...applyHomeTier(getHomeTierDefinition(originalDefinition, inclusionTier), drafts[inclusionTier]), finishLevel: inclusionTier });
          }
        }
      } catch {
        // A malformed or unavailable local design should not block Design My Home.
      } finally {
        setPlannerConfigurationHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, [originalDefinition, isDuplex, inclusionTier, selectedTier, residenceBTier, personalizedOffer, plannerTier]);

  useEffect(() => {
    const captured = captureFirstTouchAttribution();
    trackLookBookEvent("configurator_viewed", {
      home_slug: definition.homeId,
      home_name: definition.homeName,
      home_family: "custom-home",
      ...attributionEventProperties(captured),
    });
    // First-touch attribution and the viewed event are scoped to this mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!plannerConfigurationHydrated) return;
    try {
      const storageKey = plannerSession
        ? getPlannerConfigurationKey(plannerSession)
        : standaloneConfigurationKey(originalDefinition.homeId);
      window.localStorage.setItem(
        storageKey,
        JSON.stringify(configuration),
      );
      window.localStorage.setItem(
        `${storageKey}:finish-drafts`,
        JSON.stringify(selectedTier ? { ...finishLevelDrafts, [selectedTier]: configuration } : finishLevelDrafts),
      );
    } catch {
      // Design My Home remains usable when local storage is unavailable.
    }
  }, [configuration, finishLevelDrafts, originalDefinition.homeId, plannerConfigurationHydrated, plannerSession, selectedTier]);
  const requiredCategories = getHomeConfiguratorJourneyCategories(definition);
  const displayedCategories = [
    ...requiredCategories,
    ...getStudioCoordinatedCategories(definition),
  ];
  const completedCount = requiredCategories.filter((category) =>
    isCategoryComplete(category, configuration),
  ).length;

  useEffect(() => {
    if (completedCount !== requiredCategories.length) return;

    if (!configuratorCompleted.current) {
      configuratorCompleted.current = true;
      trackLookBookEvent("configurator_completed", {
        ...analyticsBase,
        completion_percentage: 100,
      });
    }
  }, [analyticsBase, completedCount, requiredCategories.length]);

  function completeStandaloneLookBook(
    nextConfiguration: HomeConfiguration,
  ): HomeConfiguration {
    if (personalizedOffer || plannerSession || nextConfiguration.lookBookPersonalization) {
      return nextConfiguration;
    }
    const preparedAt = new Date();
    return {
      ...nextConfiguration,
      reviewStatus: "ready-for-review",
      lookBookPersonalization: {
        preparedAt: preparedAt.toISOString(),
        reference: createLookBookReference(definition.homeId, preparedAt),
      },
    };
  }

  function trackStarted() {
    if (configuratorStarted.current) return;
    configuratorStarted.current = true;
    trackLookBookEvent("configurator_started", analyticsBase);
  }

  function trackCategoryCompleted(
    category: HomeInclusionCategoryData,
    selectedTier?: string,
  ) {
    trackLookBookEvent("configurator_category_completed", {
      ...analyticsBase,
      category: category.id,
      completion_percentage: Math.round(
        ((completedCount + 1) / requiredCategories.length) * 100,
      ),
      ...(selectedTier ? { selected_tier: selectedTier } : {}),
    });
  }
  const imagePreview = (() => {
    if (!imagePreviewTarget) return undefined;

    const category = definition.categories.find(
      (candidate) => candidate.id === imagePreviewTarget.categoryId,
    );
    if (!category || category.kind === "coordinated") return undefined;

    if (category.kind === "standard" || category.kind === "room-look") {
      const option = category.options.find(
        (candidate) => candidate.id === imagePreviewTarget.optionId,
      );
      if (!option) return undefined;

      return {
        category,
        option,
        isSelected:
          getDisplayedInclusionOption(category, configuration)?.id ===
          option.id,
      };
    }

    const zone = category.zones.find(
      (candidate) => candidate.id === imagePreviewTarget.zoneId,
    );
    const option = zone?.options.find(
      (candidate) => candidate.id === imagePreviewTarget.optionId,
    );
    if (!zone || !option) return undefined;

    return {
      category,
      zone,
      option,
      isSelected:
        getDisplayedFlooringOption(zone, configuration)?.id === option.id,
    };
  })();
  const imagePreviewOptions = imagePreview
    ? imagePreview.category.kind === "flooring"
      ? (imagePreview.zone?.options ?? [])
      : imagePreview.category.options
    : [];
  const imagePreviewOptionIndex = imagePreview
    ? imagePreviewOptions.findIndex(
        (option) => option.id === imagePreview.option.id,
      )
    : -1;

  function selectInclusionOption(
    category: HomeSelectableInclusionCategory,
    optionId: string,
  ) {
    if (!category.options.some((option) => option.id === optionId)) return;
    trackStarted();

    setConfiguration((current) => {
      const currentStatus = current.inclusionSelections[category.id]?.status;
      return {
        ...current,
        inclusionSelections: {
          ...current.inclusionSelections,
          [category.id]: {
            optionId,
            status: currentStatus === "confirmed" ? "confirmed" : "draft",
          },
        },
        reviewStatus: "draft",
      };
    });
  }

  function selectFlooringOption(
    category: HomeFlooringCategoryData,
    zoneId: string,
    optionId: string,
  ) {
    const zone = category.zones.find((candidate) => candidate.id === zoneId);
    if (!zone?.options.some((option) => option.id === optionId)) return;
    trackStarted();

    setConfiguration((current) => {
      const currentStatus = current.flooringSelections[zoneId]?.status;
      return {
        ...current,
        flooringSelections: {
          ...current.flooringSelections,
          [zoneId]: {
            optionId,
            status: currentStatus === "confirmed" ? "confirmed" : "draft",
          },
        },
        reviewStatus: "draft",
      };
    });
  }

  function selectImagePreviewOption() {
    if (!imagePreview || !imagePreviewTarget) return;
    trackStarted();

    let nextConfiguration: HomeConfiguration;

    if (
      imagePreview.category.kind === "standard" ||
      imagePreview.category.kind === "room-look"
    ) {
      nextConfiguration = {
        ...configuration,
        inclusionSelections: {
          ...configuration.inclusionSelections,
          [imagePreview.category.id]: {
            optionId: imagePreview.option.id,
            status: "confirmed",
          },
        },
        reviewStatus: "draft",
      };
    } else {
      if (!imagePreview.zone) return;

      nextConfiguration = {
        ...configuration,
        flooringSelections: {
          ...configuration.flooringSelections,
          [imagePreview.zone.id]: {
            optionId: imagePreview.option.id,
            status: "confirmed",
          },
        },
        reviewStatus: "draft",
      };
    }

    if (
      imagePreview.category.kind === "flooring" &&
      imagePreview.zone
    ) {
      const currentZoneIndex = imagePreview.category.zones.findIndex(
        (zone) => zone.id === imagePreview.zone?.id,
      );
      const nextZone = [
        ...imagePreview.category.zones.slice(currentZoneIndex + 1),
        ...imagePreview.category.zones.slice(0, currentZoneIndex),
      ].find(
        (zone) =>
          nextConfiguration.flooringSelections[zone.id]?.status !==
          "confirmed",
      );
      const nextOption = nextZone
        ? getDisplayedFlooringOption(nextZone, nextConfiguration)
        : undefined;

      if (nextZone && nextOption) {
        setConfiguration(nextConfiguration);
        setActiveCategoryId(imagePreview.category.id);
        setActiveFlooringZoneId(nextZone.id);
        setImagePreviewTarget({
          categoryId: imagePreview.category.id,
          zoneId: nextZone.id,
          optionId: nextOption.id,
          returnFocusId: `home-option-preview-trigger-${nextOption.id}`,
        });
        return;
      }
    }

    const nextCategory = getNextIncompleteCategory(
      definition,
      nextConfiguration,
      imagePreview.category.id,
    );
    const nextPreviewTarget = nextCategory
      ? getCategoryImagePreviewTarget(nextCategory, nextConfiguration)
      : undefined;

    if (nextCategory && nextPreviewTarget) {
      setConfiguration(nextConfiguration);
      setActiveCategoryId(nextCategory.id);
      setActiveFlooringZoneId(nextPreviewTarget.zoneId ?? null);
      setImagePreviewTarget(nextPreviewTarget);
      return;
    }

    trackCategoryCompleted(imagePreview.category, imagePreview.option.level);

    setConfiguration(completeStandaloneLookBook(nextConfiguration));
    setActiveCategoryId(null);
    setActiveFlooringZoneId(null);
    setImagePreviewTarget(null);
    focusConfigurationTarget("home-look-book");
  }

  function showAdjacentImagePreviewOption(offset: -1 | 1) {
    if (!imagePreviewTarget || imagePreviewOptionIndex < 0) return;

    const option = imagePreviewOptions[imagePreviewOptionIndex + offset];
    if (!option) return;

    setImagePreviewTarget({
      ...imagePreviewTarget,
      optionId: option.id,
    });
  }

  function confirmInclusionCategory(
    category: HomeSelectableInclusionCategory,
  ) {
    const option = getDisplayedInclusionOption(category, configuration);
    if (!option) return;
    trackStarted();

    const nextConfiguration: HomeConfiguration = {
      ...configuration,
      inclusionSelections: {
        ...configuration.inclusionSelections,
        [category.id]: { optionId: option.id, status: "confirmed" },
      },
      reviewStatus: "draft",
    };
    const nextCategory = getNextIncompleteCategory(
      definition,
      nextConfiguration,
      category.id,
    );

    setConfiguration(
      nextCategory
        ? nextConfiguration
        : completeStandaloneLookBook(nextConfiguration),
    );
    trackCategoryCompleted(category, option.level);
    setActiveCategoryId(nextCategory?.id ?? null);
    setActiveFlooringZoneId(
      nextCategory?.kind === "flooring"
        ? nextCategory.zones[0]?.id ?? null
        : null,
    );
    focusConfigurationTarget(
      nextCategory ? `home-category-${nextCategory.id}` : "home-look-book",
    );
  }

  function confirmFlooringZone(
    category: HomeFlooringCategoryData,
    zoneId: string,
  ) {
    const zone = category.zones.find((candidate) => candidate.id === zoneId);
    if (!zone) return;
    const option = getDisplayedFlooringOption(zone, configuration);
    if (!option) return;
    trackStarted();

    const nextConfiguration: HomeConfiguration = {
      ...configuration,
      flooringSelections: {
        ...configuration.flooringSelections,
        [zone.id]: { optionId: option.id, status: "confirmed" },
      },
      reviewStatus: "draft",
    };
    const zoneIndex = category.zones.findIndex(
      (candidate) => candidate.id === zone.id,
    );
    const zoneSearchOrder = [
      ...category.zones.slice(zoneIndex + 1),
      ...category.zones.slice(0, zoneIndex),
    ];
    const nextZone = zoneSearchOrder.find(
      (candidate) =>
        nextConfiguration.flooringSelections[candidate.id]?.status !==
        "confirmed",
    );

    if (nextZone) {
      setConfiguration(nextConfiguration);
      setActiveCategoryId(category.id);
      setActiveFlooringZoneId(nextZone.id);
      focusConfigurationTarget(`home-flooring-zone-${nextZone.id}`);
      return;
    }

    trackCategoryCompleted(category, option.level);

    const nextCategory = getNextIncompleteCategory(
      definition,
      nextConfiguration,
      category.id,
    );

    setConfiguration(
      nextCategory
        ? nextConfiguration
        : completeStandaloneLookBook(nextConfiguration),
    );
    setActiveCategoryId(nextCategory?.id ?? null);
    setActiveFlooringZoneId(
      nextCategory?.kind === "flooring"
        ? nextCategory.zones[0]?.id ?? null
        : null,
    );
    focusConfigurationTarget(
      nextCategory ? `home-category-${nextCategory.id}` : "home-look-book",
    );
  }

  function editCategory(categoryId: string, zoneId?: string) {
    const category = definition.categories.find(
      (candidate) => candidate.id === categoryId,
    );
    if (!category || category.kind === "coordinated") return;

    setActiveCategoryId(categoryId);
    if (category.kind === "flooring") {
      const targetZoneId =
        category.zones.find((zone) => zone.id === zoneId)?.id ??
        category.zones[0]?.id ??
        null;
      setActiveFlooringZoneId(targetZoneId);
      focusConfigurationTarget(
        targetZoneId
          ? `home-flooring-zone-${targetZoneId}`
          : `home-category-${categoryId}`,
      );
      return;
    }

    setActiveFlooringZoneId(null);
    focusConfigurationTarget(`home-category-${categoryId}`);
  }

  function getNextCategoryTitle(
    category: HomeInclusionCategoryData,
  ): string | undefined {
    return getNextIncompleteCategory(
      definition,
      configuration,
      category.id,
    )?.shortTitle;
  }

  function createLookBook(customer: LookBookCustomer) {
    const preparedAt = new Date();

    setConfiguration((current) => ({
      ...current,
      lookBookPersonalization: {
        customer,
        preparedAt: preparedAt.toISOString(),
        reference: createLookBookReference(definition.homeId, preparedAt),
      },
    }));

    focusConfigurationTarget("home-look-book");
  }

  function returnToPlanner(configurationToSave = configuration) {
    if (!plannerSession || !configurationToSave.lookBookPersonalization) return;
    const result: PlannerDesignReturn = {
      ...plannerSession,
      lookBookConfigurationId:
        plannerSession.lookBookConfigurationId ??
        (window.crypto?.randomUUID
          ? window.crypto.randomUUID()
          : undefined),
      configuration: configurationToSave,
      completedAt: new Date().toISOString(),
    };

    try {
      window.localStorage.setItem(
        getPlannerReturnKey(plannerSession.audience),
        JSON.stringify(result),
      );
      window.localStorage.setItem(
        getPlannerConfigurationKey(plannerSession),
        JSON.stringify(configurationToSave),
      );
    } catch {
      return;
    }
    window.location.assign(plannerSession.returnHref);
  }

  function saveLookBookAndReturnToPlanner(projectDesignName?: string) {
    if (!plannerSession) return;
    const existingPersonalization = configuration.lookBookPersonalization;
    const preparedAt = existingPersonalization?.preparedAt
      ? new Date(existingPersonalization.preparedAt)
      : new Date();
    const nextConfiguration: HomeConfiguration = {
      ...configuration,
      lookBookPersonalization: {
        projectDesignName:
          projectDesignName?.trim() ||
          existingPersonalization?.projectDesignName ||
          `${definition.homeName} — ${plannerSession.designLabel}`,
        preparedAt: preparedAt.toISOString(),
        reference:
          existingPersonalization?.reference ??
          createLookBookReference(definition.homeId, preparedAt),
      },
    };

    setConfiguration(nextConfiguration);
    returnToPlanner(nextConfiguration);
  }

  const activeConfigurationOrientation = plannerSession
    ? plannerConfigurationOrientation
    : configurationOrientation;

  useEffect(() => {
    const scrollToStudioStart = () => {
      if (window.location.hash !== "#home-inclusions" && window.location.hash !== "#design-studio-start") return;
      document.getElementById("design-studio-start")?.scrollIntoView({
        block: "start",
        behavior: "instant",
      });
    };

    scrollToStudioStart();
    window.addEventListener("hashchange", scrollToStudioStart);
    return () => window.removeEventListener("hashchange", scrollToStudioStart);
  }, []);

  return (
    <div
      id="home-configurator"
      data-home-configuration={definition.homeId}
      data-home-configuration-version={configuration.schemaVersion}
      data-selected-finish-level={selectedTier}
      data-review-status={configuration.reviewStatus}
      data-planner-design-group={plannerSession?.variationId}
      data-planner-project-id={plannerSession?.projectId}
      data-planner-project={plannerSession?.projectName}
      data-planner-delivery-group={plannerSession?.deliveryGroup}
      data-cultural-exterior-interest={
        configuration.culturalExteriorInterest
      }
    >
      <section
        id="home-inclusions"
        aria-labelledby="home-inclusions-heading"
        className="scroll-mt-24 border-b border-white/10 bg-[#0b0c10] px-5 py-24 sm:px-8 lg:px-12 lg:py-36"
      >
        <div id="design-collections" className="mx-auto max-w-[1504px] scroll-mt-20">
          {plannerSession ? (
            <PlannerDesignContext session={plannerSession} />
          ) : null}
          <div className="mb-16 lg:mb-24">
            <HomeConfiguratorJourney
              currentStage="configure"
              ariaLabel={`${definition.homeName} configuration journey`}
              homeName={definition.homeName}
              plannerMode={Boolean(plannerSession)}
            />
          </div>

          {isDuplex && !plannerTier ? (
            <div id="design-studio-start" data-duplex-tiers className="mb-12 scroll-mt-36 border-t border-white/15 pt-7">
              <p className="max-w-3xl text-sm leading-7 text-white/60">Choose an interior tier independently for each residence, then confirm six interior chapters per residence, one shared exterior and one shared windows and patio doors package. Changing a residence’s tier clears only its incompatible choices.</p>
              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                {(["a", "b"] as const).map((residence) => (
                  <label key={residence} className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/70">
                    Residence {residence.toUpperCase()} interior
                    <select data-residence-tier={residence} value={duplexTiers[residence]} onChange={(event) => changeResidenceTier(residence, event.target.value as HomeInclusionLevel)} className="mt-3 block min-h-12 w-full border border-white/25 bg-[#111216] px-4 text-sm text-white">
                      <option value="premium">Premium · $250 / sq. ft.</option>
                      <option value="signature">Signature · $300 / sq. ft.</option>
                    </select>
                  </label>
                ))}
              </div>
              <p className="mt-5 text-xs leading-6 text-white/50">One building exterior serves both residences and stays the same for every interior selection. Final mixed-tier pricing uses each residence’s confirmed area and project requirements.</p>
            </div>
          ) : null}

          <div id={isDuplex && !plannerTier ? undefined : "design-studio-start"} className="scroll-mt-40 grid gap-12 border-t border-white/15 pt-7 lg:grid-cols-[0.78fr_1.22fr] lg:items-end lg:gap-20">
            <div>
              <p
                className="eyebrow"
                style={{ color: "rgb(255 255 255 / 0.6)" }}
              >
                {plannerSession
                  ? "House Delivery Design Center"
                  : `Design your ${definition.homeName}`}
              </p>
              <h2
                id="home-inclusions-heading"
                className="mt-7 text-[clamp(3.8rem,8vw,8.5rem)] font-medium leading-[0.84] tracking-[-0.075em]"
              >
                Design My
                <br />
                <span className="text-white/55">{definition.residenceLabel}.</span>
              </h2>
            </div>
            <div className="max-w-2xl lg:justify-self-end">
              <p className="text-base leading-8 text-white/56 lg:text-lg">
                Choose the major spaces and finishes that establish the
                character of your home. Your selections create a personalized
                visual brief and {plannerSession ? "My Look Book" : "Look Book"} for the next project-specific design
                stage.
              </p>
              <p className="mt-5 text-xs leading-6 text-white/55">
                Create the visual brief for your home in{" "}
                {requiredCategories.length} controlled choices. Start with the
                kitchen, then move through the major spaces and finishes that
                define your {definition.homeName}. {personalizedPreset ? "Confirm or customize the collection’s starting choices in each chapter." : isDuplex && !plannerTier ? "Each residence shows four options from its own interior tier." : selectedTier
                  ? `Your ${homePricing[selectedTier].label} selection shows only ${homePricing[selectedTier].label} options.`
                  : "Choose Premium or Signature to view the matching finish options."}
              </p>
              <div data-design-studio-introduction-note className="mt-6 border-t border-white/12 pt-5">
                <DesignStudioImageNote className="text-white/75" />
                <p className="mt-3 text-xs leading-6 text-white/60">
                  {designStudioProjectConditions}
                </p>
              </div>
            </div>
          </div>

          {!isDuplex ? (
            <div data-finish-level-selector className="mt-12 border-y border-white/18 py-7">
              <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/50">Finish collection</p>
                  <h3 className="mt-3 text-2xl font-medium tracking-[-0.04em] text-white">Choose Premium or Signature</h3>
                  <p className="mt-3 max-w-xl text-xs leading-6 text-white/55">
                    Each collection shows its own finishes across all eight design chapters. Choices for each level are kept separately if you change your selection.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(["premium", "signature"] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      data-select-finish-level={tier}
                      aria-pressed={selectedTier === tier}
                      onClick={() => changeFinishLevel(tier)}
                      className={`min-h-14 border px-5 py-4 text-left text-sm font-medium transition-colors ${selectedTier === tier ? "border-white bg-white text-black" : "border-white/30 text-white hover:border-white"}`}
                    >
                      <span className="block">{homePricing[tier].label} finish collection</span>
                      <span className="mt-3 block text-xs font-normal leading-5 opacity-70">
                        {tier === "premium"
                          ? "Beautifully coordinated finishes that balance quality, durability, style and lasting value."
                          : "A more luxurious selection of materials, finishes and architectural details for those seeking an elevated living experience."}
                      </span>
                    </button>
                  ))}
                  <p className="text-xs leading-5 text-white/60 sm:col-span-2">
                    Both collections share the same commitment to quality and durability. Signature finishes carry an additional cost, confirmed during project review.
                  </p>
                </div>
              </div>
              {mixedSavedDesign ? (
                <p className="mt-5 text-xs leading-5 text-white/60">
                  This earlier design includes choices from both finish levels. Its selections are retained in separate Premium and Signature drafts while you choose one collection to continue.
                </p>
              ) : null}
              {selectedTier ? (
                <p className="mt-5 text-xs leading-5 text-white/60">
                  Showing {homePricing[selectedTier].label} finishes. Other collection choices are not included in this selection or its starting package price.
                </p>
              ) : null}
            </div>
          ) : null}
          {personalizedPreset && personalizedOffer ? (
            <fieldset className="mt-12 grid gap-6 border-t border-white/20 pt-7 sm:grid-cols-2">
              <legend className="pr-4 text-sm font-medium text-white">Personalize your Look Book</legend>
              <div>
                <label htmlFor="lookbook-package" className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">Inclusion package</label>
                <select id="lookbook-package" value={personalizedPreset.tier} onChange={(event) => {
                  const next = personalizedOffer.presets.find((preset) => preset.tier === event.target.value);
                  if (next) chooseCollection(next);
                }} className="mt-3 block min-h-12 w-full border border-white/25 bg-[#111216] px-4 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2">
                  {availableTiers.map((tier) => <option key={tier} value={tier}>{getInclusionPackage(tier).name}</option>)}
                </select>
                <p className="mt-3 text-sm leading-6 text-white/65">Package direction for project review. Final scope and pricing are confirmed with House Delivery.</p>
              </div>
              <div>
                <label htmlFor="lookbook-collection" className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">Interior collection</label>
                <select id="lookbook-collection" value={personalizedPreset.id} onChange={(event) => {
                  const next = personalizedOffer.presets.find((preset) => preset.id === event.target.value && preset.tier === personalizedPreset.tier);
                  if (next) chooseCollection(next);
                }} aria-describedby="lookbook-collection-palette" className="mt-3 block min-h-12 w-full border border-white/25 bg-[#111216] px-4 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2">
                  {personalizedOffer.presets.filter((preset) => preset.tier === personalizedPreset.tier).map((preset) => (
                    <option key={preset.id} value={preset.id}>{getInteriorCollection(preset.id).name}</option>
                  ))}
                </select>
                <p id="lookbook-collection-palette" className="mt-3 text-sm leading-6 text-white/65">{getInteriorCollection(personalizedPreset.id).palette}. Changing the collection resets its suggested interior choices.</p>
              </div>
              <p className="text-sm leading-6 text-white/65 sm:col-span-2">{representativeFinishCaption}</p>
            </fieldset>
          ) : null}

          <ol
            aria-label={`How to design your ${definition.homeName}`}
            data-home-configuration-orientation
            className="mt-12 grid border-l border-t border-white/14 sm:grid-cols-3 lg:mt-16"
          >
            {activeConfigurationOrientation.map((step, index) => (
              <li
                key={step.label}
                className="relative min-h-28 border-b border-r border-white/14 p-5 sm:min-h-32 sm:p-6"
              >
                <div className="flex items-center justify-between gap-5">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/62">
                    {step.label}
                  </p>
                  <span
                    aria-hidden="true"
                    className="font-mono text-[9px] tracking-[0.14em] text-white/55"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <p className="mt-6 max-w-xs text-sm leading-6 text-white/48">
                  {step.detail(definition.residenceLabel)}
                </p>
                {index < activeConfigurationOrientation.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute -right-2.5 top-1/2 z-10 hidden -translate-y-1/2 bg-[#0b0c10] px-1 text-sm text-white/55 sm:block"
                  >
                    →
                  </span>
                ) : null}
              </li>
            ))}
          </ol>

          <p className="sr-only" aria-live="polite">
            {activeCategoryId
              ? `Now configuring ${definition.categories.find((category) => category.id === activeCategoryId)?.title}. ${completedCount} of ${requiredCategories.length} chapters complete.`
              : `All ${completedCount} required chapters complete. Review My ${definition.residenceLabel}.`}
          </p>

          {isDuplex || selectedTier ? <div className="mt-16 grid items-start gap-8 lg:mt-24 lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)_18rem] xl:gap-6 2xl:grid-cols-[18rem_minmax(0,1fr)_20rem] 2xl:gap-8">
            <div className="lg:sticky lg:top-24">
              <HomeConfigurationProgress
                definition={definition}
                configuration={configuration}
                activeCategoryId={activeCategoryId}
                onEditCategory={editCategory}
              />
            </div>

            <div className="min-w-0">
              <div className="sticky top-[4.75rem] z-30 xl:hidden">
                <HomeConfigurationSummary
                  applianceOffers={applianceOffers}
                  variant="compact"
                  definition={definition}
                  configuration={configuration}
                  directSourceImages={useDirectSourceImages}
                />
              </div>

              <div className="mt-5 grid gap-3 xl:mt-0">
                {displayedCategories.map((category) => {
                  if (category.kind === "coordinated") {
                    return (
                      <HomeCoordinatedCategory
                        brands={applianceOffers}
                        key={category.id}
                        category={category}
                      />
                    );
                  }

                  const isComplete = isCategoryComplete(
                    category,
                    configuration,
                  );
                  const isActive = activeCategoryId === category.id;

                  if (category.kind === "flooring") {
                    const selectedOptions = Object.fromEntries(
                      category.zones.map((zone) => [
                        zone.id,
                        getDisplayedFlooringOption(zone, configuration),
                      ]),
                    );

                    return (
                      <HomeFlooringCategory
                        key={category.id}
                        houseName={definition.residenceLabel}
                        category={category}
                        categoryCount={requiredCategories.length}
                        selectedOptions={selectedOptions}
                        confirmedZoneIds={category.zones
                          .filter(
                            (zone) =>
                              configuration.flooringSelections[zone.id]
                                ?.status === "confirmed",
                          )
                          .map((zone) => zone.id)}
                        activeZoneId={activeFlooringZoneId}
                        isActive={isActive}
                        isComplete={isComplete}
                        onSelectOption={(zoneId, optionId) =>
                          selectFlooringOption(category, zoneId, optionId)
                        }
                        onPreviewOption={(zoneId, optionId) =>
                          setImagePreviewTarget({
                            categoryId: category.id,
                            zoneId,
                            optionId,
                            returnFocusId: `home-option-preview-trigger-${optionId}`,
                          })
                        }
                        onConfirmZone={(zoneId) =>
                          confirmFlooringZone(category, zoneId)
                        }
                        onEditZone={(zoneId) =>
                          editCategory(category.id, zoneId)
                        }
                        directSourceImages={useDirectSourceImages}
                      />
                    );
                  }

                  return (
                    <HomeInclusionCategory
                      key={category.id}
                      houseName={definition.residenceLabel}
                      category={category}
                      categoryCount={requiredCategories.length}
                      selectedOption={getDisplayedInclusionOption(
                        category,
                        configuration,
                      )}
                      showInteractionGuidance={
                        requiredCategories.findIndex(
                          (candidate) => candidate.id === category.id,
                        ) < 2
                      }
                      isStartingCategory={
                        category.id === requiredCategories[0]?.id
                      }
                      isActive={isActive}
                      isComplete={isComplete}
                      nextCategoryTitle={getNextCategoryTitle(category)}
                      onSelectOption={(optionId) =>
                        selectInclusionOption(category, optionId)
                      }
                      onPreviewOption={(optionId) =>
                        setImagePreviewTarget({
                          categoryId: category.id,
                          optionId,
                          returnFocusId: `home-option-preview-trigger-${optionId}`,
                        })
                      }
                      onConfirm={() => confirmInclusionCategory(category)}
                      onEdit={() => editCategory(category.id)}
                      directSourceImages={useDirectSourceImages}
                    />
                  );
                })}
              </div>
            </div>

            <div className="hidden xl:sticky xl:top-24 xl:block">
              <HomeConfigurationSummary
                applianceOffers={applianceOffers}
                variant="sticky"
                definition={definition}
                configuration={configuration}
                directSourceImages={useDirectSourceImages}
              />
            </div>
          </div> : null}
        </div>
      </section>

      {personalizedPreset && personalizedOffer ? (
        <PersonalizedLookBookActions
          homeName={definition.residenceLabel}
          homeKey={personalizedOffer.homeKey}
          tier={personalizedPreset.tier}
          collectionId={personalizedPreset.id}
          configuration={configuration}
          canDownload={completedCount === requiredCategories.length}
        />
      ) : isDuplex || selectedTier ? (
        <HomeLookBook
          definition={definition}
          configuration={configuration}
          onCreateLookBook={createLookBook}
          onEditCategory={editCategory}
          onPreviewOption={(categoryId, optionId, zoneId) =>
            setImagePreviewTarget({
              categoryId,
              optionId,
              zoneId,
              returnFocusId: `home-look-book-preview-trigger-${optionId}-${zoneId ?? categoryId}`,
            })
          }
          onSubmit={() =>
            setConfiguration((current) => ({
              ...current,
              reviewStatus: "ready-for-review",
            }))
          }
          firstNationsReturnHref={plannerSession?.audience === "first-nations" ? plannerSession.returnHref : undefined}
          plannerContext={
            plannerSession
              ? {
                  designLabel: `${definition.homeName} — ${plannerSession.designLabel}`,
                  assignedQuantity: plannerSession.assignedQuantity,
                  projectName: plannerSession.projectName,
                  deliveryGroup: plannerSession.deliveryGroup,
                  onSaveAndReturn: saveLookBookAndReturnToPlanner,
                }
              : undefined
          }
          directSourceImages={useDirectSourceImages}
        />
      ) : null}

      {imagePreview && imagePreviewTarget ? (
        <HomeImagePreview
          option={imagePreview.option}
          homeName={definition.residenceLabel}
          isSelected={imagePreview.isSelected}
          canShowPrevious={imagePreviewOptionIndex > 0}
          canShowNext={
            imagePreviewOptionIndex >= 0 &&
            imagePreviewOptionIndex < imagePreviewOptions.length - 1
          }
          returnFocusId={imagePreviewTarget.returnFocusId}
          onSelect={selectImagePreviewOption}
          onShowPrevious={() => showAdjacentImagePreviewOption(-1)}
          onShowNext={() => showAdjacentImagePreviewOption(1)}
          onClose={closeImagePreview}
        />
      ) : null}
    </div>
  );
}
