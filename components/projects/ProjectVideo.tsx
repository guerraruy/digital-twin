"use client";

import { useId, useRef, useState } from "react";
import Icon from "../Icon";
import styles from "./Projects.module.css";

export default function ProjectVideo({
  src,
  poster,
  title,
  text,
}: {
  src: string;
  poster?: string;
  title: string;
  text: { action: string; close: string; description: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  const description = useId();

  return (
    <>
      <button
        type="button"
        className="button-secondary"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        <span aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 4v16l14-8z" />
          </svg>
        </span>
        {text.action}
      </button>
      <dialog
        className={styles.videoDialog}
        ref={dialog}
        aria-label={title}
        aria-describedby={description}
        onClose={() => {
          player.current?.pause();
          setOpen(false);
        }}
      >
        <form method="dialog">
          <strong>{title}</strong>
          <button type="submit" aria-label={text.close}>
            <Icon name="close" />
          </button>
        </form>
        <p id={description} className="sr-only">
          {text.description}
        </p>
        {open && (
          <video
            ref={player}
            controls
            playsInline
            preload="none"
            poster={poster}
            aria-label={title}
            aria-describedby={description}
            src={src}
          />
        )}
      </dialog>
    </>
  );
}
