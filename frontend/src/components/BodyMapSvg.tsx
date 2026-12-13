import React from 'react';
import { motion } from 'framer-motion';
import { BODY_AREAS } from '../i18n/translations';
import { Language } from '../types';

interface BodyMapSvgProps {
  selectedArea: string;
  onSelect: (areaKey: string) => void;
  lang: Language;
}

interface Hotspot {
  key: string;
  cx: number;
  cy: number;
  labelX: number;
  labelY: number;
}

const HOTSPOTS: Hotspot[] = [
  { key: 'Neck', cx: 140, cy: 76, labelX: 205, labelY: 74 },
  { key: 'Shoulder', cx: 100, cy: 105, labelX: 22, labelY: 102 },
  { key: 'Upper Back', cx: 140, cy: 125, labelX: 205, labelY: 122 },
  { key: 'Elbow', cx: 80, cy: 162, labelX: 18, labelY: 162 },
  { key: 'Lower Back', cx: 140, cy: 174, labelX: 205, labelY: 172 },
  { key: 'Wrist', cx: 68, cy: 210, labelX: 18, labelY: 212 },
  { key: 'Hip', cx: 116, cy: 214, labelX: 205, labelY: 214 },
  { key: 'Knee', cx: 118, cy: 294, labelX: 24, labelY: 294 },
  { key: 'Ankle', cx: 120, cy: 368, labelX: 24, labelY: 368 }
];

const AREA_ICONS: Record<string, string> = {
  Neck: '🧣',
  Shoulder: '💪',
  'Upper Back': '🦴',
  'Lower Back': '⚡',
  Elbow: '🦾',
  Wrist: '✋',
  Hip: '🏃',
  Knee: '🦵',
  Ankle: '🦶',
  Other: '✨'
};

export const BodyMapSvg: React.FC<BodyMapSvgProps> = ({ selectedArea, onSelect, lang }) => {
  const getLabel = (key: string) => {
    const item = BODY_AREAS.find((b) => b.key === key);
    if (!item) return key;
    return lang === 'ta' ? item.ta : item.en;
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-full max-w-[320px] rounded-3xl border border-teal-200/80 bg-gradient-to-b from-teal-50/90 via-white to-sandal-50/50 p-3 shadow-inner dark:border-teal-900/60 dark:from-teal-950/50 dark:to-surface-darkCard">
        <svg viewBox="0 0 280 410" className="h-auto w-full select-none" role="img" aria-label="Interactive human body pain map">
          {/* Soft soothing aura behind selected body */}
          <circle cx="140" cy="200" r="115" fill="url(#bodyHalo)" />
          <defs>
            <radialGradient id="bodyHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Calm human silhouette */}
          <g className="fill-teal-100/90 stroke-teal-600/75 dark:fill-teal-900/50 dark:stroke-teal-400/65" strokeWidth="2.2" strokeLinejoin="round">
            <circle cx="140" cy="42" r="24" />
            <rect x="130" y="64" width="20" height="22" rx="6" />
            <path d="M98 92 C98 86 182 86 182 92 L176 206 C174 222 106 222 104 206 Z" />
            <path d="M98 95 L72 158 L62 214 C60 222 72 224 76 216 L88 164 L106 116 Z" />
            <path d="M182 95 L208 158 L218 214 C220 222 208 224 204 216 L192 164 L174 116 Z" />
            <path d="M107 212 L106 294 L110 374 C110 384 128 384 128 374 L132 296 L138 220 Z" />
            <path d="M173 212 L174 294 L170 374 C170 384 152 384 152 374 L148 296 L142 220 Z" />
          </g>

          {/* Gentle spine guide */}
          <line x1="140" y1="88" x2="140" y2="195" stroke="#0D9488" strokeOpacity="0.28" strokeDasharray="4 4" strokeWidth="2" />

          {/* Interactive Hotspots */}
          {HOTSPOTS.map((spot) => {
            const active = selectedArea === spot.key;
            return (
              <g
                key={spot.key}
                onClick={() => onSelect(spot.key)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(spot.key);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-pressed={active}
                aria-label={getLabel(spot.key)}
                className="cursor-pointer outline-none"
              >
                <line
                  x1={spot.cx}
                  y1={spot.cy}
                  x2={spot.labelX > 140 ? spot.labelX - 4 : spot.labelX + 46}
                  y2={spot.labelY}
                  stroke={active ? '#E07A38' : '#0D9488'}
                  strokeOpacity={active ? 0.95 : 0.38}
                  strokeWidth={active ? 2.2 : 1.1}
                  strokeDasharray="2 2"
                />
                {/* Gentle breathing ring even when unselected to invite tapping */}
                <motion.circle
                  cx={spot.cx}
                  cy={spot.cy}
                  r={active ? 22 : 14}
                  fill={active ? '#E07A38' : '#14B8A6'}
                  animate={
                    active
                      ? { scale: [0.85, 1.55], opacity: [0.6, 0] }
                      : { scale: [0.9, 1.25], opacity: [0.22, 0] }
                  }
                  transition={{ repeat: Infinity, duration: active ? 1.3 : 2.6 }}
                />
                <circle
                  cx={spot.cx}
                  cy={spot.cy}
                  r={active ? 12 : 9}
                  fill={active ? '#E07A38' : '#0D9488'}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                <text
                  x={spot.labelX}
                  y={spot.labelY + 4}
                  className={`text-[10.5px] font-bold ${
                    active ? 'fill-sandal-600 dark:fill-sandal-300' : 'fill-slate-600 dark:fill-slate-300'
                  }`}
                >
                  {getLabel(spot.key)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Large visual-icon cards for instant understanding */}
      <div className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-3">
        {BODY_AREAS.map((area) => {
          const isSelected = selectedArea === area.key;
          return (
            <motion.button
              key={area.key}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelect(area.key)}
              className={`flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border px-3 py-2 text-sm font-bold transition ${
                isSelected
                  ? 'border-sandal-500 bg-gradient-to-r from-sandal-500 to-sandal-600 text-white shadow-md ring-2 ring-sandal-200 dark:ring-sandal-900'
                  : 'border-teal-100 bg-white/90 text-slate-700 hover:border-teal-300 hover:bg-teal-50/80 dark:border-teal-900 dark:bg-surface-darkCard dark:text-slate-200 dark:hover:border-teal-700'
              }`}
            >
              <span className="text-lg leading-none" aria-hidden="true">
                {AREA_ICONS[area.key] || '✨'}
              </span>
              <span>{lang === 'ta' ? area.ta : area.en}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
