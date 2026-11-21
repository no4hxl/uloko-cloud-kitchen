import React from 'react';

/**
 * Minimalist vertical botanical grain stalk framed inside concentric U-shaped arches
 * in #102412 (Deep Forest Pine) and #586B3B (Earthy Olive Leaf) as specified in design.MD
 */
export const UlokoLogo: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Uloko Brandmark"
    >
      {/* Outer concentric arch */}
      <path
        d="M20 25 V55 C20 71.5 33.5 85 50 85 C66.5 85 80 71.5 80 55 V25"
        stroke="#102412"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Inner concentric arch */}
      <path
        d="M32 30 V55 C32 65 40 73 50 73 C60 73 68 65 68 55 V30"
        stroke="#586B3B"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Central botanical stalk */}
      <path
        d="M50 20 V68"
        stroke="#102412"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Left grain leaves */}
      <path
        d="M50 32 C43 30 40 37 40 37 C40 37 47 38 50 38"
        fill="#586B3B"
      />
      <path
        d="M50 44 C43 42 40 49 40 49 C40 49 47 50 50 50"
        fill="#586B3B"
      />
      {/* Right grain leaves */}
      <path
        d="M50 26 C57 24 60 31 60 31 C60 31 53 32 50 32"
        fill="#586B3B"
      />
      <path
        d="M50 38 C57 36 60 43 60 43 C60 43 53 44 50 44"
        fill="#586B3B"
      />
      {/* Top seed kernel */}
      <circle cx="50" cy="18" r="3.5" fill="#102412" />
    </svg>
  );
};
