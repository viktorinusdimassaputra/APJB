import { motion } from 'motion/react';

interface PackageArtworkProps {
  packageId: string;
  isSelected: boolean;
}

export function PackageArtwork({ packageId, isSelected }: PackageArtworkProps) {
  if (packageId === 'rapi-rapi') {
    return (
      <motion.div
        animate={
          isSelected
            ? { scale: 1.08, y: -3, rotate: 0 }
            : { scale: 1, y: 0, rotate: 0 }
        }
        whileHover={{ scale: 1.08, y: -2 }}
        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
        className={`relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 p-3 flex items-center justify-center shadow-md transition-shadow ${
          isSelected ? 'ring-4 ring-amber-300/70 shadow-lg' : ''
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          {/* Neat folded clothes / basket stack gently bobbing */}
          <motion.g
            animate={{ y: [0, -1.8, 0] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            {/* Bed / Tidy surface base */}
            <rect
              x="10"
              y="34"
              width="44"
              height="16"
              rx="4"
              fill="#FFFFFF"
              fillOpacity="0.95"
            />
            {/* Cozy blanket fold */}
            <path
              d="M10 38H54V46C54 48.2091 52.2091 50 50 50H14C11.7909 50 10 48.2091 10 46V38Z"
              fill="#FEF3C7"
            />
            {/* Pillows neatly arranged */}
            <rect
              x="14"
              y="26"
              width="16"
              height="10"
              rx="3.5"
              fill="#FFFFFF"
            />
            <rect
              x="34"
              y="26"
              width="16"
              height="10"
              rx="3.5"
              fill="#FDE68A"
            />
            {/* Tidy folded organizer basket accent */}
            <path
              d="M22 41H42"
              stroke="#D97706"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </motion.g>

          {/* Twinkling APJB-style star shine */}
          <motion.path
            d="M15 11L16.8 15.8L21.5 17.5L16.8 19.2L15 24L13.2 19.2L8.5 17.5L13.2 15.8L15 11Z"
            fill="#FEF08A"
            animate={{ scale: [0.85, 1.15, 0.85], opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '15px 17.5px' }}
          />
          <motion.path
            d="M50 10L51.2 13.3L54.5 14.5L51.2 15.7L50 19L48.8 15.7L45.5 14.5L48.8 13.3L50 10Z"
            fill="#FFFFFF"
            animate={{ scale: [1.1, 0.8, 1.1], opacity: [0.65, 1, 0.65] }}
            transition={{
              duration: 2.4,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 0.4,
            }}
            style={{ transformOrigin: '50px 14.5px' }}
          />
          <motion.circle
            cx="32"
            cy="15"
            r="2"
            fill="#FDE68A"
            animate={{ y: [0, -3, 0], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>
      </motion.div>
    );
  }

  if (packageId === 'deep-clean') {
    return (
      <motion.div
        animate={
          isSelected
            ? { scale: 1.08, y: -3, rotate: 0 }
            : { scale: 1, y: 0, rotate: 0 }
        }
        whileHover={{ scale: 1.08, y: -2 }}
        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
        className={`relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-sky-600 via-cyan-600 to-indigo-600 p-3 flex items-center justify-center shadow-md transition-shadow ${
          isSelected ? 'ring-4 ring-sky-300/75 shadow-lg' : ''
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          {/* Spray Bottle (matching APJB Logo craft) */}
          <motion.g
            animate={{ rotate: [-3, 3, -3] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '24px 42px' }}
          >
            <path
              d="M18 30C18 28.3431 19.3431 27 21 27H29C30.6569 27 32 28.3431 32 30L34 50C34.15 51.6 32.9 53 31.3 53H18.7C17.1 53 15.85 51.6 16 50L18 30Z"
              fill="#FFFFFF"
              fillOpacity="0.95"
            />
            <path
              d="M17.5 39H32.5L33.5 49.5C33.6 50.6 32.7 51.5 31.6 51.5H18.4C17.3 51.5 16.4 50.6 16.5 49.5L17.5 39Z"
              fill="#38BDF8"
            />
            <rect x="22" y="22" width="6" height="5" rx="1" fill="#0E7490" />
            <path
              d="M19 19H31C32.1 19 33 19.9 33 21V22H19V19Z"
              fill="#E0F2FE"
            />
            <path
              d="M30 22.5L34 25.5"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </motion.g>

          {/* Scrubbing Sponge gliding smoothly */}
          <motion.g
            animate={{ x: [-1.5, 2, -1.5], y: [0, -1.5, 0] }}
            transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
          >
            <rect
              x="34"
              y="36"
              width="20"
              height="14"
              rx="4"
              fill="#FDE047"
            />
            <rect
              x="34"
              y="44"
              width="20"
              height="6"
              rx="2.5"
              fill="#0284C7"
            />
            <circle cx="40" cy="40" r="1.2" fill="#CA8A04" />
            <circle cx="46" cy="39" r="1.1" fill="#CA8A04" />
            <circle cx="49" cy="41.5" r="1" fill="#CA8A04" />
          </motion.g>

          {/* Rising soap bubbles & diamond sparkle */}
          <motion.circle
            cx="44"
            cy="24"
            r="3.8"
            fill="#E0F2FE"
            fillOpacity="0.9"
            animate={{ y: [2, -4, 2], scale: [0.9, 1.12, 0.9] }}
            transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.circle
            cx="52"
            cy="17"
            r="2.4"
            fill="#BAE6FD"
            animate={{ y: [1, -4, 1], opacity: [0.6, 1, 0.6] }}
            transition={{
              duration: 2.0,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 0.4,
            }}
          />
          <motion.path
            d="M14 11L15.5 15L19.5 16.5L15.5 18L14 22L12.5 18L8.5 16.5L12.5 15L14 11Z"
            fill="#FEF08A"
            animate={{ scale: [0.85, 1.18, 0.85], opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '14px 16.5px' }}
          />
        </svg>
      </motion.div>
    );
  }

  // Default: 'sapu-pel' (Distinct Floor Mop + Dustpan & Upright Broom + Gleaming Floor)
  return (
    <motion.div
      animate={
        isSelected
          ? { scale: 1.08, y: -3, rotate: 0 }
          : { scale: 1, y: 0, rotate: 0 }
      }
      whileHover={{ scale: 1.08, y: -2 }}
      transition={{ type: 'spring', stiffness: 360, damping: 20 }}
      className={`relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-600 p-3 flex items-center justify-center shadow-md transition-shadow ${
        isSelected ? 'ring-4 ring-emerald-300/80 shadow-lg' : ''
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        {/* Gleaming Floor Line + Sliding Shimmer */}
        <rect
          x="8"
          y="51"
          width="48"
          height="4"
          rx="2"
          fill="#CCFBF1"
          fillOpacity="0.45"
        />
        <motion.rect
          x="14"
          y="51"
          width="16"
          height="4"
          rx="2"
          fill="#FFFFFF"
          fillOpacity="0.85"
          animate={{ x: [0, 20, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Dustpan (Pengki) & Upright Broom on Left */}
        <motion.g
          animate={{ rotate: [-5, 5, -5] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '20px 46px' }}
        >
          {/* Broom handle */}
          <rect x="17.5" y="13" width="3.8" height="24" rx="1.9" fill="#FFFFFF" />
          {/* Broom collar */}
          <rect x="13" y="34" width="13" height="4" rx="2" fill="#A7F3D0" />
          {/* Broom bristles */}
          <path
            d="M12.5 38H26.5L28.5 48.5C28.7 49.6 27.9 50.5 26.8 50.5H12.2C11.1 50.5 10.3 49.6 10.5 48.5L12.5 38Z"
            fill="#FDE68A"
          />
          <path
            d="M16 40V49M19.5 40V49M23 40V49"
            stroke="#D97706"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </motion.g>

        {/* Flat Floor Mop (Pel Lantai) Gliding Across the Floor */}
        <motion.g
          animate={{ x: [-3.5, 3.5, -3.5], rotate: [-3, 3, -3] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '43px 47px' }}
        >
          {/* Mop Handle */}
          <rect x="41.2" y="10" width="3.6" height="31" rx="1.8" fill="#E0F2FE" />
          {/* Handle Grip */}
          <rect x="40.5" y="10" width="5" height="7" rx="2.5" fill="#0F766E" />
          {/* Swivel Joint */}
          <rect x="39.5" y="39" width="7" height="4.5" rx="2" fill="#99F6E4" />
          {/* Microfiber Flat Mop Head */}
          <rect
            x="31"
            y="43"
            width="24"
            height="7"
            rx="3.5"
            fill="#FFFFFF"
            fillOpacity="0.96"
          />
          <rect x="33" y="46.5" width="20" height="3.5" rx="1.75" fill="#38BDF8" />
        </motion.g>

        {/* Fresh Mop Water Droplets & Clean Floor Sparkles */}
        <motion.circle
          cx="31"
          cy="25"
          r="2.8"
          fill="#E0F2FE"
          animate={{ y: [2, -3.5, 2], opacity: [0.65, 1, 0.65] }}
          transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.circle
          cx="53"
          cy="29"
          r="2.1"
          fill="#A7F3D0"
          animate={{ y: [1, -3, 1], opacity: [0.6, 1, 0.6] }}
          transition={{
            duration: 1.9,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: 0.4,
          }}
        />
        <motion.path
          d="M52 12L53.4 15.6L57 17L53.4 18.4L52 22L50.6 18.4L47 17L50.6 15.6L52 12Z"
          fill="#FEF08A"
          animate={{ scale: [0.85, 1.18, 0.85], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '52px 17px' }}
        />
      </svg>
    </motion.div>
  );
}
