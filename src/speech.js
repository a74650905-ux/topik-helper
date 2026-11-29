// Korean speech via the browser's built-in Web Speech API (no external audio / API).
import { useEffect, useState } from 'react';

export function speechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
}

const isKo = (v) => /^ko/i.test(String((v && v.lang) || '').replace('_', '-'));

// hasKo: null = voices not loaded yet, true / false afterwards.
export function useKoVoice() {
  const supported = speechSupported();
  const [hasKo, setHasKo] = useState(null);
  useEffect(() => {
    if (!supported) return undefined;
    const synth = window.speechSynthesis;
    const update = () => {
      const voices = synth.getVoices();
      if (!voices || voices.length === 0) return;
      setHasKo(voices.some(isKo));
    };
    update();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', update);
    return () => {
      if (synth.removeEventListener) synth.removeEventListener('voiceschanged', update);
    };
  }, [supported]);
  return { supported, hasKo };
}

export function stopSpeech() {
  if (speechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch (e) {
      /* ignore */
    }
  }
}

// Rough duration used only for the "0:03 / 0:08" display until playback really ends.
export function estimateSeconds(lines, rate) {
  const chars = lines.reduce((n, l) => n + l.text.replace(/\s/g, '').length, 0);
  return Math.max(3, Math.round((chars * 0.2) / rate));
}

const PITCH = { 여: 1.2, 남: 0.8, 해설: 1.0 };

// Speak lines one after another. Must be called from a click handler (iOS requires a user gesture).
// Returns a cancel function. handlers: { onStart, onEnd, onError }.
export function speakLines(lines, rate, handlers) {
  if (!speechSupported()) {
    if (handlers.onError) handlers.onError();
    return () => {};
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const voice = (synth.getVoices() || []).find(isKo);
  let cancelled = false;
  let started = false;
  const speakAt = (i) => {
    if (cancelled) return;
    if (i >= lines.length) {
      if (handlers.onEnd) handlers.onEnd();
      return;
    }
    const u = new window.SpeechSynthesisUtterance(lines[i].text);
    u.lang = 'ko-KR';
    u.rate = rate;
    u.pitch = PITCH[lines[i].who] || 1.0;
    if (voice) u.voice = voice;
    u.onstart = () => {
      if (!started) {
        started = true;
        if (handlers.onStart) handlers.onStart();
      }
    };
    u.onend = () => speakAt(i + 1);
    u.onerror = (ev) => {
      const reason = ev && ev.error;
      if (cancelled || reason === 'canceled' || reason === 'interrupted') return;
      cancelled = true;
      if (handlers.onError) handlers.onError();
    };
    synth.speak(u);
  };
  speakAt(0);
  return () => {
    cancelled = true;
    try {
      synth.cancel();
    } catch (e) {
      /* ignore */
    }
  };
}

// Single word / sentence (vocab cards).
export function speakOnce(text, rate) {
  if (!speechSupported()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new window.SpeechSynthesisUtterance(text);
  u.lang = 'ko-KR';
  u.rate = rate;
  const voice = (synth.getVoices() || []).find(isKo);
  if (voice) u.voice = voice;
  synth.speak(u);
}
