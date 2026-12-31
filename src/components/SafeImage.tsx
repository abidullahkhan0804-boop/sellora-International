import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  accentColor?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  accentColor = '#6D28D9',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-light-surface-container-low text-light-on-surface-variant select-none ${className}`}
        style={{
          backgroundImage: `radial-gradient(circle at 20% 20%, ${accentColor}1A, transparent 60%), radial-gradient(circle at 80% 80%, ${accentColor}12, transparent 55%)`,
        }}
      >
        <ImageIcon className="w-6 h-6 text-light-outline mb-1.5" aria-hidden="true" />
        <span className="text-label-md text-light-on-surface-variant px-3 text-center truncate max-w-full">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
