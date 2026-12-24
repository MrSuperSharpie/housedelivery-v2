import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";

import { HomeConfigurator } from "@/components/home-configurator";
import { SavedLookBook } from "@/components/saved-lookbook";
import { getDuplexTierDefinition } from "@/data/duplex-home-pricing";
import {
  createDefaultHomeConfiguration,
  getHomeConfiguratorJourneyCategories,
  type HomeConfiguratorDefinition,
  type HomeInclusionLevel,
} from "@/data/home-configurator";
import { homeConfiguratorRegistrations } from "@/data/home-configurators";
import { applianceBrandLines } from "@/data/home-equipment";
import { getHomeTierDefinition } from "@/data/home-pricing";
import { parseCompletedLookBook } from "@/lib/lookbook/domain";

function complete(definition: HomeConfiguratorDefinition, a: HomeInclusionLevel, b: HomeInclusionLevel) {
  const duplex = definition.homeId === "salt-spring";
  const filtered = duplex
    ? getDuplexTierDefinition(definition, { a, b })
    : getHomeTierDefinition(definition, a);
  const configuration = createDefaultHomeConfiguration(definition);
  if (!duplex) configuration.finishLevel = a;
  for (const category of getHomeConfiguratorJourneyCategories(filtered)) {
    assert.equal(category.kind, "room-look");
    const option = category.options.find((item) => !item.legacyOnly);
    assert.ok(option);
    configuration.inclusionSelections[category.id] = { optionId: option.id, status: "confirmed" };
  }
  const parsed = parseCompletedLookBook(definition.homeId, configuration);
  assert.equal(parsed.selections.length, duplex ? 14 : 8);
  assert.deepEqual(parsed.configuration.inclusionSelections, configuration.inclusionSelections);
  parsed.configuration.lookBookPersonalization = {
    customer: { firstName: "Example" },
    preparedAt: "2026-12-24T12:00:00.000Z",
    reference: "TEST",
  };
  return parsed.configuration;
}

function verify(markup: string, duplex: boolean, a: HomeInclusionLevel, b: HomeInclusionLevel) {
  const brand = (tier: HomeInclusionLevel) => tier === "premium" ? "KitchenAid" : "THOR Kitchen";
  const offers = duplex
    ? [`Residence A · Kitchen brand · ${brand(a)}`, `Residence B · Kitchen brand · ${brand(b)}`]
    : [`Kitchen brand · ${brand(a)}`];
  const section = markup.split('data-equipment="appliances"')[1].split('data-equipment="hvac"')[0];
  for (const offer of offers) assert.ok(section.includes(offer), offer);
  assert.doesNotMatch(section, /Kitchen brand · To confirm|Laundry brand ·|Whirlpool/);
  assert.equal(section.split("Kitchen brand · ").length - 1, offers.length);
  assert.match(section, /supply your own/);
  if (a === b) assert.ok(!section.includes(a === "premium" ? "THOR Kitchen" : "KitchenAid"));
  assert.equal(markup.split('data-equipment="appliances"').length, 2);
  assert.equal(markup.split('data-equipment="hvac"').length, 2);
  assert.ok(markup.includes(duplex ? "15 / Optional" : "09 / Optional"));
  assert.ok(markup.includes(duplex ? "16 / Required" : "10 / Required"));
  const parts = markup.split('data-mechanical-system="');
  assert.equal(parts.length, 3);
  for (const fragment of parts.slice(1)) {
    const system = fragment.split("</section>")[0];
    for (const label of ["Description", "Functionality", "Performance", "Warranty"]) {
      assert.ok(system.includes(`>${label}</dt>`));
    }
    assert.doesNotMatch(system, /brand|manufacturer|model number|kitchen|laundry|whirlpool|<img/i);
    assert.match(system, /To confirm/);
  }
}

for (const { homeId, definition } of homeConfiguratorRegistrations) {
  if (!definition) continue;
  const duplex = homeId === "salt-spring";
  for (const a of ["premium", "signature"] as const) {
    for (const b of duplex ? ["premium", "signature"] as const : [a]) {
      test(`${homeId} ${a}${duplex ? "/" + b : ""} equipment in Studio, saved Look Book and print`, () => {
        const configuration = complete(definition, a, b);
        const studio = renderToStaticMarkup(
          <HomeConfigurator definition={definition} inclusionTier={a} residenceBTier={b} />,
        );
        verify(studio, duplex, a, b);
        // Compact and sticky summaries plus the full Studio chapter.
        assert.equal(studio.split("Kitchen brand · ").length - 1, duplex ? 6 : 3);
        for (const printMode of [false, true]) {
          const markup = renderToStaticMarkup(
            <SavedLookBook definition={definition} configuration={configuration} printMode={printMode} />,
          );
          verify(markup, duplex, a, b);
          const expected = Number(markup.match(/data-look-book-expected-pages="(\d+)"/)?.[1]);
          assert.equal(expected, duplex ? 20 : 14);
          assert.equal(markup.split("data-look-book-print-page=").length - 1, expected);
          assert.equal(markup.split('data-look-book-category="appliances"').length, 2);
        }
      });
    }
  }
}

test("approved kitchen and laundry brands follow each residence and never enter mechanical specifications", () => {
  const original = homeConfiguratorRegistrations.find(({ homeId }) => homeId === "salt-spring")?.definition;
  assert.ok(original);
  const definition = {
    ...original,
    approvedApplianceBrands: {
      premium: { kitchen: "Example One", laundry: "Example Two" },
      signature: { kitchen: "Example Three" },
    },
  };
  const configuration = complete(definition, "signature", "premium");
  for (const markup of [
    renderToStaticMarkup(<HomeConfigurator definition={definition} inclusionTier="signature" residenceBTier="premium" />),
    renderToStaticMarkup(<SavedLookBook definition={definition} configuration={configuration} printMode />),
  ]) {
    assert.match(markup, /Residence A · Kitchen brand · Example Three.*Laundry optional/);
    assert.match(markup, /Residence B · Kitchen brand · Example One.*Laundry brand · Example Two/);
    assert.doesNotMatch(markup.split('data-equipment="hvac"')[1].split("Before final pricing")[0], /Example (One|Two|Three)/);
  }
});

test("Essential has a Whirlpool kitchen offer without inventing an Essential finish selection", () => {
  const definition = homeConfiguratorRegistrations.find(({ homeId }) => homeId === "mayne")?.definition;
  assert.ok(definition);
  assert.deepEqual(applianceBrandLines(definition, "essential"), ["Kitchen brand · Whirlpool / Laundry optional"]);
  assert.doesNotMatch(applianceBrandLines(definition).join(" "), /Whirlpool|KitchenAid|THOR Kitchen/);
  assert.equal(applianceBrandLines({ ...definition, approvedApplianceBrands: {
    premium: { laundry: "Example Laundry" },
  } }, "premium")[0], "Kitchen brand · KitchenAid / Laundry brand · Example Laundry");
});
