import { motion } from 'motion/react';

interface StepArtworkProps {
  stepId: 'choose-package' | 'schedule-privacy' | 'verify-confirm';
}

export function StepArtwork({ stepId }: StepArtworkProps) {
  if (stepId === 'schedule-privacy') {
    // Langkah 02: Atur Jadwal & Zona Privat (Amber-Orange APJB Logo-style Badge)
    return (
      <motion.div
        whileHover={{ scale: 1.08, y: -2 }}
        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
        className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 p-3 flex items-center justify-center shadow-md"
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          {/* Calendar Card */}
          <motion.g
            animate={{ y: [0, -1.6, 0] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <rect
              x="10"
              y="16"
              width="34"
              height="34"
              rx="6"
              fill="#FFFFFF"
              fillOpacity="0.96"
            />
            {/* Calendar top header */}
            <path
              d="M10 22C10 18.6863 12.6863 16 16 16H38C41.3137 16 44 18.6863 44 22V25H10V22Z"
              fill="#FEF3C7"
            />
            {/* Calendar rings */}
            <rect x="17" y="12" width="3.5" height="7" rx="1.75" fill="#FDE68A" />
            <rect x="33.5" y="12" width="3.5" height="7" rx="1.75" fill="#FDE68A" />
            {/* Schedule grid squares */}
            <rect x="15" y="29" width="6" height="5" rx="1.5" fill="#FDE68A" />
            <rect x="24" y="29" width="6" height="5" rx="1.5" fill="#F59E0B" />
            <rect x="33" y="29" width="6" height="5" rx="1.5" fill="#FDE68A" />
            <rect x="15" y="38" width="6" height="5" rx="1.5" fill="#FDE68A" />
            <rect x="24" y="38" width="6" height="5" rx="1.5" fill="#FDE68A" />
          </motion.g>

          {/* Private Zone Padlock Overlay gently swaying/popping */}
          <motion.g
            animate={{ scale: [0.96, 1.05, 0.96], y: [0, -1.5, 0] }}
            transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '46px 43px' }}
          >
            {/* Lock Shackle */}
            <path
              d="M40 36V32.5C40 29.4624 42.4624 27 45.5 27C48.5376 27 51 29.4624 51 32.5V36"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Lock Body */}
            <rect
              x="36.5"
              y="35.5"
              width="18"
              height="16"
              rx="4.5"
              fill="#0F766E"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            {/* Keyhole */}
            <circle cx="45.5" cy="42.5" r="2.2" fill="#FEF08A" />
            <path
              d="M45.5 44.2V47.2"
              stroke="#FEF08A"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </motion.g>

          {/* APJB-style star sparkle */}
          <motion.path
            d="M52 10L53.4 13.8L57.2 15.2L53.4 16.6L52 20.4L50.6 16.6L46.8 15.2L50.6 13.8L52 10Z"
            fill="#FEF08A"
            animate={{ scale: [0.85, 1.18, 0.85], opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '52px 15.2px' }}
          />
        </svg>
      </motion.div>
    );
  }

  if (stepId === 'verify-confirm') {
    // Langkah 03: Cek Petugas & Konfirmasi (Sky-Cyan-Indigo APJB Logo-style Badge)
    return (
      <motion.div
        whileHover={{ scale: 1.08, y: -2 }}
        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
        className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-sky-600 via-cyan-600 to-indigo-600 p-3 flex items-center justify-center shadow-md"
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          {/* Verified KTP ID Card gently floating */}
          <motion.g
            animate={{ y: [0, -1.8, 0] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <rect
              x="9"
              y="18"
              width="40"
              height="28"
              rx="5"
              fill="#FFFFFF"
              fillOpacity="0.96"
            />
            {/* KTP header bar */}
            <path
              d="M9 23C9 20.2386 11.2386 18 14 18H44C46.7614 18 49 20.2386 49 23V25H9V23Z"
              fill="#BAE6FD"
            />
            {/* Photo frame & silhouette inside KTP */}
            <rect x="13" y="28" width="11" height="13" rx="2.5" fill="#0284C7" />
            <circle cx="18.5" cy="32.5" r="2.3" fill="#E0F2FE" />
            <path
              d="M14.8 39C15.2 36.8 16.7 35.8 18.5 35.8C20.3 35.8 21.8 36.8 22.2 39"
              stroke="#E0F2FE"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            {/* KTP info lines */}
            <rect x="27.5" y="29" width="16" height="3" rx="1.5" fill="#0369A1" />
            <rect x="27.5" y="34.5" width="12" height="2.6" rx="1.3" fill="#7DD3FC" />
            <rect x="27.5" y="39.5" width="9" height="2.6" rx="1.3" fill="#BAE6FD" />
          </motion.g>

          {/* Shield / Checkmark Confirmation Seal pulsing gently */}
          <motion.g
            animate={{ scale: [0.95, 1.07, 0.95] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '46px 44px' }}
          >
            <circle
              cx="46"
              cy="44"
              r="11"
              fill="#0D9488"
              stroke="#FFFFFF"
              strokeWidth="2.2"
            />
            <path
              d="M41.3 44.3L44.5 47.5L51 41"
              stroke="#FFFFFF"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.g>

          {/* APJB-style star shine & bubble */}
          <motion.path
            d="M14 9L15.4 12.6L19 14L15.4 15.4L14 19L12.6 15.4L9 14L12.6 12.6L14 9Z"
            fill="#FEF08A"
            animate={{ scale: [0.85, 1.18, 0.85], opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '14px 14px' }}
          />
          <motion.circle
            cx="52"
            cy="14"
            r="2.4"
            fill="#BAE6FD"
            animate={{ y: [0, -3, 0], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>
      </motion.div>
    );
  }

  // Default: 'choose-package' — Langkah 01: Pilih Paket & Lihat Harga (Teal-Sky APJB Logo-style Badge)
  return (
    <motion.div
      whileHover={{ scale: 1.08, y: -2 }}
      transition={{ type: 'spring', stiffness: 360, damping: 20 }}
      className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-teal-600 via-teal-700 to-sky-600 p-3 flex items-center justify-center shadow-md"
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        {/* Package Checklist Card floating softly */}
        <motion.g
          animate={{ y: [0, -1.8, 0] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect
            x="10"
            y="14"
            width="34"
            height="38"
            rx="5.5"
            fill="#FFFFFF"
            fillOpacity="0.96"
          />
          {/* Item 1 checked */}
          <rect x="14.5" y="20" width="7" height="7" rx="2" fill="#0D9488" />
          <path
            d="M16.2 23.5L17.5 24.8L19.8 22.2"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="24" y="22" width="15" height="3" rx="1.5" fill="#0F766E" />

          {/* Item 2 checked */}
          <rect x="14.5" y="30" width="7" height="7" rx="2" fill="#38BDF8" />
          <path
            d="M16.2 33.5L17.5 34.8L19.8 32.2"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="24" y="32" width="13" height="3" rx="1.5" fill="#5EEAD4" />

          {/* Item 3 outline */}
          <rect x="14.5" y="40" width="7" height="7" rx="2" fill="#CCFBF1" />
          <rect x="24" y="42" width="11" height="3" rx="1.5" fill="#99F6E4" />
        </motion.g>

        {/* Transparent Rupiah Price Tag gently swinging */}
        <motion.g
          animate={{ rotate: [-6, 6, -6], y: [0, -1.5, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '45px 38px' }}
        >
          <circle
            cx="45"
            cy="42"
            r="11.5"
            fill="#F59E0B"
            stroke="#FFFFFF"
            strokeWidth="2.2"
          />
          <text
            x="45"
            y="46"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="11"
            fontWeight="800"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            Rp
          </text>
        </motion.g>

        {/* APJB-style star shine & droplets */}
        <motion.path
          d="M50 10L51.5 14L55.5 15.5L51.5 17L50 21L48.5 17L44.5 15.5L48.5 14L50 10Z"
          fill="#FEF08A"
          animate={{ scale: [0.85, 1.18, 0.85], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '50px 15.5px' }}
        />
        <motion.circle
          cx="14"
          cy="10"
          r="2.2"
          fill="#BAE6FD"
          animate={{ y: [0, -2.5, 0], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    </motion.div>
  );
}
