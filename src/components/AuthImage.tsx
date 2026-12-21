import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { api } from '../services/api';

interface AuthImageProps {
  src: string;
  alt: string;
  className?: string;
  onLoaded?: () => void;
}

export const AuthImage: React.FC<AuthImageProps> = ({ src, alt, className = '', onLoaded }) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setFailed(false);

    if (!src) {
      setFailed(true);
      return;
    }

    if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('/src/')) {
      setObjectUrl(src);
      return;
    }

    api
      .fetchProtectedImageBlob(src)
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [src]);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EBF3EE] dark:bg-[#14271E] text-[#4C6658] dark:text-[#8CA697] p-4 ${className}`}
      >
        <ImageOff className="w-6 h-6 mb-1.5 opacity-70" />
        <span className="text-xs text-center">Image unavailable</span>
      </div>
    );
  }

  if (!objectUrl) {
    return (
      <div
        className={`bg-[#E8F1EC] dark:bg-[#14271E] animate-pulse ${className}`}
        aria-label="Loading image"
      />
    );
  }

  return (
    <img
      src={objectUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      onLoad={onLoaded}
      onError={() => setFailed(true)}
    />
  );
};
