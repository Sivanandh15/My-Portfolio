import { memo } from 'react';

interface ProjectNeuralAccentProps {
  projectId: string;
  isActive: boolean;
}

/**
 * Small geometric flow diagram matched to each automation's topology.
 * Purely decorative (aria-hidden).
 */
export const ProjectNeuralAccent = memo(function ProjectNeuralAccent({
  projectId,
  isActive,
}: ProjectNeuralAccentProps) {
  const strokeOpacity = isActive ? 0.92 : 0.42;
  const accentColor = 'var(--color-signal, #B8C8C0)';

  if (projectId === 'smart-email-automation') {
    return (
      <svg
        viewBox="0 0 112 44"
        className="h-9 w-24 shrink-0 overflow-visible sm:h-10 sm:w-28"
        aria-hidden="true"
      >
        <g fill="none" strokeLinecap="round" strokeWidth="1.25">
          <path d="M 10 12 L 32 12 L 52 22" stroke="#F9F7F2" strokeOpacity={strokeOpacity * 0.45} />
          <path d="M 10 32 L 32 32 L 52 22" stroke={accentColor} strokeOpacity={strokeOpacity} />
          <path d="M 52 22 L 74 10 L 100 10" stroke="#F9F7F2" strokeOpacity={strokeOpacity * 0.45} />
          <path d="M 52 22 L 100 22" stroke={accentColor} strokeOpacity={strokeOpacity} />
          <path d="M 52 22 L 74 34 L 100 34" stroke="#F9F7F2" strokeOpacity={strokeOpacity * 0.38} />
        </g>
        {isActive && <circle cx="52" cy="22" r="7" fill={accentColor} fillOpacity="0.16" />}
        <circle cx="10" cy="12" r="2.2" fill="#F9F7F2" fillOpacity="0.55" />
        <circle cx="10" cy="32" r="2.3" fill={accentColor} />
        <circle cx="52" cy="22" r="3.2" fill={accentColor} />
        <circle cx="100" cy="10" r="2.3" fill="#F9F7F2" fillOpacity="0.6" />
        <circle cx="100" cy="22" r="2.7" fill={accentColor} />
        <circle cx="100" cy="34" r="2.1" fill="#F9F7F2" fillOpacity="0.45" />
      </svg>
    );
  }

  if (projectId === 'ai-workflow-assistant') {
    return (
      <svg
        viewBox="0 0 112 44"
        className="h-9 w-24 shrink-0 overflow-visible sm:h-10 sm:w-28"
        aria-hidden="true"
      >
        <g fill="none" strokeWidth="1.25" strokeLinecap="round">
          <path d="M 18 10 L 38 10 L 56 22" stroke="#F9F7F2" strokeOpacity={strokeOpacity * 0.45} />
          <path d="M 16 34 L 38 34 L 56 22" stroke={accentColor} strokeOpacity={strokeOpacity} />
          <path d="M 56 22 L 76 10 L 96 10" stroke="#F9F7F2" strokeOpacity={strokeOpacity * 0.45} />
          <path d="M 56 22 L 76 34 L 96 34" stroke={accentColor} strokeOpacity={strokeOpacity} />
          <circle
            cx="56"
            cy="22"
            r="9"
            stroke={accentColor}
            strokeOpacity={strokeOpacity * 0.6}
            strokeDasharray="2 3"
          />
        </g>
        {isActive && <circle cx="56" cy="22" r="6.5" fill={accentColor} fillOpacity="0.16" />}
        <circle cx="18" cy="10" r="2.3" fill="#F9F7F2" fillOpacity="0.55" />
        <circle cx="16" cy="34" r="2.4" fill={accentColor} />
        <circle cx="96" cy="10" r="2.3" fill="#F9F7F2" fillOpacity="0.55" />
        <circle cx="96" cy="34" r="2.4" fill={accentColor} />
        <circle cx="56" cy="22" r="3.4" fill={accentColor} />
      </svg>
    );
  }

  if (projectId === 'report-generation') {
    return (
      <svg
        viewBox="0 0 112 44"
        className="h-9 w-24 shrink-0 overflow-visible sm:h-10 sm:w-28"
        aria-hidden="true"
      >
        <g fill="none" strokeWidth="1.25" strokeLinecap="round">
          <path d="M 12 8 L 38 8 L 64 22" stroke={accentColor} strokeOpacity={strokeOpacity} />
          <path d="M 12 22 L 64 22" stroke="#F9F7F2" strokeOpacity={strokeOpacity * 0.45} />
          <path d="M 12 36 L 38 36 L 64 22" stroke="#F9F7F2" strokeOpacity={strokeOpacity * 0.45} />
          <path d="M 64 22 L 100 22" stroke={accentColor} strokeOpacity={strokeOpacity} />
        </g>
        {isActive && <circle cx="64" cy="22" r="7" fill={accentColor} fillOpacity="0.16" />}
        <circle cx="12" cy="8" r="2.2" fill={accentColor} />
        <circle cx="12" cy="22" r="2.2" fill="#F9F7F2" fillOpacity="0.55" />
        <circle cx="12" cy="36" r="2.2" fill="#F9F7F2" fillOpacity="0.45" />
        <circle cx="64" cy="22" r="3" fill={accentColor} />
        <circle cx="100" cy="22" r="3" fill={accentColor} />
      </svg>
    );
  }

  if (projectId === 'data-synchronization') {
    return (
      <svg
        viewBox="0 0 112 44"
        className="h-9 w-24 shrink-0 overflow-visible sm:h-10 sm:w-28"
        aria-hidden="true"
      >
        <g fill="none" strokeWidth="1.25" strokeLinecap="round">
          <path d="M 22 14 L 90 14" stroke={accentColor} strokeOpacity={strokeOpacity} />
          <path d="M 90 30 L 22 30" stroke="#F9F7F2" strokeOpacity={strokeOpacity * 0.45} />
          <path
            d="M 22 22 L 90 22"
            stroke={accentColor}
            strokeOpacity={strokeOpacity * 0.5}
            strokeDasharray="2 3"
          />
        </g>
        {isActive && <circle cx="56" cy="22" r="7" fill={accentColor} fillOpacity="0.15" />}
        <circle cx="22" cy="22" r="3" fill={accentColor} />
        <circle cx="56" cy="22" r="2.4" fill="#F9F7F2" fillOpacity="0.7" />
        <circle cx="90" cy="22" r="3" fill={accentColor} />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 112 44"
      className="h-9 w-24 shrink-0 overflow-visible sm:h-10 sm:w-28"
      aria-hidden="true"
    >
      <g fill="none" strokeWidth="1.25" strokeLinecap="round">
        <path d="M 12 10 L 32 10 L 54 22" stroke="#F9F7F2" strokeOpacity={strokeOpacity * 0.45} />
        <path d="M 12 34 L 32 34 L 54 22" stroke={accentColor} strokeOpacity={strokeOpacity} />
        <path d="M 54 22 L 98 22" stroke={accentColor} strokeOpacity={strokeOpacity} />
      </g>
      {isActive && <circle cx="54" cy="22" r="7" fill={accentColor} fillOpacity="0.16" />}
      <circle cx="12" cy="10" r="2.4" fill="#F9F7F2" fillOpacity="0.55" />
      <circle cx="12" cy="34" r="2.4" fill={accentColor} />
      <circle cx="54" cy="22" r="3.2" fill={accentColor} />
      <circle cx="98" cy="22" r="3" fill={accentColor} />
    </svg>
  );
});
