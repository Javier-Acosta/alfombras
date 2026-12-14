"use client";

import { useEffect, useState } from "react";
import styles from "./history-carousel.module.css";

export function HistoryCarousel({
  photos,
  title,
}: {
  photos: string[];
  title: string;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    if (
      !playing ||
      hovered ||
      photos.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = window.setInterval(
      () => setIndex((i) => (i + 1) % photos.length),
      5000,
    );
    return () => window.clearInterval(timer);
  }, [playing, hovered, photos.length]);
  return (
    <section
      className={styles.carousel}
      aria-label="Fotos de nuestra historia"
      aria-roledescription="carrusel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHovered(false);
      }}
    >
      <div className={styles.viewport}>
        {photos.map((src, i) => (
          <div
            key={src}
            className={`${styles.slide} ${i === index ? styles.active : ""}`}
            aria-hidden={i !== index}
          >
            <img
              src={src}
              alt={`${title}. Fotografía ${i + 1} de ${photos.length}`}
              loading={i === 0 ? "eager" : "lazy"}
            />
          </div>
        ))}
      </div>
      {photos.length > 1 && (
        <div className={styles.controls}>
          <button
            type="button"
            onClick={() =>
              setIndex((i) => (i - 1 + photos.length) % photos.length)
            }
            aria-label="Foto anterior"
          >
            ←
          </button>
          <span>
            {index + 1} / {photos.length}
          </span>
          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % photos.length)}
            aria-label="Foto siguiente"
          >
            →
          </button>
          <button type="button" onClick={() => setPlaying((p) => !p)}>
            {playing ? "Pausar carrusel" : "Reanudar carrusel"}
          </button>
        </div>
      )}
    </section>
  );
}
