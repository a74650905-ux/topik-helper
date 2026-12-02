import { createContext, useContext } from 'react';
import { LANGS } from './langs.js';

export const AppContext = createContext(null);
export function useApp() {
  return useContext(AppContext);
}

/* ---- inline SVG icon set (stroke 2px, no emoji) ---- */
const svgProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
  focusable: 'false',
};

export function IconCheck({ size = 20 }) {
  return (
    <svg {...svgProps} width={size} height={size}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
export function IconPlay({ size = 20 }) {
  return (
    <svg {...svgProps} width={size} height={size} fill="currentColor" stroke="none">
      <path d="M8 5.2v13.6L19 12z" />
    </svg>
  );
}
export function IconStop({ size = 20 }) {
  return (
    <svg {...svgProps} width={size} height={size} fill="currentColor" stroke="none">
      <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" />
    </svg>
  );
}
export function IconClock({ size = 20 }) {
  return (
    <svg {...svgProps} width={size} height={size}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}
export function IconPause({ size = 20 }) {
  return (
    <svg {...svgProps} width={size} height={size} fill="currentColor" stroke="none">
      <rect x="7" y="5.5" width="3.5" height="13" rx="1" />
      <rect x="13.5" y="5.5" width="3.5" height="13" rx="1" />
    </svg>
  );
}
export function IconSpeaker({ size = 20 }) {
  return (
    <svg {...svgProps} width={size} height={size}>
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 010 7" />
      <path d="M19 5a9 9 0 010 14" />
    </svg>
  );
}
export function IconArrow({ dir = 'right', size = 20 }) {
  const d = dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7';
  return (
    <svg {...svgProps} width={size} height={size}>
      <path d={d} />
    </svg>
  );
}
export function IconHome({ size = 22 }) {
  return (
    <svg {...svgProps} width={size} height={size}>
      <path d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-4.5v-6h-5v6H5a1 1 0 01-1-1z" />
    </svg>
  );
}
export function IconGrid({ size = 22 }) {
  return (
    <svg {...svgProps} width={size} height={size}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
    </svg>
  );
}
export function IconDoc({ size = 22 }) {
  return (
    <svg {...svgProps} width={size} height={size}>
      <path d="M6 3h8l4 4v13a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1z" />
      <path d="M14 3v4h4" />
      <path d="M8.5 12h7M8.5 16h4.5" />
    </svg>
  );
}
export function IconNote({ size = 22 }) {
  return (
    <svg {...svgProps} width={size} height={size}>
      <path d="M5 4.5A1.5 1.5 0 016.5 3H18a1 1 0 011 1v16a1 1 0 01-1 1H6.5A1.5 1.5 0 015 19.5z" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4" />
    </svg>
  );
}
export function IconSettings({ size = 22 }) {
  return (
    <svg {...svgProps} width={size} height={size}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 00.34 1.87l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.7 1.7 0 00-1.87-.34 1.7 1.7 0 00-1 1.55V21a2 2 0 11-4 0v-.09a1.7 1.7 0 00-1.11-1.55 1.7 1.7 0 00-1.87.34l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.7 1.7 0 004.6 15a1.7 1.7 0 00-1.55-1H3a2 2 0 110-4h.09A1.7 1.7 0 004.6 8.9a1.7 1.7 0 00-.34-1.87l-.06-.06a2 2 0 112.83-2.83l.06.06a1.7 1.7 0 001.87.34H9a1.7 1.7 0 001-1.55V3a2 2 0 114 0v.09a1.7 1.7 0 001 1.55 1.7 1.7 0 001.87-.34l.06-.06a2 2 0 112.83 2.83l-.06.06a1.7 1.7 0 00-.34 1.87V9a1.7 1.7 0 001.55 1H21a2 2 0 110 4h-.09a1.7 1.7 0 00-1.55 1z" />
    </svg>
  );
}

/* ---- audio playing indicator: three moving bars (static under reduced motion) ---- */
export function PlayingBars({ className = '' }) {
  return (
    <span className={`bars${className ? ` ${className}` : ''}`} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

/* ---- progress ring (8px stroke) ---- */
export function Ring({ value, max, size = 96, stroke = 8, label, tone = 'light' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <svg
      className={`ring ring-${tone}`}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
    >
      <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
      <circle
        className="ring-fill"
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={stroke}
        strokeLinecap={ratio > 0 ? 'round' : 'butt'}
        strokeDasharray={`${c * ratio} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

export function Bar({ value, max, label }) {
  const pct = max > 0 ? Math.round((Math.min(value, max) / max) * 100) : 0;
  return (
    <div
      className="bar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      aria-label={label}
    >
      <span style={{ transform: `scaleX(${pct / 100})` }} />
    </div>
  );
}

export function Header({ title, onBack, backLabel, lang, setLang, langLabel, nav, activeTab, onNav, navLabel }) {
  return (
    <header className="topbar">
      {onBack ? (
        <button type="button" className="icon-btn" onClick={onBack} aria-label={backLabel}>
          <IconArrow dir="left" />
        </button>
      ) : null}
      <div className="topbar-title">{title}</div>
      {nav ? (
        <nav className="topnav" aria-label={navLabel}>
          {nav.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`topnav-link${activeTab === item.key ? ' is-on' : ''}`}
              aria-current={activeTab === item.key ? 'page' : undefined}
              onClick={() => onNav(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      ) : null}
      <label className="lang">
        <span className="sr-only">{langLabel}</span>
        <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label={langLabel}>
          {LANGS.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
    </header>
  );
}

export function BottomNav({ items, active, onNav, label }) {
  return (
    <nav className="tabbar" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          className={`tab${active === item.key ? ' is-on' : ''}`}
          aria-current={active === item.key ? 'page' : undefined}
          onClick={() => onNav(item.key)}
        >
          <span className="tab-icon">{item.icon}</span>
          <span className="tab-label">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

// Render text with [[underlined]] parts and keep line breaks (via CSS white-space).
export function Marked({ text }) {
  const parts = String(text || '').split(/(\[\[.+?\]\])/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('[[') && p.endsWith(']]') ? (
          <u key={i} className="mark-u">
            {p.slice(2, -2)}
          </u>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </>
  );
}
