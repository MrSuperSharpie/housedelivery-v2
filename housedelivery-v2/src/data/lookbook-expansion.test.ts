import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import originals from "../../scripts/fixtures/ed69bf3-original-choices.json";
import imageManifest from "../../docs/lookbook-image-manifest.json";
import { createDefaultHomeConfiguration, getRequiredCategories, getHomeConfiguratorJourneyCategories, type HomeConfiguratorDefinition, type HomeInclusionOption } from "@/data/home-configurator";
import { getHomeConfiguratorDefinition } from "@/data/home-configurators";
import { getCanonicalHomeConfiguratorIssues } from "@/data/home-configurator-architecture";
import { getHomeTierDefinition, applyHomeTier, homePricing } from "@/data/home-pricing";
import { getDuplexTierDefinition, getSavedDuplexTiers } from "@/data/duplex-home-pricing";
import { parseCompletedLookBook } from "@/lib/lookbook/domain";

const baseline = originals as unknown as Pick<HomeConfiguratorDefinition, "homeId" | "configurationVersion" | "categories">[];

test("original choice IDs, artwork, names, editorial meaning and schema versions are preserved with the verified Solace corrections", () => {
  for (const original of baseline) {
    const current = getHomeConfiguratorDefinition(original.homeId)!;
    assert.equal(current.configurationVersion, original.configurationVersion);
    for (const category of original.categories) {
      if (category.kind !== "room-look") continue;
      const updated = current.categories.find((candidate) => candidate.id === category.id);
      assert.ok(updated?.kind === "room-look");
      for (const option of category.options) {
        const preserved: HomeInclusionOption | undefined = updated.options.find((candidate) => candidate.id === option.id);
        assert.ok(preserved, `${original.homeId}/${option.id}`);
        const legacyOnly = preserved.legacyOnly;
        const meaning: HomeInclusionOption = { ...preserved };
        delete meaning.legacyOnly;
        if (original.homeId === "solace" && option.id === "interior-doors-details-premium-1") {
          const bytes = readFileSync(join(process.cwd(), "public", meaning.image.src));
          const revision = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
          assert.equal(meaning.image.src, option.image.src.replace(/\.png$/, `_${revision}.png`));
          meaning.image = { ...meaning.image, src: option.image.src };
        }
        if (original.homeId === "solace" && category.id === "primary-ensuite-look-feel" && option.optionNumber === "2") {
          const matchingBoard: HomeInclusionOption | undefined = category.options.find((candidate) => candidate.optionNumber === "2" && candidate.level !== option.level);
          assert.ok(matchingBoard);
          assert.equal(meaning.image.src, matchingBoard.image.src);
          meaning.image = { ...meaning.image, src: option.image.src };
        }
        assert.deepEqual(meaning, option, `${original.homeId}/${option.id} changed meaning`);
        if (legacyOnly) assert.equal(original.homeId, "profile");
      }
    }
  }
});

test("all 17 standard homes show exactly two original plus two new choices per tier in all seven chapters", () => {
  assert.equal(homePricing.premium.rate, 250);
  assert.equal(homePricing.signature.rate, 300);
  for (const original of baseline) {
    const current = getHomeConfiguratorDefinition(original.homeId)!;
    assert.deepEqual(getCanonicalHomeConfiguratorIssues(current), []);
    assert.equal(getRequiredCategories(current).length, 8);
    assert.equal(getHomeConfiguratorJourneyCategories(current).at(-1)?.id, "exterior-arrival-openings");
    for (const tier of ["premium", "signature"] as const) {
      for (const category of getRequiredCategories(getHomeTierDefinition(current, tier)).filter((item) => item.id !== "windows-patio-doors")) {
        assert.ok(category.kind === "room-look");
        assert.equal(category.options.length, 4, `${original.homeId}/${category.id}/${tier}`);
        assert.ok(category.options.every((option) => option.level === tier && !option.legacyOnly));
        const prior = original.categories.find((item) => item.id === category.id);
        assert.ok(prior?.kind === "room-look");
        const originalIds = new Set(prior.options.map((option) => option.id));
        assert.equal(category.options.filter((option) => originalIds.has(option.id)).length, 2);
        assert.equal(new Set(category.options.map((option) => option.id)).size, 4);
      }
    }
  }
});

test("all original option IDs remain available while new mixed-tier Look Books are rejected", () => {
  for (const original of baseline) {
    const current = getHomeConfiguratorDefinition(original.homeId)!;
    for (const slot of [0, 1, 2, 3, 4, 5]) {
      const configuration = createDefaultHomeConfiguration(current);
      const expected: string[] = [];
      for (const category of getRequiredCategories(original as HomeConfiguratorDefinition)) {
        assert.ok(category.kind === "room-look");
        const option = category.options[slot % category.options.length];
        expected.push(option.id);
        configuration.inclusionSelections[category.id] = { optionId: option.id, status: "confirmed" };
      }
      const glazing = current.categories.find((category) => category.id === "windows-patio-doors");
      assert.ok(glazing?.kind === "room-look");
      configuration.inclusionSelections[glazing.id] = { optionId: glazing.options[slot % glazing.options.length].id, status: "confirmed" };
      assert.ok(expected.every((id) => current.categories.some((category) =>
        category.kind === "room-look" && category.options.some((option) => option.id === id),
      )));
      const levels = new Set(getRequiredCategories(current).flatMap((category) => {
        if (category.kind !== "room-look") return [];
        const selected = configuration.inclusionSelections[category.id];
        const option = category.options.find((item) => item.id === selected?.optionId);
        return option && !option.shared ? [option.level] : [];
      }));
      if (levels.size > 1) {
        assert.throws(() => parseCompletedLookBook(original.homeId, configuration), /separate home designs/);
      } else {
        const parsed = parseCompletedLookBook(original.homeId, configuration);
        assert.equal(parsed.selections.length, 8);
        assert.ok(expected.every((id) => parsed.selections.some((selection) => selection.optionId === id)));
      }
    }
  }
});

test("Profile keeps legacy option 3 separate from new artwork numbered 4 and 5", () => {
  const profile = getHomeConfiguratorDefinition("profile")!;
  const wardrobe = profile.categories.find((category) => category.id === "primary-wardrobe");
  assert.ok(wardrobe?.kind === "room-look");
  assert.equal(wardrobe.options.filter((option) => option.legacyOnly).length, 2);
  for (const tier of ["premium", "signature"] as const) {
    const visible = getHomeTierDefinition(profile, tier).categories.find((category) => category.id === "primary-wardrobe");
    assert.ok(visible?.kind === "room-look");
    assert.deepEqual(visible.options.map((option) => option.optionNumber), ["1", "2", "4", "5"]);
  }
});

test("all 497 imported boards match the optimized image manifest and keep the full 1448px design-board canvas", () => {
  assert.equal(imageManifest.length, 497);
  assert.equal(new Set(imageManifest.map((asset) => asset.src)).size, 497);
  for (const asset of imageManifest) {
    const bytes = readFileSync(join(process.cwd(), "public", asset.src));
    assert.equal(bytes.length, asset.bytes);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256);
    assert.equal(asset.width, 1448);
    assert.equal(asset.height, 1086);
    assert.ok(asset.bytes < asset.sourceBytes);
  }
});

test("Salt Spring supports every independent tier pairing and one immutable shared exterior", () => {
  const duplex = getHomeConfiguratorDefinition("salt-spring")!;
  assert.deepEqual(getCanonicalHomeConfiguratorIssues(duplex), []);
  assert.equal(getRequiredCategories(duplex).length, 14);
  for (const a of ["premium", "signature"] as const) for (const b of ["premium", "signature"] as const) {
    const filtered = getDuplexTierDefinition(duplex, { a, b });
    const configuration = applyHomeTier(filtered, createDefaultHomeConfiguration(duplex));
    for (const category of getRequiredCategories(filtered)) {
      assert.ok(category.kind === "room-look");
      assert.equal(category.options.length, category.id === "exterior-arrival-openings" ? 1 : category.residence === "shared" ? 8 : 4);
      assert.ok(category.options.every((option) => option.shared || option.level === (category.residence === "a" ? a : b)));
      configuration.inclusionSelections[category.id] = { optionId: category.options.at(-1)!.id, status: "confirmed" };
    }
    assert.deepEqual(getSavedDuplexTiers(duplex, configuration, {a: "premium", b: "premium"}), {a,b});
    const parsed = parseCompletedLookBook("salt-spring", configuration);
    assert.equal(parsed.selections.length, 14);
    assert.equal(parsed.selections.filter((selection) => selection.tier === "shared").length, 2);
    const next = applyHomeTier(getDuplexTierDefinition(duplex, {a,b:b === "premium" ? "signature" : "premium"}), configuration);
    for (const [key, value] of Object.entries(configuration.inclusionSelections)) {
      if (!key.startsWith("residence-b-")) assert.deepEqual(next.inclusionSelections[key], value);
      else assert.equal(next.inclusionSelections[key], undefined);
    }
    assert.equal(next.reviewStatus, "draft");
  }
});
