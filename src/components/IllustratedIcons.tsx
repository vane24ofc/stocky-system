import React from 'react';

interface IconProps {
  className?: string;
}

export const IllusDashboard: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="dashBg" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#DDD6FE" />
        <stop offset="1" stopColor="#8B5CF6" />
      </linearGradient>
    </defs>
    <rect x="3" y="4" width="12" height="11" rx="3" fill="url(#dashBg)" />
    <rect x="17" y="4" width="12" height="7" rx="2.5" fill="#C4B5FD" />
    <rect x="17" y="13" width="12" height="15" rx="3" fill="#7C3AED" />
    <rect x="3" y="17" width="12" height="11" rx="3" fill="#A78BFA" />
    <path d="M20 22L22.5 19.5L24.5 21L27 17.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IllusPos: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="6" width="24" height="17" rx="3.5" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="1.5" />
    <rect x="7" y="9" width="18" height="8" rx="1.5" fill="#6D28D9" />
    <path d="M9.5 13H16.5" stroke="#A7F3D0" strokeWidth="1.8" strokeLinecap="round" />
    <rect x="6" y="23" width="20" height="5" rx="2" fill="#8B5CF6" />
    <circle cx="22.5" cy="13" r="1.5" fill="#FDE68A" />
    <rect x="9" y="24.5" width="7" height="2" rx="1" fill="#EDE9FE" />
  </svg>
);

export const IllusInventory: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M16 3L27 9.2V21.8L16 28L5 21.8V9.2L16 3Z" fill="#DDD6FE" />
    <path d="M16 3L27 9.2L16 15.5L5 9.2L16 3Z" fill="#A78BFA" />
    <path d="M16 15.5L27 9.2V21.8L16 28V15.5Z" fill="#7C3AED" />
    <path d="M10.5 6.1L21.5 12.3" stroke="#EDE9FE" strokeWidth="1.8" strokeLinecap="round" />
    <rect x="7.5" y="16" width="5" height="3.5" rx="1" fill="#FDE68A" />
  </svg>
);

export const IllusAlerts: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M14.3 5.2C15.05 3.9 16.95 3.9 17.7 5.2L27.6 22.4C28.35 23.7 27.4 25.3 25.9 25.3H6.1C4.6 25.3 3.65 23.7 4.4 22.4L14.3 5.2Z" fill="#FDE68A" stroke="#D97706" strokeWidth="1.5" />
    <path d="M16 11V17" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="16" cy="21" r="1.4" fill="#DC2626" />
  </svg>
);

export const IllusArduino: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="6" y="6" width="20" height="20" rx="3.5" fill="#5B21B6" />
    <rect x="10" y="10" width="12" height="12" rx="2" fill="#A78BFA" />
    <circle cx="16" cy="16" r="2.8" fill="#34D399" />
    <path d="M11 3V6M16 3V6M21 3V6M11 26V29M16 26V29M21 26V29M3 11H6M3 16H6M3 21H6M26 11H29M26 16H29M26 21H29" stroke="#8B5CF6" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const IllusOrders: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="3" y="8" width="17" height="14" rx="2.5" fill="#8B5CF6" />
    <path d="M20 12H25.5L29 16.5V22H20V12Z" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="1.4" strokeLinejoin="round" />
    <rect x="22" y="14.5" width="4" height="3" rx="0.8" fill="#6D28D9" />
    <circle cx="9.5" cy="23.5" r="3" fill="#1F2937" stroke="#DDD6FE" strokeWidth="1.4" />
    <circle cx="24" cy="23.5" r="3" fill="#1F2937" stroke="#DDD6FE" strokeWidth="1.4" />
    <path d="M7 13H14" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IllusClients: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <circle cx="13" cy="11" r="4.5" fill="#A78BFA" />
    <path d="M5 24.5C5 20.5 8.5 18 13 18C17.5 18 21 20.5 21 24.5V26H5V24.5Z" fill="#7C3AED" />
    <circle cx="22.5" cy="12.5" r="3.3" fill="#DDD6FE" />
    <path d="M19.5 25.5H27.5V24C27.5 21 25.3 19 22.3 19C21 19 19.9 19.4 19 20" fill="#C4B5FD" />
  </svg>
);

export const IllusReports: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="24" height="24" rx="4" fill="#EDE9FE" />
    <rect x="8" y="17" width="4" height="7" rx="1.2" fill="#A78BFA" />
    <rect x="14" y="12" width="4" height="12" rx="1.2" fill="#7C3AED" />
    <rect x="20" y="8" width="4" height="16" rx="1.2" fill="#5B21B6" />
    <path d="M8 12L14 8.5L22 6.5" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IllusSecurity: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M16 3L26 7V15.2C26 21.6 21.7 26.8 16 29C10.3 26.8 6 21.6 6 15.2V7L16 3Z" fill="#7C3AED" />
    <path d="M16 5.5L23.5 8.5V15C23.5 20 20.2 24.3 16 26.2V5.5Z" fill="#A78BFA" fillOpacity="0.45" />
    <path d="M12.2 16L15 18.8L20.5 13" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IllusRoadmapDian: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <rect x="6" y="4" width="20" height="28" rx="3.5" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="1.5" />
    <path d="M11 11H21M11 16H21M11 21H17" stroke="#6D28D9" strokeWidth="2" strokeLinecap="round" />
    <circle cx="26" cy="25" r="6.5" fill="#7C3AED" />
    <path d="M23.5 25L25.2 26.7L28.7 23.2" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IllusRoadmapRfid: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="9" width="26" height="18" rx="4" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="1.5" />
    <rect x="9" y="14" width="7" height="8" rx="1.5" fill="#7C3AED" />
    <path d="M20 15.5C21.5 17 21.5 19 20 20.5M23.5 13C26.2 15.8 26.2 20.2 23.5 23" stroke="#5B21B6" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IllusRoadmapMobile: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <rect x="10" y="3" width="16" height="30" rx="3.5" fill="#5B21B6" />
    <rect x="12" y="6" width="12" height="21" rx="1.8" fill="#EDE9FE" />
    <rect x="14" y="10" width="8" height="8" rx="1.5" fill="#8B5CF6" />
    <circle cx="18" cy="30" r="1.4" fill="#DDD6FE" />
  </svg>
);

export const IllusRoadmapScale: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="16" width="26" height="14" rx="3" fill="#7C3AED" />
    <rect x="8" y="8" width="20" height="4" rx="2" fill="#C4B5FD" />
    <path d="M18 12V16" stroke="#DDD6FE" strokeWidth="2.5" />
    <rect x="11" y="20" width="14" height="6" rx="1.5" fill="#EDE9FE" />
    <path d="M14 23H20" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
