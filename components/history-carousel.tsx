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
  const [interacted, setInteracted] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const select = (next: number) => {
    setInteracted(true);
    setIndex((next + photos.length) % photos.length);
  };
  useEffect(() => {
    if (
      interacted ||
      focused ||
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
  }, [interacted, focused, hovered, photos.length]);
  return (
    <section
      className={styles.carousel}
      aria-label="Fotos de nuestra historia"
      aria-roledescription="carrusel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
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
        {photos.length > 1 && (
          <>
            <button
              className={`${styles.arrow} ${styles.previous}`}
              type="button"
              onClick={() => select(index - 1)}
              aria-label="Foto anterior"
            >
              ←
            </button>
            <button
              className={`${styles.arrow} ${styles.next}`}
              type="button"
              onClick={() => select(index + 1)}
              aria-label="Foto siguiente"
            >
              →
            </button>
            <span className={styles.counter}>
              {index + 1} / {photos.length}
            </span>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className={styles.dots} aria-label="Elegir fotografía">
          {photos.map((src, i) => (
            <button
              key={src}
              type="button"
              aria-label={`Ir a foto ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => select(i)}
            >
              <span />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
