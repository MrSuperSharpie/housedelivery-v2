import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { SiteHeader } from "@/components/site-header";
import styles from "./collection.module.css";

const collectionUrl = "https://www.architecturaldesigns.com/house-plan-collections/house-delivery-collection/widget?new_window=false";

export const metadata: Metadata = {
  title: "Explore More Designs | House Delivery",
  description: "Explore additional architectural design references for your House Delivery project.",
  robots: { index: false, follow: false },
};

export default function MoreDesignsPage() {
  return (
    <>
      <a className={styles.skipLink} href="#collection-content">Skip to designs</a>
      <SiteHeader />
      <main id="collection-content" className={styles.page}>
        <div className={styles.container}>
          <Link href="/build-your-home#home-models" className={styles.backLink}>
            <ArrowLeft size={16} aria-hidden="true" /> Back to Build Your Home
          </Link>
          <div className={styles.intro}>
            <p className={styles.eyebrow}>House Delivery / Design exploration</p>
            <h1>Explore more<br /><span>designs.</span></h1>
            <p>Discover additional architectural ideas from our selected collection. Every project begins with a conversation about your site, design requirements and delivery scope.</p>
          </div>
          <section className={styles.collection} aria-label="Architectural Designs collection">
            <div className={styles.collectionHeading}>
              <div>
                <p className={styles.eyebrow}>Selected design references</p>
                <h2>Find a starting point.</h2>
              </div>
              <span>Collection by Architectural Designs</span>
            </div>
            <div className={styles.frameWrap}>
              <iframe
                title="House Delivery design collection by Architectural Designs"
                src={collectionUrl}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                sandbox="allow-scripts allow-same-origin allow-forms"
                className={styles.frame}
              />
            </div>
            <p className={styles.disclosure}>These are third-party design references. Plan availability, rights, site suitability, local approvals, Design Studio compatibility and the scope of supply or construction are reviewed individually with House Delivery.</p>
          </section>
          <div className={styles.nextStep}>
            <p>Have a design in mind? Let&apos;s discuss how it could work for your project.</p>
            <Link href="/build-your-home#project-inquiry" className={styles.button}>Discuss Your Project <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
      </main>
    </>
  );
}
