export const LANGS = [
  { code: 'ko', label: '한국어', html: 'ko', locale: 'ko-KR' },
  { code: 'en', label: 'English', html: 'en', locale: 'en-US' },
  { code: 'ja', label: '日本語', html: 'ja', locale: 'ja-JP' },
  { code: 'zh', label: '中文', html: 'zh-CN', locale: 'zh-CN' },
  { code: 'vi', label: 'Tiếng Việt', html: 'vi', locale: 'vi-VN' },
];
export const LANG_NAMES = { ko: '한국어', en: 'English', ja: '日本語', zh: '中文', vi: 'Tiếng Việt' };

export function detectLang() {
  const n = String((typeof navigator !== 'undefined' && navigator.language) || '').toLowerCase();
  if (n.startsWith('ko')) return 'ko';
  if (n.startsWith('ja')) return 'ja';
  if (n.startsWith('zh')) return 'zh';
  if (n.startsWith('vi')) return 'vi';
  if (n.startsWith('en')) return 'en';
  // Anything else (German, French, Spanish…) gets the English UI rather than Korean.
  return 'en';
}
