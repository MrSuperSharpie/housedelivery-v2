"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import styles from "./modular-housing.module.css";

const poster = "/images/modular-housing/multi-module-hero.webp";
const videoRoot = "/videos/modular-housing";

type Connection = EventTarget & { saveData?: boolean };

export function ModularHeroMedia() {
  const video = useRef<HTMLVideoElement>(null);
  const [source, setSource] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia("(max-width: 767px)");
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    let active = true;

    const sync = () => {
      if (!active) return;
      if (motion.matches || connection?.saveData) {
        video.current?.pause();
        setPlaying(false);
        setSource(null);
      } else {
        setSource(`${videoRoot}/modular-housing-hero${mobile.matches ? "-mobile" : ""}.mp4`);
      }
    };

    queueMicrotask(sync);
    motion.addEventListener("change", sync);
    mobile.addEventListener("change", sync);
    connection?.addEventListener("change", sync);
    return () => {
      active = false;
      motion.removeEventListener("change", sync);
      mobile.removeEventListener("change", sync);
      connection?.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!source || !video.current) return;
    let active = true;
    void video.current.play().catch(() => { if (active) setPlaying(false); });
    return () => { active = false; };
  }, [source]);

  return (
    <div className={styles.heroMedia}>
      <Image
        src={poster}
        alt="Illustrative architectural concept of a multi-module cedar and charcoal home in a forest setting"
        fill
        preload
        quality={88}
        sizes="100vw"
        className={styles.heroImage}
      />
      {source ? (
        <video
          key={source}
          ref={video}
          src={source}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
          className={styles.heroVideo}
          data-playing={playing}
          onPlaying={() => setPlaying(true)}
          onError={() => setPlaying(false)}
        />
      ) : null}
      <div className={styles.heroShade} />
    </div>
  );
}
