// Korean speech via the browser's built-in Web Speech API (no external audio, no API, no network).
// Mobile rules baked in here:
//  - speak() is always called from a click handler (iOS refuses speech without a user gesture)
//  - voices can arrive late (Android Chrome) -> poll for up to ~3s and listen to voiceschanged
//  - if speech never starts, report an error so the UI can tell the user instead of hanging
//  - Chrome sometimes leaves the queue paused -> resume() before speaking
//  - every call returns a cancel() so screens can stop audio on unmount/route change
import { useEffect, useState } from 'react';

export function speechSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

const isKo = (v) => /^ko/i.test(String((v && v.lang) || '').replace('_', '-'));

function voices() {
  if (!speechSupported()) return [];
  try {
    return window.speechSynthesis.getVoices() || [];
  } catch (e) {
    return [];
  }
}

export function koVoice() {
  return voices().find(isKo) || null;
}

// hasKo: null = voices not loaded yet, true / false once the list is known.
export function useKoVoice() {
  const supported = speechSupported();
  const [hasKo, setHasKo] = useState(null);
  useEffect(() => {
    if (!supported) return undefined;
    const synth = window.speechSynthesis;
    let timer = null;
    let tries = 0;
    const check = () => {
      tries += 1;
      const list = voices();
      if (list.length > 0) {
        setHasKo(list.some(isKo));
        return true;
      }
      // Some browsers never fire voiceschanged and never fill the list (no engine installed).
      if (tries >= 12) {
        setHasKo(false);
        return true;
      }
      return false;
    };
    if (!check()) timer = window.setInterval(() => {
      if (check() && timer) {
        window.clearInterval(timer);
        timer = null;
      }
    }, 250);
    const onVoices = () => check();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', onVoices);
    return () => {
      if (timer) window.clearInterval(timer);
      if (synth.removeEventListener) synth.removeEventListener('voiceschanged', onVoices);
    };
  }, [supported]);
  return { supported, hasKo };
}

export function stopSpeech() {
  if (!speechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch (e) {
    /* ignore */
  }
}

// Rough duration used only for the "0:03 / 0:08" display until playback really ends.
export function estimateSeconds(lines, rate) {
  const chars = lines.reduce((n, l) => n + String(l.text || '').replace(/\s/g, '').length, 0);
  return Math.max(3, Math.round((chars * 0.2) / (rate || 1)));
}

const PITCH = { 여: 1.18, 남: 0.82, 해설: 1.0 };
const NOOP = () => {};

function buildUtterance(text, rate, pitch) {
  const u = new window.SpeechSynthesisUtterance(text);
  u.lang = 'ko-KR';
  u.rate = rate || 1;
  u.pitch = pitch || 1;
  u.volume = 1;
  const v = koVoice();
  if (v) u.voice = v;
  return u;
}

// Single word / sentence (vocabulary cards, step quiz).
// handlers: { onStart, onEnd, onError(reason) }. Returns { cancel }.
export function speakOnce(text, rate, handlers) {
  const h = handlers || {};
  const api = { cancel: NOOP };
  if (!speechSupported() || !text) {
    if (h.onError) h.onError('unsupported');
    return api;
  }
  const synth = window.speechSynthesis;
  try {
    synth.cancel();
  } catch (e) {
    /* ignore */
  }
  const u = buildUtterance(text, rate, 1);
  let started = false;
  let ended = false;
  const watchdog = window.setTimeout(() => {
    if (!started && !ended && h.onError) h.onError('nostart');
  }, 2500);
  u.onstart = () => {
    started = true;
    window.clearTimeout(watchdog);
    if (h.onStart) h.onStart();
  };
  u.onend = () => {
    ended = true;
    window.clearTimeout(watchdog);
    if (h.onEnd) h.onEnd();
  };
  u.onerror = (ev) => {
    ended = true;
    window.clearTimeout(watchdog);
    const reason = (ev && ev.error) || 'error';
    if (reason === 'canceled' || reason === 'interrupted') return;
    if (h.onError) h.onError(reason);
  };
  api.cancel = () => {
    window.clearTimeout(watchdog);
    ended = true;
    try {
      synth.cancel();
    } catch (e) {
      /* ignore */
    }
  };
  try {
    if (synth.paused) synth.resume();
  } catch (e) {
    /* ignore */
  }
  synth.speak(u);
  return api;
}

// Speak lines one after another (listening questions).
// Must be called from a click handler (iOS requires a user gesture).
// Returns { cancel }. handlers: { onStart, onEnd, onError }.
export function speakLines(lines, rate, handlers) {
  const h = handlers || {};
  const api = { cancel: NOOP };
  if (!speechSupported() || !lines || lines.length === 0) {
    if (h.onError) h.onError('unsupported');
    return api;
  }
  const synth = window.speechSynthesis;
  try {
    synth.cancel();
  } catch (e) {
    /* ignore */
  }
  let cancelled = false;
  let started = false;
  const watchdog = window.setTimeout(() => {
    if (!started && !cancelled && h.onError) h.onError('nostart');
  }, 3000);
  const speakAt = (i) => {
    if (cancelled) return;
    if (i >= lines.length) {
      window.clearTimeout(watchdog);
      if (h.onEnd) h.onEnd();
      return;
    }
    const line = lines[i] || {};
    const u = buildUtterance(String(line.text || ''), rate, PITCH[line.who] || 1);
    u.onstart = () => {
      if (!started) {
        started = true;
        window.clearTimeout(watchdog);
        if (h.onStart) h.onStart();
      }
    };
    u.onend = () => speakAt(i + 1);
    u.onerror = (ev) => {
      const reason = ev && ev.error;
      if (cancelled || reason === 'canceled' || reason === 'interrupted') return;
      cancelled = true;
      window.clearTimeout(watchdog);
      if (h.onError) h.onError(reason);
    };
    try {
      if (synth.paused) synth.resume();
    } catch (e) {
      /* ignore */
    }
    synth.speak(u);
  };
  api.cancel = () => {
    cancelled = true;
    window.clearTimeout(watchdog);
    try {
      synth.cancel();
    } catch (e) {
      /* ignore */
    }
  };
  speakAt(0);
  return api;
}
