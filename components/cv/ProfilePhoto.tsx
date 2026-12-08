import { profilePhotoUrl } from "../../lib/cv/profile-photo";

export default function ProfilePhoto({ className }: { className: string }) {
  // The adjacent heading identifies the subject. Serve the prepared image as-is.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      className={`profile-photo ${className}`}
      src={profilePhotoUrl}
      width={560}
      height={560}
    />
  );
}
