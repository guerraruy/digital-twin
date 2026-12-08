import ImageZoom from "../ImageZoom";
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
  return (
    <figure className={styles.media}>
      <ImageZoom
        className={styles.enlarge}
        src={src}
        alt={alt}
        enlarge={`${enlarge} — ${alt}`}
        close={close}
      >
        {/* Locally stored, exact approved raster bytes. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" decoding="async" />
        <span className={styles.caption}>{enlarge}</span>
      </ImageZoom>
    </figure>
  );
}
