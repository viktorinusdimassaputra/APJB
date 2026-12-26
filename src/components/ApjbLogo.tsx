import { motion } from 'motion/react';

interface ApjbLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
}

export function ApjbLogo({ size = 'md', showSubtitle = false }: ApjbLogoProps) {
  const iconBox =
    size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'lg'
      ? 'w-14 h-14 rounded-2xl shadow-lg shadow-teal-900/20'
      : 'w-11 h-11 rounded-2xl shadow-md shadow-teal-900/15';

  const textSize =
    size === 'sm'
      ? 'text-xl'
      : size === 'lg'
      ? 'text-2xl sm:text-3xl'
      : 'text-xl sm:text-2xl';

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0 group">
      <motion.div
        whileHover={{ rotate: -4, scale: 1.06 }}
        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        className={`${iconBox} relative brand-gradient ring-1 ring-white/30 flex items-center justify-center p-1.5 shrink-0 overflow-hidden`}
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/25 pointer-events-none" />
        {/* Custom Cleaning Tools SVG: Broom (Sapu) + Spray Bottle (Semprotan) + Sparkles */}
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10 w-full h-full"
        >
          {/* Broom handle & bristles (tilted) */}
          <g transform="rotate(-32 32 32)">
            <rect x="29" y="6" width="5" height="32" rx="2.5" fill="#FDE68A" />
            <path
              d="M23 36C23 34.3431 24.3431 33 26 33H37C38.6569 33 40 34.3431 40 36V40H23V36Z"
              fill="#F59E0B"
            />
            <path
              d="M22 40H41L44 55C44.2 56 43.4 57 42.3 57H20.7C19.6 57 18.8 56 19 55L22 40Z"
              fill="#FBBF24"
            />
            <path
              d="M27 42V55M32 42V55M36 42V55"
              stroke="#B45309"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>

          {/* Spray Bottle */}
          <g transform="rotate(14 42 36)">
            <path
              d="M34 31C34 29.3431 35.3431 28 37 28H45C46.6569 28 48 29.3431 48 31L50 51C50.15 52.6 48.9 54 47.3 54H34.7C33.1 54 31.85 52.6 32 51L34 31Z"
              fill="#FFFFFF"
              fillOpacity="0.96"
            />
            <path
              d="M33.5 39H48.5L49.5 50.5C49.6 51.6 48.7 52.5 47.6 52.5H34.4C33.3 52.5 32.4 51.6 32.5 50.5L33.5 39Z"
              fill="#38BDF8"
            />
            <rect x="38" y="23" width="6" height="5" rx="1" fill="#0F766E" />
            <path
              d="M35 20H47C48.1 20 49 20.9 49 22V23H35V20Z"
              fill="#E0F2FE"
            />
            <path
              d="M46 23.5L50 26.5"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>

          {/* Twinkling shine star & droplets */}
          <motion.path
            d="M14 14L15.5 18.5L20 20L15.5 21.5L14 26L12.5 21.5L8 20L12.5 18.5L14 14Z"
            fill="#FEF08A"
            animate={{ scale: [0.85, 1.15, 0.85], opacity: [0.75, 1, 0.75] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '14px 20px' }}
          />
          <circle cx="52" cy="14" r="2.2" fill="#BAE6FD" />
          <circle cx="13" cy="48" r="2" fill="#A7F3D0" />
        </svg>
      </motion.div>

      <div className="leading-none">
        <span
          className={`font-display ${textSize} font-extrabold tracking-tight brand-text-gradient whitespace-nowrap`}
        >
          APJB
        </span>
        {showSubtitle && (
          <p className="text-[11px] font-medium text-slate-500 mt-1 whitespace-nowrap">
            Bersih Kos &amp; Kontrakan
          </p>
        )}
      </div>
    </div>
  );
}
