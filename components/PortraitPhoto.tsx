import React from 'react';
import { getImageThumbnailUrl } from '../utils/imageThumbnail';
import { getAvatarPhotoStyle } from '../config/avatarImagePosition';

interface PortraitPhotoProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  thumbnail?: boolean | 'compact';
}

/**
 * Keep good existing portraits unchanged; allow only verified image-specific
 * framing corrections, without any runtime aspect-ratio auto-shift.
 */
const PortraitPhoto: React.FC<PortraitPhotoProps> = ({ src, style, thumbnail = false, onError, ...props }: PortraitPhotoProps) => {
  const avatarStyle = getAvatarPhotoStyle(src);
  const standardUrl = thumbnail ? getImageThumbnailUrl(src, 'portrait') : src;
  // At 48 CSS px a 192px image is 4x density; keep the existing larger
  // thumbnail for portraits with manually magnified framing.
  const imageUrl = thumbnail === 'compact' && !avatarStyle.transform
    ? getImageThumbnailUrl(src, 'compact-portrait') : standardUrl;
  return (
    <img
      decoding="async"
      {...props}
      src={imageUrl}
      onError={(event) => {
        const current = event.currentTarget.getAttribute('src');
        if (imageUrl !== standardUrl && current === imageUrl) {
          event.currentTarget.src = standardUrl;
          return;
        }
        if (standardUrl !== src && current === standardUrl) {
          event.currentTarget.src = src;
          return;
        }
        onError?.(event);
      }}
      style={{ ...style, ...avatarStyle }}
    />
  );
};

export default PortraitPhoto;
