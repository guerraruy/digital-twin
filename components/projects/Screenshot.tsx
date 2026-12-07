"use client";

import { useId, useRef } from "react";
import styles from "./Projects.module.css";

export default function Screenshot({
  src,
  alt,
  enlarge,
  close,
}: {
  src: string;
  alt: string;
  enlarge: string;
  close: string;
}) {
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <figure className={styles.media}>
      <button
        ref={trigger}
        className={styles.enlarge}
        type="button"
        onClick={() => dialog.current?.showModal()}
      >
        {/* Locally stored, exact approved raster bytes. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" decoding="async" />
        <span className={styles.caption}>{enlarge}</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={title}
        className={styles.dialog}
        onClose={() => trigger.current?.focus()}
      >
        <form method="dialog">
          <button
            type="submit"
            className="button-secondary"
            id={title}
            aria-label={`${close} — ${alt}`}
          >
            {close}
          </button>
        </form>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" decoding="async" />
      </dialog>
    </figure>
  );
}
