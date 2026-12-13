import React from 'react';
import { motion } from 'framer-motion';

const PETALS_AND_STARS = [
  { x: -115, y: -65, delay: 0.05, color: '#F59342', shape: 'star' },
  { x: 118, y: -58, delay: 0.1, color: '#14B8A6', shape: 'petal' },
  { x: -130, y: 12, delay: 0.14, color: '#10B981', shape: 'petal' },
  { x: 132, y: 18, delay: 0.18, color: '#FBBF24', shape: 'star' },
  { x: -86, y: 74, delay: 0.2, color: '#2DD4BF', shape: 'star' },
  { x: 88, y: 72, delay: 0.22, color: '#E07A38', shape: 'petal' },
  { x: -45, y: -96, delay: 0.12, color: '#34D399', shape: 'petal' },
  { x: 52, y: -94, delay: 0.16, color: '#F59342', shape: 'star' },
  { x: 0, y: -112, delay: 0.08, color: '#0D9488', shape: 'star' },
  { x: -102, y: -25, delay: 0.24, color: '#FCD34D', shape: 'petal' },
  { x: 104, y: -20, delay: 0.26, color: '#5EEAD4', shape: 'petal' },
  { x: 0, y: 92, delay: 0.28, color: '#10B981', shape: 'star' }
];

export const AnimeCelebration: React.FC = () => {
  return (
    <div className="relative mx-auto flex h-44 w-64 items-center justify-center select-none">
      {/* Radiant anime aura rings */}
      <motion.div
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: [0.85, 1.25, 0.85], opacity: [0.5, 0.15, 0.5] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute h-36 w-36 rounded-full bg-gradient-to-tr from-teal-300/60 via-emerald-200/50 to-sandal-200/60 blur-md"
      />
      <motion.div
        initial={{ scale: 0.4, opacity: 0.9 }}
        animate={{ scale: [1, 1.55], opacity: [0.65, 0] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
        className="absolute h-28 w-28 rounded-full border-2 border-emerald-400/70"
      />

      {/* Bursting anime sakura petals & sparkles */}
      {PETALS_AND_STARS.map((item, idx) => (
        <motion.div
          key={idx}
          initial={{ x: 0, y: 0, scale: 0, opacity: 0, rotate: 0 }}
          animate={{
            x: [0, item.x * 0.85, item.x],
            y: [0, item.y * 0.85, item.y + 8],
            scale: [0, 1.15, 0.9, 1],
            opacity: [0, 1, 1, 0.85],
            rotate: [0, idx % 2 === 0 ? 180 : -180]
          }}
          transition={{
            duration: 1.4,
            delay: item.delay,
            ease: 'easeOut'
          }}
          className="absolute"
        >
          <motion.div
            animate={{ y: [-3, 4, -3], rotate: [0, 14, -14, 0] }}
            transition={{ duration: 2.6 + (idx % 3) * 0.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            {item.shape === 'star' ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill={item.color}>
                <path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2Z" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill={item.color}>
                <path d="M12 2C16 6 20 11 16 18C13 21 11 21 8 18C4 11 8 6 12 2Z" />
              </svg>
            )}
          </motion.div>
        </motion.div>
      ))}

      {/* Cute Anime Healing Spirit / Happy Physio Mascot + Checkmark Shield */}
      <motion.div
        initial={{ scale: 0, y: 24, rotate: -8 }}
        animate={{ scale: 1, y: 0, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 15 }}
        className="relative z-10"
      >
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <svg width="132" height="132" viewBox="0 0 140 140" fill="none" aria-label="Celebration mascot">
            {/* Soft shadow */}
            <ellipse cx="70" cy="126" rx="34" ry="6" fill="#0F766E" fillOpacity="0.16" />

            {/* Leaf sprout on top (healing spirit vibe) */}
            <motion.path
              d="M70 30 C70 16, 86 10, 94 18 C90 28, 78 32, 70 30 Z"
              fill="#10B981"
              animate={{ rotate: [-4, 6, -4] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              style={{ originX: '70px', originY: '30px' }}
            />
            <path d="M70 30 C66 18, 54 14, 48 20 C52 28, 62 32, 70 30 Z" fill="#34D399" />

            {/* Chibi round healing body */}
            <circle cx="70" cy="74" r="44" fill="url(#mascotGrad)" stroke="#FFFFFF" strokeWidth="4" />

            {/* Rosy anime cheeks */}
            <ellipse cx="47" cy="80" rx="6.5" ry="3.8" fill="#FB923C" fillOpacity="0.65" />
            <ellipse cx="93" cy="80" rx="6.5" ry="3.8" fill="#FB923C" fillOpacity="0.65" />

            {/* Joyful curved anime eyes (^ ^) */}
            <path d="M47 68 Q53 60 59 68" stroke="#0F4C46" strokeWidth="3.8" strokeLinecap="round" fill="none" />
            <path d="M81 68 Q87 60 93 68" stroke="#0F4C46" strokeWidth="3.8" strokeLinecap="round" fill="none" />

            {/* Cute happy smile */}
            <path d="M62 79 Q70 89 78 79" stroke="#0F4C46" strokeWidth="3.5" strokeLinecap="round" fill="none" />

            {/* Raised cheering arms */}
            <motion.path
              d="M31 74 Q16 56 26 44"
              stroke="#0D9488"
              strokeWidth="8"
              strokeLinecap="round"
              animate={{ rotate: [0, -10, 0] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              style={{ originX: '31px', originY: '74px' }}
            />
            <motion.path
              d="M109 74 Q124 56 114 44"
              stroke="#0D9488"
              strokeWidth="8"
              strokeLinecap="round"
              animate={{ rotate: [0, 10, 0] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              style={{ originX: '109px', originY: '74px' }}
            />

            {/* Floating Green Checkmark Badge on Mascot */}
            <g transform="translate(88, 86)">
              <circle cx="18" cy="18" r="18" fill="#10B981" stroke="#FFFFFF" strokeWidth="3.5" />
              <motion.path
                d="M10 18 L16 24 L27 12"
                stroke="#FFFFFF"
                strokeWidth="3.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={30}
                initial={{ strokeDashoffset: 30 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.5, delay: 0.35 }}
              />
            </g>

            <defs>
              <linearGradient id="mascotGrad" x1="30" y1="30" x2="110" y2="118" gradientUnits="userSpaceOnUse">
                <stop stopColor="#CCFBF1" />
                <stop offset="0.6" stopColor="#99F6E4" />
                <stop offset="1" stopColor="#5EEAD4" />
              </linearGradient>
            </defs>
          </svg>
        </motion.div>
      </motion.div>
    </div>
  );
};
