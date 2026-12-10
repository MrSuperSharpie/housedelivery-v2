"use client";

import { ChevronDown } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";

import styles from "./modular-engineering-section.module.css";

const topics = [
  { id: "factory", label: "Factory certification" },
  { id: "location", label: "Designed for your location" },
  { id: "site", label: "From factory to site" },
] as const;

type TopicId = (typeof topics)[number]["id"];

const locationDetails = [
  {
    label: "Codes & structure",
    detail: "Applicable national, provincial, territorial and local building requirements; project-specific Canadian wind, snow, seismic and structural loads.",
  },
  {
    label: "Steel & welding",
    detail: "Applicable CSA S16, CSA S136, CSA W47.1 and CSA W59 standards where steel systems are used.",
  },
  {
    label: "Envelope & energy",
    detail: "Climate-appropriate insulation, thermal efficiency, airtightness and high-performance glazing for comfort and energy efficiency.",
  },
  {
    label: "Windows & doors",
    detail: "Applicable NAFS and Canadian Supplement standards for the selected products.",
  },
  {
    label: "Electrical & plumbing",
    detail: "Canadian Electrical Code requirements and certified electrical components; applicable Canadian plumbing standards and certified fixtures.",
  },
  {
    label: "Mechanical systems",
    detail: "Certified equipment and climate-appropriate heating, ventilation and cooling.",
  },
  {
    label: "Fire & life safety",
    detail: "Applicable fire resistance, emergency egress and occupant safety requirements.",
  },
] as const;

const deliverySteps = [
  "House Delivery coordinates architectural design and project-specific Canadian engineering.",
  "Certified partners manufacture the residential modules in the factory.",
  "Independent inspections and factory quality assurance check the work.",
  "House Delivery coordinates transportation and delivery to the site.",
  "Qualified Canadian contractors and licensed trades complete permanent site installation.",
] as const;

const deliveryLabels = [
  "Design & engineering",
  "Factory manufacturing",
  "Quality assurance",
  "Coordinated delivery",
  "Permanent installation",
] as const;

function TopicContent({ topic }: { topic: TopicId }) {
  if (topic === "factory") {
    return (
      <div className={styles.panelContent}>
        <p className={styles.panelLead}>
          We work exclusively with appropriately certified modular manufacturing partners.
        </p>
        <div className={styles.detailList}>
          <div className={styles.detailRow}>
            <h3>CSA A277</h3>
            <p>Certified factory manufacturing of prefabricated buildings, modules and panels, with independent inspections and quality assurance.</p>
          </div>
          <div className={styles.detailRow}>
            <h3>Production quality</h3>
            <p>Precision manufacturing, documented inspections, material traceability and rigorous production controls support consistent quality.</p>
          </div>
          <div className={styles.detailRow}>
            <h3>Project approvals</h3>
            <p>Factory certification governs manufacturing. Qualified Canadian professionals separately address project-specific engineering and building-code compliance; the applicable authority determines permits, approvals and site inspections.</p>
          </div>
        </div>
      </div>
    );
  }

  if (topic === "location") {
    return (
      <div className={styles.panelContent}>
        <p className={styles.panelLead}>
          Permanent residential solutions are designed for Canada&apos;s diverse climates, including northern and remote communities. Intelligent architecture and climate-appropriate systems support thermal comfort, durability and lasting value.
        </p>
        <div className={styles.detailList}>
          {locationDetails.map(({ label, detail }) => (
            <div className={styles.detailRow} key={label}>
              <h3>{label}</h3>
              <p>{detail}</p>
            </div>
          ))}
        </div>
        <p className={styles.panelFootnote}>Each solution is developed for its location, use and project requirements.</p>
      </div>
    );
  }

  return (
    <div className={styles.panelContent}>
      <p className={styles.panelLead}>
        House Delivery coordinates the project sequence, with qualified Canadian contractors and licensed trades responsible for site installation.
      </p>
      <ol className={styles.stepList}>
        {deliverySteps.map((step, index) => (
          <li key={step}>
            <span className={styles.stepNumber}>{String(index + 1).padStart(2, "0")}</span>
            <div>
              <h3>{deliveryLabels[index]}</h3>
              <p>{step}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ModularEngineeringSection() {
  const [activeTopic, setActiveTopic] = useState<TopicId>("factory");
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function handleTopicKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!window.matchMedia("(min-width: 768px)").matches) return;

    let nextIndex: number;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowRight":
        nextIndex = (index + 1) % topics.length;
        break;
      case "ArrowUp":
      case "ArrowLeft":
        nextIndex = (index - 1 + topics.length) % topics.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = topics.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    setActiveTopic(topics[nextIndex].id);
    buttons.current[nextIndex]?.focus();
  }

  return (
    <section id="engineered-for-canada" aria-labelledby="engineered-title" className={styles.section}>
      <div className={styles.inner}>
        <p className={styles.eyebrow}>05 / Engineered for Canada</p>
        <h2 id="engineered-title" className={styles.heading}>Engineered for Canada</h2>
        <p className={styles.certificationStatement}>
          All of House Delivery&apos;s approved modular manufacturing partners hold the applicable Canadian manufacturing certifications and meet rigorous engineering, building performance and quality assurance standards.
        </p>

        <div className={styles.topicLayout} role="group" aria-label="Engineering topics">
          {topics.map((topic, index) => {
            const isActive = activeTopic === topic.id;
            return (
              <div className={styles.topicPair} key={topic.id} data-topic-index={index}>
                <button
                  ref={(node) => { buttons.current[index] = node; }}
                  type="button"
                  id={`engineering-topic-${topic.id}`}
                  className={styles.topicButton}
                  aria-expanded={isActive}
                  aria-controls={`engineering-panel-${topic.id}`}
                  onClick={() => setActiveTopic(topic.id)}
                  onKeyDown={(event) => handleTopicKeyDown(event, index)}
                >
                  <span className={styles.topicNumber}>{String(index + 1).padStart(2, "0")}</span>
                  <span>{topic.label}</span>
                  <ChevronDown aria-hidden="true" className={styles.chevron} />
                </button>
                <div
                  id={`engineering-panel-${topic.id}`}
                  className={styles.topicPanel}
                  role="region"
                  aria-labelledby={`engineering-topic-${topic.id}`}
                  hidden={!isActive}
                >
                  <TopicContent topic={topic.id} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
