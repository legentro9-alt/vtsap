import React from 'react';
import { Clock } from 'lucide-react';
import type { MessageStatus } from '../../types/chat';
import { getAvatarColor, getInitials } from '../../utils/formatters';

export const KairoLogo: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 40 40" fill="none" className={className}>
    <rect width="40" height="40" rx="12" fill="url(#kairo_grad)" />
    <path
      d="M11 15.5C11 12.4624 13.4624 10 16.5 10H23.5C26.5376 10 29 12.4624 29 15.5V21.5C29 24.5376 26.5376 27 23.5 27H17.8L12.6 30.8C11.95 31.28 11 30.82 11 30.01V15.5Z"
      fill="#FFFFFF"
    />
    <circle cx="16.5" cy="18.5" r="1.5" fill="#4f46e5" />
    <circle cx="20" cy="18.5" r="1.5" fill="#4f46e5" />
    <circle cx="23.5" cy="18.5" r="1.5" fill="#4f46e5" />
    <defs>
      <linearGradient id="kairo_grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
        <stop stopColor="#6366f1" />
        <stop offset="1" stopColor="#4338ca" />
      </linearGradient>
    </defs>
  </svg>
);

export const WhatsAppLogo = KairoLogo;

export const MessageTickIcon: React.FC<{ status: MessageStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  if (status === 'sending') {
    return <Clock className={`w-3.5 h-3.5 text-[var(--wa-text-secondary)] ${className}`} />;
  }

  if (status === 'sent') {
    return (
      <svg viewBox="0 0 16 11" width="16" height="11" className={`shrink-0 ${className}`}>
        <path
          fill="currentColor"
          className="text-[var(--wa-text-secondary)]"
          d="M11.071.653a.457.457 0 0 0-.304-.102.493.493 0 0 0-.381.178l-6.19 7.636-2.405-2.272a.463.463 0 0 0-.336-.146.47.47 0 0 0-.343.146l-.311.31a.445.445 0 0 0-.14.337c0 .136.047.25.14.343l2.996 2.996a.724.724 0 0 0 .501.203.697.697 0 0 0 .546-.266l6.672-8.417a.497.497 0 0 0 .108-.299.441.441 0 0 0-.19-.374l-.363-.273z"
        />
      </svg>
    );
  }

  const isRead = status === 'read';
  return (
    <svg viewBox="0 0 16 11" width="16" height="11" className={`shrink-0 ${className}`}>
      <path
        fill={isRead ? '#38bdf8' : 'currentColor'}
        className={isRead ? '' : 'text-[var(--wa-text-secondary)]'}
        d="M11.071.653a.457.457 0 0 0-.304-.102.493.493 0 0 0-.381.178l-6.19 7.636-2.405-2.272a.463.463 0 0 0-.336-.146.47.47 0 0 0-.343.146l-.311.31a.445.445 0 0 0-.14.337c0 .136.047.25.14.343l2.996 2.996a.724.724 0 0 0 .501.203.697.697 0 0 0 .546-.266l6.672-8.417a.497.497 0 0 0 .108-.299.441.441 0 0 0-.19-.374l-.363-.273zm3.672 0a.457.457 0 0 0-.304-.102.493.493 0 0 0-.381.178l-6.19 7.636-1.2-1.134-.65.816 1.542 1.542a.724.724 0 0 0 .501.203.697.697 0 0 0 .546-.266l6.672-8.417a.497.497 0 0 0 .108-.299.441.441 0 0 0-.19-.374l-.454-.273z"
      />
    </svg>
  );
};

export const BubbleTailOut: React.FC = () => (
  <svg
    viewBox="0 0 8 13"
    width="8"
    height="13"
    className="absolute -right-[7px] top-0 text-[var(--wa-bg-outgoing)] pointer-events-none"
  >
    <path
      opacity="0.13"
      fill="#000000"
      d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z"
    />
    <path
      fill="currentColor"
      d="M5.188 0H0v11.193l6.467-8.625C7.526 1.156 6.958 0 5.188 0z"
    />
  </svg>
);

export const BubbleTailIn: React.FC = () => (
  <svg
    viewBox="0 0 8 13"
    width="8"
    height="13"
    className="absolute -left-[7px] top-0 text-[var(--wa-bg-incoming)] pointer-events-none"
  >
    <path
      opacity="0.13"
      fill="#000000"
      d="M1.533 3.568L8 12.193V1H2.812C1.042 1 .474 2.156 1.533 3.568z"
    />
    <path
      fill="currentColor"
      d="M1.533 2.568L8 11.193V0H2.812C1.042 0 .474 1.156 1.533 2.568z"
    />
  </svg>
);

export const KairoDoodleOverlay: React.FC<{ visible?: boolean }> = ({ visible = true }) => {
  if (!visible) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0"
      style={{
        opacity: 'var(--wa-doodle-opacity)',
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='120' height='120' viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%238696a0' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='22' cy='22' r='8'/%3E%3Cpath d='M19 20h0m6 0h0m-5 4c1.2 1.2 3.8 1.2 5 0'/%3E%3Cpath d='M75 18l10-3-3 10-7-7z'/%3E%3Crect x='90' y='45' width='16' height='12' rx='3'/%3E%3Cpath d='M94 57l-3 4v-4'/%3E%3Cpath d='M20 75c0-4 6-4 6 0 0 3-6 7-6 7s-6-4-6-7c0-4 6-4 6 0z'/%3E%3Ccircle cx='60' cy='62' r='7'/%3E%3Cpath d='M60 55v-3m0 20v-3m7-7h3m-20 0h3'/%3E%3Cpath d='M45 96l5-9 5 9h-10z'/%3E%3Cpath d='M92 92a7 7 0 1 1-7 7'/%3E%3C/g%3E%3C/svg%3E")`,
        backgroundSize: '180px 180px',
      }}
    />
  );
};

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  isOnline?: boolean;
  colorSeed?: string;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-20 h-20 text-2xl',
  '2xl': 'w-32 h-32 text-4xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  isOnline = false,
  colorSeed,
  className = '',
}) => {
  const bg = getAvatarColor(colorSeed || name);
  const initials = getInitials(name);

  return (
    <div className={`relative inline-flex shrink-0 select-none ${className}`}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={`${SIZE_MAP[size]} rounded-full object-cover bg-black/10`}
        />
      ) : (
        <div
          className={`${SIZE_MAP[size]} rounded-full flex items-center justify-center font-semibold text-white shadow-inner`}
          style={{ backgroundColor: bg }}
        >
          {initials}
        </div>
      )}
      {isOnline && (
        <span
          className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#25d366] ring-2 ring-[var(--wa-bg-panel)]"
          title="Online"
        />
      )}
    </div>
  );
};
