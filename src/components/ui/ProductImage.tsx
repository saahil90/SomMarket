import React, { useEffect, useState } from 'react';
import { Package } from 'lucide-react';

interface ProductImageProps {
  src?: string;
  alt: string;
  className?: string;
  containerClassName?: string;
}

export const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = 'w-full h-full',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F4F3F0] text-zinc-400 p-4 text-center ${containerClassName}`}
        role="img"
        aria-label={alt || 'Image unavailable'}
      >
        <Package className="w-7 h-7 stroke-[1.5] mb-1.5 text-zinc-400" />
        <span className="text-[11px] font-medium text-zinc-500">
          Image unavailable
        </span>
        {alt && (
          <span className="text-[10px] text-zinc-400 line-clamp-1 max-w-[160px] mt-0.5">
            {alt}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F4F4F2] ${containerClassName}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={className}
      />
    </div>
  );
};
