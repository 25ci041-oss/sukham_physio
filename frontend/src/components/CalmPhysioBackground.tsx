import React from 'react';
import { motion } from 'framer-motion';

export const CalmPhysioBackground: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {/* Base serene healing gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#F2FBF8] via-[#F9FCFB] to-[#FFF7EE] dark:from-[#071316] dark:via-[#0B181B] dark:to-[#121D1B]" />

      {/* Breathing calm teal healing aura (top-left) */}
      <motion.div
        animate={{
          scale: [1, 1.12, 1],
          opacity: [0.45, 0.65, 0.45],
          x: [0, 18, 0],
          y: [0, 12, 0]
        }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -left-28 -top-28 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-teal-200/55 via-emerald-100/45 to-transparent blur-3xl dark:from-teal-800/30 dark:via-emerald-900/20"
      />

      {/* Warm sandalwood / sunlight comfort aura (top-right) */}
      <motion.div
        animate={{
          scale: [1.05, 0.96, 1.05],
          opacity: [0.35, 0.55, 0.35],
          x: [0, -20, 0],
          y: [0, 16, 0]
        }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -right-24 top-12 h-[380px] w-[380px] rounded-full bg-gradient-to-bl from-sandal-200/55 via-amber-100/40 to-transparent blur-3xl dark:from-sandal-700/20 dark:via-amber-900/15"
      />

      {/* Gentle bottom-center breath orb */}
      <motion.div
        animate={{
          scale: [0.95, 1.08, 0.95],
          opacity: [0.3, 0.5, 0.3]
        }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-32 left-1/3 h-[440px] w-[440px] rounded-full bg-gradient-to-tr from-teal-100/60 via-cyan-100/40 to-transparent blur-3xl dark:from-teal-900/25 dark:via-cyan-950/20"
      />

      {/* Subtle flowing physiotherapy spine/wave ribbons */}
      <svg
        className="absolute bottom-0 left-0 w-full opacity-35 dark:opacity-15"
        viewBox="0 0 1440 220"
        fill="none"
        preserveAspectRatio="none"
      >
        <motion.path
          d="M0 140 C 320 60, 620 210, 960 120 C 1180 65, 1340 130, 1440 100 L1440 220 L0 220 Z"
          fill="url(#calmWave1)"
          animate={{
            d: [
              'M0 140 C 320 60, 620 210, 960 120 C 1180 65, 1340 130, 1440 100 L1440 220 L0 220 Z',
              'M0 120 C 360 175, 680 75, 990 145 C 1210 190, 1340 90, 1440 125 L1440 220 L0 220 Z',
              'M0 140 C 320 60, 620 210, 960 120 C 1180 65, 1340 130, 1440 100 L1440 220 L0 220 Z'
            ]
          }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        />
        <defs>
          <linearGradient id="calmWave1" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="#99F6E4" stopOpacity="0.45" />
            <stop offset="0.5" stopColor="#CCFBF1" stopOpacity="0.35" />
            <stop offset="1" stopColor="#FDD7B0" stopOpacity="0.4" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};
