import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  inverted?: boolean;
  size?: 'sidebar' | 'topbar';
}

const LOGO_SRC = '/assets/aistudio/image-removebg-preview__1__d76f0bb1.png';

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  inverted = false,
  size = 'sidebar',
}) => {
  if (compact) {
    return (
      <div
        className={`flex ${
          size === 'sidebar' ? 'h-14 w-14' : 'h-11 w-11'
        } items-center justify-center rounded-xl bg-white border border-violet-200 dark:border-violet-800 p-0.5 shrink-0 select-none shadow-xs`}
        title="Stocky Software"
      >
        <img
          src={LOGO_SRC}
          alt="Stocky Software"
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className="flex items-center shrink-0 select-none">
      <div
        className={`inline-flex items-center rounded-xl transition-colors ${
          inverted
            ? 'bg-white/95 px-2.5 py-1 shadow-xs'
            : size === 'topbar'
            ? 'dark:bg-white/95 dark:px-1.5 sm:dark:px-2.5 dark:py-0.5'
            : 'dark:bg-white/95 dark:px-2.5 dark:py-1'
        }`}
      >
        <img
          src={LOGO_SRC}
          alt="Stocky Software"
          className={
            size === 'topbar'
              ? 'h-9 sm:h-12 lg:h-[54px] w-auto object-contain'
              : 'h-[76px] sm:h-[82px] w-auto object-contain'
          }
        />
      </div>
    </div>
  );
};
