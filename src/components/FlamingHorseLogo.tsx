import React from 'react';

interface FlamingHorseLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'hero';
  showText?: boolean;
  layout?: 'horizontal' | 'vertical';
  variant?: 'light' | 'dark';
  subtle?: boolean;
  featured?: boolean;
  className?: string;
}

const RETRACE_LOGO_LIGHT_SRC = '/src/assets/images/retrace_horse_logo_1795705232838.jpg';
const RETRACE_LOGO_DARK_SRC = '/src/assets/images/retrace_horse_logo_white_1795777015873.jpg';

export const FlamingHorseLogo: React.FC<FlamingHorseLogoProps> = ({
  size = 'md',
  showText = true,
  layout = 'horizontal',
  variant = 'dark',
  subtle = false,
  featured = false,
  className = '',
}) => {
  const iconDimensions = featured
    ? 'w-24 h-24 rounded-2xl transition-transform duration-300 hover:scale-105'
    : {
        sm: 'w-9 h-9 rounded-lg',
        md: 'w-11 h-11 rounded-xl',
        lg: 'w-14 h-14 rounded-2xl',
        hero: 'w-64 h-64 sm:w-72 sm:h-72 lg:w-[340px] lg:h-[340px] rounded-3xl',
      }[size];

  const textSize = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
    hero: 'text-4xl',
  }[size];

  const frameClasses = featured
    ? 'ring-2 ring-[#B91C23]/30 dark:ring-[#F87171]/40 shadow-[0_14px_30px_rgba(185,28,35,0.28)]'
    : subtle
      ? 'opacity-90 ring-1 ring-white/25 shadow-[0_24px_60px_rgba(35,31,32,0.45)]'
      : variant === 'light'
        ? 'ring-1 ring-white/25 shadow-sm'
        : 'ring-1 ring-black/10 dark:ring-white/20 shadow-sm';

  return (
    <div
      className={`inline-flex ${
        layout === 'vertical'
          ? 'flex-col items-center text-center gap-2.5'
          : 'flex-row items-center gap-2.5'
      } select-none ${className}`}
    >
      <img
        src={RETRACE_LOGO_LIGHT_SRC}
        alt="ReTrace Horse Emblem"
        referrerPolicy="no-referrer"
        className={`${iconDimensions} ${frameClasses} object-cover shrink-0 bg-[#231F20] block dark:hidden`}
      />
      <img
        src={RETRACE_LOGO_DARK_SRC}
        alt="ReTrace Horse Emblem"
        referrerPolicy="no-referrer"
        className={`${iconDimensions} ${frameClasses} object-cover shrink-0 bg-[#231F20] hidden dark:block`}
      />

      {showText && (
        <span
          className={`font-display font-bold tracking-tight whitespace-nowrap shrink-0 ${textSize} ${
            variant === 'light' ? 'text-white' : 'text-[#231F20] dark:text-neutral-100'
          }`}
        >
          ReTrace
        </span>
      )}
    </div>
  );
};
