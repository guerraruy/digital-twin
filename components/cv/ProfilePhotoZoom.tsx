import { profilePhotoUrl } from "../../lib/cv/profile-photo";
import Icon from "../Icon";
import ImageZoom from "../ImageZoom";
import ProfilePhoto from "./ProfilePhoto";

export default function ProfilePhotoZoom({
  className,
  name,
  enlarge,
  close,
}: {
  className: string;
  name: string;
  enlarge: string;
  close: string;
}) {
  return (
    <ImageZoom
      className={`profile-photo-trigger ${className}`}
      src={profilePhotoUrl}
      alt={name}
      enlarge={enlarge}
      close={close}
    >
      <ProfilePhoto className="profile-photo-thumbnail" />
      <span className="profile-photo-hint" aria-hidden="true">
        <Icon name="zoomIn" />
      </span>
    </ImageZoom>
  );
}
