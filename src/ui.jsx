import { createContext, useContext } from 'react';
import { LANGS } from './langs.js';

export const AppContext = createContext(null);
export function useApp() {
  return useContext(AppContext);
}

/* ---- inline SVG icon set (stroke 2px, no emoji): check / play / speaker / arrow ---- */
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
    <svg {...svgProps} width={size} height={size}>
      <path d="M7 5l12 7-12 7z" />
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

/* ---- progress ring (8px stroke) ---- */
export function Ring({ value, max, size = 96, stroke = 8, label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <svg
      className="ring"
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
        strokeLinecap="round"
        strokeDasharray={`${c * ratio} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

export function Bar({ value, max, label }) {
  const pct = max > 0 ? Math.round((Math.min(value, max) / max) * 100) : 0;
  return (
    <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)} aria-label={label}>
      <span style={{ transform: `scaleX(${pct / 100})` }} />
    </div>
  );
}

export function Header({ title, onBack, backLabel, lang, setLang, langLabel }) {
  return (
    <header className="topbar">
      {onBack ? (
        <button type="button" className="icon-btn" onClick={onBack} aria-label={backLabel}>
          <IconArrow dir="left" />
        </button>
      ) : null}
      <div className="topbar-title">{title}</div>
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
