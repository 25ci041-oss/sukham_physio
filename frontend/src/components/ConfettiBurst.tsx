import React from 'react';
import { motion } from 'framer-motion';

const CONFETTI_COLORS = ['#0D9488', '#14B8A6', '#E07A38', '#F59342', '#10B981', '#2DD4BF'];

export const ConfettiBurst: React.FC = () => {
  const pieces = Array.from({ length: 24 }, (_, i) => {
    const angle = (i / 24) * Math.PI * 2;
    const distance = 65 + (i % 4) * 28;
    return {
      id: i,
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance - 12,
      rotate: (i * 47) % 360,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 6 + (i % 3) * 2
    };
  });

  return (
    <div className="pointer-events-none relative flex h-24 w-24 items-center justify-center">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
          animate={{ x: p.x, y: p.y, scale: [1, 1, 0], opacity: [1, 1, 0], rotate: p.rotate }}
          transition={{ duration: 1.15, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            width: p.size,
            height: p.size,
            borderRadius: p.id % 2 === 0 ? '9999px' : '2px',
            backgroundColor: p.color
          }}
        />
      ))}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 text-white shadow-glow"
      >
        <svg viewBox="0 0 24 24" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="3">
          <motion.path
            d="M5 13l4 4L19 7"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={26}
            initial={{ strokeDashoffset: 26 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: 0.45, delay: 0.15 }}
          />
        </svg>
      </motion.div>
    </div>
  );
};
