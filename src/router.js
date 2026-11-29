// Hash routing so the phone's back gesture/button walks the app's own screens instead of
// dropping out of it. The hash is the single source of truth for a route; screens that need
// a live session ('q', 'result') fall back to the exam picker when opened cold.
const NAMES = new Set(['home', 'courses', 'course', 'learn', 'stepquiz', 'exam', 'q', 'result', 'wrong', 'settings']);

const enc = (v) => encodeURIComponent(String(v == null ? '' : v));

export function routeToHash(route) {
  const r = route || { name: 'home' };
  switch (r.name) {
    case 'course':
      return `#/course/${enc(r.course)}`;
    case 'learn':
      return `#/learn/${enc(r.course)}/${enc(r.step)}`;
    case 'stepquiz':
      return `#/stepquiz/${enc(r.course)}/${enc(r.step)}`;
    case 'q':
      return '#/exam/quiz';
    case 'result':
      return '#/exam/result';
    case 'home':
      return '#/home';
    default:
      return `#/${r.name}`;
  }
}

export function routeFromHash(hash) {
  const raw = String(hash || '').replace(/^#\/?/, '');
  const parts = raw.split('/').filter(Boolean).map((p) => {
    try {
      return decodeURIComponent(p);
    } catch (e) {
      return p;
    }
  });
  const [head, a, b] = parts;
  if (!head) return { name: 'home' };
  if (head === 'home') return { name: 'home' };
  if (head === 'courses') return { name: 'courses' };
  if (head === 'course' && a) return { name: 'course', course: a };
  if (head === 'learn' && a) return { name: 'learn', course: a, step: Number(b) || 1 };
  if (head === 'stepquiz' && a) return { name: 'stepquiz', course: a, step: Number(b) || 1 };
  if (head === 'exam') {
    if (a === 'quiz') return { name: 'q' };
    if (a === 'result') return { name: 'result' };
    return { name: 'exam' };
  }
  if (head === 'wrong') return { name: 'wrong' };
  if (head === 'settings') return { name: 'settings' };
  return NAMES.has(head) ? { name: head } : { name: 'home' };
}

export function currentHash() {
  if (typeof window === 'undefined') return '';
  return window.location.hash || '';
}
