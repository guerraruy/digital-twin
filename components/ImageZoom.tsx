"use client";

import { useRef, type ReactNode } from "react";
import Icon from "./Icon";
import styles from "./ImageZoom.module.css";

export default function ImageZoom({
  src,
  alt,
  enlarge,
  close,
  className,
  children,
}: {
  src: string;
  alt: string;
  enlarge: string;
  close: string;
  className: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pointerOnBackdrop = useRef(false);

  return (
    <>
      <button
        ref={trigger}
        className={className}
        type="button"
        aria-label={enlarge}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label={alt}
        onClose={() => trigger.current?.focus()}
        onPointerDown={(event) => {
          pointerOnBackdrop.current = event.target === event.currentTarget;
        }}
        onClick={(event) => {
          if (pointerOnBackdrop.current && event.target === event.currentTarget)
            event.currentTarget.close();
        }}
      >
        <form method="dialog">
          <button type="submit" className={styles.close} aria-label={close}>
            <Icon name="close" />
          </button>
        </form>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" decoding="async" />
      </dialog>
    </>
  );
}
