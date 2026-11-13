'use client';

import { canOptimizeRentalImage } from '@/config/images';
import { useState } from 'react';
import Image, { type ImageProps } from 'next/image';

const FALLBACK_IMAGE = '/images/listing-placeholder.svg';

export interface RentalImageProps extends Omit<ImageProps, 'src' | 'onError'> {
  src?: string | null;
  fallbackSrc?: string;
}

export function RentalImage({
  src,
  fallbackSrc = FALLBACK_IMAGE,
  alt,
  className,
  ...props
}: RentalImageProps) {
  const initialSrc = src && src.trim() !== '' ? src : fallbackSrc;
  const [imgSrc, setImgSrc] = useState<string>(initialSrc);
  const [hasError, setHasError] = useState<boolean>(!src || src.trim() === '');

  return (
    <Image
      {...props}
      src={imgSrc}
      alt={alt || 'Phòng trọ Dwell'}
      unoptimized={!canOptimizeRentalImage(imgSrc)}
      className={`${className || ''} ${hasError ? 'bg-[#EEF3FA] object-contain p-4' : ''}`}
      onError={() => {
        if (!hasError) {
          setHasError(true);
          setImgSrc(fallbackSrc);
        }
      }}
    />
  );
}
