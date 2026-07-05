"use client";

import { useEffect, useState } from "react";

const DEFAULT_FALLBACK_IMAGE = "/images/mock/zeta-livestock-hero.png";

type FallbackImageProps = {
  alt: string;
  src: string | null;
  imageClassName?: string;
  wrapperClassName?: string;
  fallbackSrc?: string;
};

function resolveInitialSource(src: string | null, fallbackSrc: string) {
  const normalized = src?.trim();

  return normalized && normalized.length > 0 ? normalized : fallbackSrc;
}

export function FallbackImage({
  alt,
  src,
  imageClassName,
  wrapperClassName,
  fallbackSrc = DEFAULT_FALLBACK_IMAGE
}: FallbackImageProps) {
  const [currentSrc, setCurrentSrc] = useState(() => resolveInitialSource(src, fallbackSrc));

  useEffect(() => {
    setCurrentSrc(resolveInitialSource(src, fallbackSrc));
  }, [fallbackSrc, src]);

  const image = (
    <img
      alt={alt}
      className={imageClassName}
      draggable={false}
      onError={() => {
        if (currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        }
      }}
      src={currentSrc}
    />
  );

  if (!wrapperClassName) {
    return image;
  }

  return <div className={wrapperClassName}>{image}</div>;
}
