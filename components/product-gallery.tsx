"use client";
import { useRef, useState } from "react";
import styles from "./product-gallery.module.css";
export function ProductGallery({
  images,
  name,
  large = false,
}: {
  images: string[];
  name: string;
  large?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  function move(step: number) {
    setIndex((current) => (current + step + images.length) % images.length);
    setZoomed(false);
  }
  if (!images.length) return null;
  return (
    <div className={`${styles.gallery} ${large ? styles.large : ""}`}>
      <button
        className={styles.open}
        type="button"
        aria-label={`Ampliar foto de ${name}`}
        onClick={() => dialog.current?.showModal()}
      >
        <img
          className={styles.main}
          src={images[index] || images[0]}
          alt={`${name}, imagen ${index + 1}`}
          loading="lazy"
        />
        <span className={styles.hint}>Ampliar foto ↗</span>
      </button>
      {images.length > 1 && (
        <div
          className={styles.thumbnails}
          role="group"
          aria-label={`Fotos de ${name}`}
        >
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              aria-label={`Ver imagen ${i + 1} de ${name}`}
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
            >
              <img
                src={i === 0 ? src : `${src}?thumb=160x160`}
                alt=""
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        className={styles.viewer}
        aria-label={`Fotos ampliadas de ${name}`}
        onClose={() => setZoomed(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            move(1);
          }
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            move(-1);
          }
        }}
      >
        <div className={styles.toolbar}>
          <span>
            {index + 1} / {images.length}
          </span>
          <button
            type="button"
            aria-pressed={zoomed}
            onClick={() => setZoomed(!zoomed)}
          >
            {zoomed ? "Reducir" : "Acercar"}
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => dialog.current?.close()}
          >
            Cerrar ✕
          </button>
        </div>
        <div className={`${styles.stage} ${zoomed ? styles.zoomed : ""}`}>
          <img
            src={images[index] || images[0]}
            alt={`${name}, imagen ampliada ${index + 1}`}
          />
        </div>
        {images.length > 1 && (
          <div className={styles.navigation}>
            <button type="button" onClick={() => move(-1)}>
              ← Anterior
            </button>
            <button type="button" onClick={() => move(1)}>
              Siguiente →
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
}
