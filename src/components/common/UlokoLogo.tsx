import React from 'react';

/**
 * Uloko brand logo sourced from /uloko-logo.png (cropped from logo/IMG-20261120-WA0029.jpg).
 */
export const UlokoLogo: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className = '',
}) => {
  return (
    <img
      src="/uloko-logo.png"
      alt="Uloko logo"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`rounded-lg object-cover border border-brand-border-subtle/70 flex-shrink-0 ${className}`}
    />
  );
};
