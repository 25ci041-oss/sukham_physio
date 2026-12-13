import React from 'react';
import { MapPin, Phone, Stethoscope } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { tText } from '../i18n/translations';
import { SukhamLogo } from './SukhamLogo';

export const Footer: React.FC = () => {
  const { clinicInfo, lang } = useApp();

  return (
    <footer className="no-print mt-12 border-t border-teal-100 bg-white/80 py-8 dark:border-teal-900/50 dark:bg-surface-darkCard/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <SukhamLogo />
          <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
            {tText(lang, 'tagline')}
          </p>
        </div>

        <div className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
          <div className="font-semibold text-slate-800 dark:text-slate-100">
            {clinicInfo?.clinicName || 'SUKHAM Physio Care'}
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <span>{clinicInfo?.address || 'Loading clinic address...'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            {clinicInfo?.phone && (
              <a
                href={`tel:${clinicInfo.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 font-medium text-teal-700 hover:underline dark:text-teal-300"
              >
                <Phone className="h-4 w-4" />
                {clinicInfo.phone}
              </a>
            )}
            {clinicInfo?.mapsLink && (
              <a
                href={clinicInfo.mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-sandal-600 hover:underline dark:text-sandal-400"
              >
                <MapPin className="h-4 w-4" />
                {tText(lang, 'viewOnMaps')}
              </a>
            )}
            <Link
              to="/doctor"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-700 dark:text-slate-400 dark:hover:text-teal-300"
            >
              <Stethoscope className="h-3.5 w-3.5" />
              {tText(lang, 'doctorPortal')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
