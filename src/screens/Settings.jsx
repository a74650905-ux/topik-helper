import { useState } from 'react';
import { useApp, IconSpeaker } from '../ui.jsx';
import { LANGS } from '../langs.js';
import { GOALS, RATES, defaultSettings, defaultStats } from '../storage.js';
import { speakOnce } from '../speech.js';

function Segment({ label, value, options, onChange }) {
  return (
    <div className="setting">
      <p className="setting-label">{label}</p>
      <div className="seg" role="group" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={String(v)} type="button" className="seg-btn" aria-pressed={value === v} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Settings() {
  const { t, lang, db, commit, speech } = useApp();
  const [step, setStep] = useState(0); // 0 = idle, 1 = asked, 2 = done
  const s = db.settings;

  const setSetting = (patch) => commit({ settings: { ...s, ...patch } });

  const reset = () => {
    commit({
      stats: defaultStats(),
      wrong: {},
      steps: {},
      vocab: {},
      settings: defaultSettings(),
      meta: { v1Done: true, v1Failed: false },
    });
    setStep(2);
  };

  const testVoice = () => {
    speakOnce(t('voiceSample'), s.rate, {});
  };

  return (
    <main className="page narrow">
      <Segment label={t('language')} value={lang} options={LANGS.map((l) => [l.code, l.label])} onChange={(code) => commit({ lang: code })} />
      <Segment
        label={t('setGoal')}
        value={s.goal}
        options={GOALS.map((g) => [g, t('goalOption', { n: g })])}
        onChange={(g) => commit({ settings: { ...s, goal: g }, stats: { ...db.stats, goal: g } })}
      />
      <Segment label={t('setRate')} value={s.rate} options={RATES.map((r) => [r, `${r.toFixed(1)}x`])} onChange={(r) => setSetting({ rate: r })} />
      <div className="setting">
        <p className="setting-label">{t('setVoice')}</p>
        <p className="sm muted">
          {!speech.supported ? t('speakOff') : speech.hasKo === false ? t('speakNoVoice') : t('speakReady')}
        </p>
        <button type="button" className="btn" disabled={!speech.supported} onClick={testVoice}>
          <IconSpeaker />
          {t('voiceTest')}
        </button>
      </div>
      <Segment
        label={t('setScript')}
        value={s.showScript}
        options={[
          ['after', t('scriptAfter')],
          ['hidden', t('scriptHidden')],
        ]}
        onChange={(v) => setSetting({ showScript: v })}
      />

      {db.meta.v1Failed ? <p className="notice">{t('v1Failed')}</p> : null}

      <section className="setting">
        <p className="setting-label">{t('resetTitle')}</p>
        <p className="sm muted">{t('resetBody')}</p>
        {step === 0 ? (
          <button type="button" className="btn" onClick={() => setStep(1)}>
            {t('resetStart')}
          </button>
        ) : null}
        {step === 1 ? (
          <div className="confirm" role="alertdialog" aria-label={t('resetConfirm')}>
            <p>{t('resetConfirm')}</p>
            <div className="bar-row">
              <button type="button" className="btn danger" onClick={reset}>
                {t('resetYes')}
              </button>
              <button type="button" className="btn" onClick={() => setStep(0)}>
                {t('cancel')}
              </button>
            </div>
          </div>
        ) : null}
        {step === 2 ? <p className="sm" role="status">{t('resetDone')}</p> : null}
      </section>
    </main>
  );
}
