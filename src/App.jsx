import { useEffect, useMemo, useState } from 'react';
import { LANGS, T, detectLang, fmt } from './i18n.js';
import { QUESTIONS } from './questions.js';
import { VOCAB, TOPICS } from './vocab.js';
import * as store from './storage.js';

const LEVELS = [
  { level: 1, key: 'level1', minutes: 10 },
  { level: 2, key: 'level2', minutes: 15 },
  { level: 3, key: 'level3', minutes: 20 },
];
const MARKS = ['①', '②', '③', '④'];
const LANG_NAMES = { ko: '한국어', en: 'English', ja: '日本語', zh: '中文', vi: 'Tiếng Việt' };
const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/* ---------- inline icons (only two) ---------- */
function IconBack() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}
function IconSpeaker() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 010 7" />
      <path d="M19 5a9 9 0 010 14" />
    </svg>
  );
}

/* ---------- speech (Web Speech API only) ---------- */
function useKoreanSpeech() {
  const supported =
    typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
  const [hasKo, setHasKo] = useState(null); // null = unknown yet

  useEffect(() => {
    if (!supported) return undefined;
    const synth = window.speechSynthesis;
    const update = () => {
      const voices = synth.getVoices();
      if (!voices || voices.length === 0) return;
      setHasKo(voices.some((v) => /^ko/i.test(String(v.lang || '').replace('_', '-'))));
    };
    update();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', update);
    return () => {
      if (synth.removeEventListener) synth.removeEventListener('voiceschanged', update);
    };
  }, [supported]);

  // Must be called from a click handler (iOS blocks speech without a user gesture).
  const speak = (text) => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new window.SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR';
    u.rate = 0.9;
    const voice = (synth.getVoices() || []).find((v) => /^ko/i.test(String(v.lang || '').replace('_', '-')));
    if (voice) u.voice = voice;
    synth.speak(u);
  };

  return { supported, hasKo, speak };
}

/* ---------- shared pieces ---------- */
function Header({ t, lang, setLang, title, onBack }) {
  return (
    <header className="topbar">
      {onBack ? (
        <button type="button" className="icon-btn" onClick={onBack} aria-label={t.back}>
          <IconBack />
        </button>
      ) : null}
      <div className="topbar-title">{title}</div>
      <label className="lang">
        <span className="sr-only">{t.language}</span>
        <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label={t.language}>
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

function Footer({ t }) {
  return <footer className="footer">{t.footer}</footer>;
}

/* ---------- screens ---------- */
function Home({ t, stats, wrongCount, onQuiz, onVocab, onWrong }) {
  const streak = store.visibleStreak(stats);
  const pct = Math.min(100, Math.round((stats.solved / store.GOAL) * 100));
  const acc = stats.solved > 0 ? Math.round((stats.correct / stats.solved) * 100) : null;
  return (
    <main className="page">
      <p className="h1">{fmt(t.solvedToday, { n: stats.solved })}</p>
      <div
        className="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={store.GOAL}
        aria-valuenow={Math.min(stats.solved, store.GOAL)}
        aria-label={fmt(t.goalOf, { n: stats.solved, goal: store.GOAL })}
      >
        <span style={{ width: `${pct}%` }} />
      </div>
      <p className="meta-row">
        <span>{fmt(t.goalOf, { n: stats.solved, goal: store.GOAL })}</span>
        <span>{acc === null ? t.accNone : fmt(t.accToday, { n: acc })}</span>
        <span>{streak > 0 ? fmt(t.streak, { n: streak }) : t.streakNone}</span>
      </p>
      <div className="btn-row">
        <button type="button" className="btn primary" onClick={onQuiz}>
          {t.startQuiz}
        </button>
        <button type="button" className="btn" onClick={onVocab}>
          {t.startVocab}
        </button>
      </div>
      <ul className="rows" style={{ marginTop: 24 }}>
        <li>
          <button type="button" className="row" onClick={onWrong}>
            <span className="row-main">
              <span className="row-title">{t.wrongNote}</span>
              <span className="row-sub">{fmt(t.wrongCount, { n: wrongCount })}</span>
            </span>
          </button>
        </li>
      </ul>
    </main>
  );
}

function LevelSelect({ t, onPick }) {
  return (
    <main className="page">
      <h1 className="h1">{t.chooseLevel}</h1>
      <ul className="rows">
        {LEVELS.map((l) => {
          const count = QUESTIONS.filter((q) => q.level === l.level).length;
          return (
            <li key={l.level}>
              <button type="button" className="row" onClick={() => onPick(l.level)}>
                <span className="row-main">
                  <span className="row-title">{t[l.key]}</span>
                  <span className="row-sub">{fmt(t.levelMeta, { n: count, m: l.minutes })}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

function Quiz({ t, lang, quiz, onPick, onSubmit, onNext }) {
  const q = quiz.list[quiz.idx];
  const total = quiz.list.length;
  const submitted = quiz.done;
  const ok = submitted && quiz.picked === q.ans;
  const isLast = quiz.idx + 1 >= total;
  return (
    <>
      <main className="page with-bar">
        <div className="quiz-top">
          <span className="count">{`${quiz.idx + 1}/${total}`}</span>
          <span className="tag">{t[`type_${q.type}`]}</span>
          {quiz.mode === 'wrong' ? <span className="tag">{t.wrongMode}</span> : null}
        </div>
        <div className="progress" aria-hidden="true">
          <span style={{ width: `${((quiz.idx + (submitted ? 1 : 0)) / total) * 100}%` }} />
        </div>
        <p className="stem">{q.stem}</p>
        <ul className="opts" role="radiogroup" aria-label={t[`type_${q.type}`]}>
          {q.opts.map((o, i) => {
            const chosen = quiz.picked === i;
            let cls = 'opt';
            if (!submitted && chosen) cls += ' selected';
            if (submitted && i === q.ans) cls += ' is-answer';
            if (submitted && chosen && i !== q.ans) cls += ' is-mine';
            return (
              <li key={i} role="presentation">
                <button type="button" role="radio" aria-checked={chosen} className={cls} disabled={submitted} onClick={() => onPick(i)}>
                  <span className="mark">{MARKS[i]}</span>
                  <span className="opt-text">{o}</span>
                  {submitted && i === q.ans ? <span className="opt-tag">{t.tagCorrect}</span> : null}
                  {submitted && chosen && i !== q.ans ? <span className="opt-tag muted-tag">{t.tagMine}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
        {submitted ? (
          <section className="feedback" aria-live="polite">
            <p className="verdict">{ok ? t.correct : t.incorrect}</p>
            {!ok ? <p>{fmt(t.answerIs, { n: q.ans + 1 })}</p> : null}
            <p className="label">{t.explanation}</p>
            <p>{q.ex[lang]}</p>
          </section>
        ) : null}
      </main>
      <div className="bottom-bar">
        {!submitted && quiz.picked === null ? <p className="bar-hint">{t.pickOne}</p> : null}
        <div className="bar-row">
          {submitted ? (
            <button type="button" className="btn primary" onClick={onNext}>
              {isLast ? t.seeResult : t.next}
            </button>
          ) : (
            <button type="button" className="btn primary" disabled={quiz.picked === null} onClick={onSubmit}>
              {t.submit}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function Result({ t, lang, quiz, onHome, onWrong, onRetryLevel }) {
  const total = quiz.answers.length;
  const correctCount = quiz.answers.filter((a) => a.ok).length;
  const rate = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const misses = quiz.answers.filter((a) => !a.ok);
  return (
    <main className="page">
      <h1 className="h1">{t.result}</h1>
      <p className="score">{fmt(t.scoreLine, { c: correctCount, n: total })}</p>
      <p className="muted">{fmt(t.rateLine, { r: rate })}</p>
      <h2 className="h1" style={{ marginTop: 24, fontSize: 16 }}>
        {t.wrongItems}
      </h2>
      {misses.length === 0 ? (
        <p className="muted">{t.noWrongItems}</p>
      ) : (
        <div style={{ borderTop: '1px solid var(--line)' }}>
          {misses.map((m) => {
            const q = QUESTION_BY_ID[m.id];
            if (!q) return null;
            return (
              <div className="miss" key={m.id}>
                <span className="tag">{t[`type_${q.type}`]}</span>
                <p className="q">{q.stem}</p>
                <p className="ans">{`${t.tagMine}: ${MARKS[m.picked]} ${q.opts[m.picked]}`}</p>
                <p className="ans">{`${t.tagCorrect}: ${MARKS[q.ans]} ${q.opts[q.ans]}`}</p>
                <p className="expl">{q.ex[lang]}</p>
              </div>
            );
          })}
        </div>
      )}
      <div className="stack">
        {misses.length > 0 ? (
          <button type="button" className="btn primary block" onClick={onWrong}>
            {t.toWrongNote}
          </button>
        ) : null}
        {quiz.mode === 'level' ? (
          <button type="button" className="btn block" onClick={onRetryLevel}>
            {t.retryLevel}
          </button>
        ) : null}
        <button type="button" className="btn block" onClick={onHome}>
          {t.toHome}
        </button>
      </div>
    </main>
  );
}

function VocabTopics({ t, onPick }) {
  return (
    <main className="page">
      <h1 className="h1">{t.chooseTopic}</h1>
      <ul className="rows">
        {TOPICS.map((tp) => (
          <li key={tp}>
            <button type="button" className="row" onClick={() => onPick(tp)}>
              <span className="row-main">
                <span className="row-title">{t[`topic_${tp}`]}</span>
                <span className="row-sub">{fmt(t.topicMeta, { n: VOCAB.filter((w) => w.topic === tp).length })}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}

function VocabCards({ t, lang, topic }) {
  const words = useMemo(() => VOCAB.filter((w) => w.topic === topic), [topic]);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const { supported, hasKo, speak } = useKoreanSpeech();
  const w = words[i];

  if (!w) {
    return (
      <main className="page">
        <p className="muted">{t.wrongEmpty}</p>
      </main>
    );
  }

  const go = (d) => {
    setI((cur) => Math.min(words.length - 1, Math.max(0, cur + d)));
    setFlipped(false);
  };

  return (
    <>
      <main className="page with-bar">
        <div className="quiz-top">
          <span className="count">{`${i + 1}/${words.length}`}</span>
          <span className="tag">{t[`topic_${topic}`]}</span>
        </div>
        <div className="progress" aria-hidden="true">
          <span style={{ width: `${((i + 1) / words.length) * 100}%` }} />
        </div>
        <div style={{ marginTop: 16 }}>
          <div
            className="card"
            role="button"
            tabIndex={0}
            aria-pressed={flipped}
            aria-label={`${w.ko} - ${t.flipHint}`}
            onClick={() => setFlipped((f) => !f)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
          >
            {!flipped ? (
              <>
                <span className="card-word">{w.ko}</span>
                <span className="card-pos">{t[`pos_${w.pos}`]}</span>
                <span className="card-hint">{t.flipHint}</span>
              </>
            ) : (
              <div className="card-back">
                <div className="card-word">{w.ko}</div>
                <div className="card-pos">{`${t[`pos_${w.pos}`]} · ${t.roman}: ${w.rom}`}</div>
                <dl className="mean-list">
                  {['ko', 'en', 'ja', 'zh', 'vi'].map((code) => (
                    <div className="mean-item" key={code}>
                      <dt>{LANG_NAMES[code]}</dt>
                      <dd>{w.mean[code]}</dd>
                    </div>
                  ))}
                </dl>
                <div className="example">
                  <div className="label">{t.example}</div>
                  <p>{w.ex}</p>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="tools">
          <button type="button" className="btn" disabled={!supported} onClick={() => speak(w.ko)}>
            <IconSpeaker />
            {t.speak}
          </button>
          {!supported ? <p className="note">{t.speakOff}</p> : null}
          {supported && hasKo === false ? <p className="note">{t.speakNoVoice}</p> : null}
        </div>
      </main>
      <div className="bottom-bar">
        <div className="bar-row">
          <button type="button" className="btn" disabled={i === 0} onClick={() => go(-1)}>
            {t.prev}
          </button>
          <button type="button" className="btn primary" disabled={i === words.length - 1} onClick={() => go(1)}>
            {t.nextCard}
          </button>
        </div>
      </div>
    </>
  );
}

function WrongNotes({ t, lang, wrong, onRetry, onDelete, onClear }) {
  const [confirming, setConfirming] = useState(false);
  const items = Object.values(wrong)
    .map((e) => ({ e, q: QUESTION_BY_ID[e.qid] }))
    .filter((x) => x.q)
    .sort((a, b) => b.e.at - a.e.at);

  if (items.length === 0) {
    return (
      <main className="page">
        <h1 className="h1">{t.wrongNote}</h1>
        <div className="empty">
          <strong>{t.wrongEmpty}</strong>
          <p className="muted">{t.wrongEmptySub}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <h1 className="h1">{t.wrongNote}</h1>
      <p className="muted">{fmt(t.wrongCount, { n: items.length })}</p>
      <div className="btn-row" style={{ marginTop: 16 }}>
        <button type="button" className="btn primary" onClick={() => onRetry(items.map((x) => x.q))}>
          {t.retryAll}
        </button>
        <button type="button" className="btn" onClick={() => setConfirming(true)}>
          {t.clearAll}
        </button>
      </div>
      {confirming ? (
        <div className="confirm" role="alertdialog" aria-label={t.confirmClear}>
          <p>{t.confirmClear}</p>
          <div className="bar-row">
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                onClear();
                setConfirming(false);
              }}
            >
              {t.confirmYes}
            </button>
            <button type="button" className="btn" onClick={() => setConfirming(false)}>
              {t.cancel}
            </button>
          </div>
        </div>
      ) : null}
      <div style={{ marginTop: 16, borderTop: '1px solid var(--line)' }}>
        {items.map(({ e, q }) => (
          <div className="miss" key={e.qid}>
            <span className="tag">{t[`type_${q.type}`]}</span>
            <p className="q">{q.stem}</p>
            <p className="ans">{`${t.tagMine}: ${MARKS[e.picked] || '-'} ${q.opts[e.picked] || ''}`}</p>
            <p className="ans">{`${t.tagCorrect}: ${MARKS[q.ans]} ${q.opts[q.ans]}`}</p>
            <p className="expl">{q.ex[lang]}</p>
            <div className="miss-actions">
              <button type="button" className="btn" onClick={() => onRetry([q])}>
                {t.retry}
              </button>
              <button type="button" className="btn" onClick={() => onDelete(e.qid)}>
                {t.del}
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

/* ---------- app ---------- */
export default function App() {
  const [lang, setLang] = useState(() => store.loadLang() || detectLang());
  const [ready, setReady] = useState(false);
  const [stats, setStats] = useState(() => store.loadStats());
  const [wrong, setWrong] = useState(() => store.loadWrong());
  const [view, setView] = useState({ name: 'home' });
  const [quiz, setQuiz] = useState(null);
  const t = T[lang] || T.ko;

  useEffect(() => {
    const meta = LANGS.find((l) => l.code === lang);
    document.documentElement.lang = meta ? meta.html : 'ko';
    store.saveLang(lang);
  }, [lang]);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view.name, view.topic, quiz ? quiz.idx : -1]);

  const go = (name, extra) => setView({ name, ...(extra || {}) });

  const startQuiz = (list, mode, level) => {
    if (!list || list.length === 0) return;
    setQuiz({ mode, level, list, idx: 0, picked: null, done: false, answers: [] });
    go('quiz');
  };

  const pick = (i) => setQuiz((cur) => (cur && !cur.done ? { ...cur, picked: i } : cur));

  const submit = () => {
    if (!quiz || quiz.done || quiz.picked === null) return;
    const q = quiz.list[quiz.idx];
    const ok = quiz.picked === q.ans;
    setStats(store.recordAnswer(stats, ok));
    const nextWrong = { ...wrong };
    if (!ok) nextWrong[q.id] = { qid: q.id, level: q.level, picked: quiz.picked, at: Date.now() };
    else if (quiz.mode === 'wrong') delete nextWrong[q.id];
    setWrong(nextWrong);
    store.saveWrong(nextWrong);
    setQuiz({ ...quiz, done: true, answers: [...quiz.answers, { id: q.id, picked: quiz.picked, ok }] });
    window.scrollTo({ top: 0 });
  };

  const next = () => {
    if (!quiz) return;
    if (quiz.idx + 1 < quiz.list.length) {
      setQuiz({ ...quiz, idx: quiz.idx + 1, picked: null, done: false });
    } else {
      go('result');
    }
  };

  const deleteWrong = (id) => {
    const nw = { ...wrong };
    delete nw[id];
    setWrong(nw);
    store.saveWrong(nw);
  };

  const clearWrong = () => {
    setWrong({});
    store.saveWrong({});
  };

  if (!ready) {
    return (
      <div className="app">
        <main className="page center-block" aria-busy="true">
          <p className="muted">{t.loading}</p>
        </main>
      </div>
    );
  }

  const wrongCount = Object.values(wrong).filter((e) => QUESTION_BY_ID[e.qid]).length;
  const toHome = () => go('home');

  let title = t.appName;
  let onBack = null;
  let body = null;
  let showFooter = true;

  if (view.name === 'home') {
    body = <Home t={t} stats={stats} wrongCount={wrongCount} onQuiz={() => go('levels')} onVocab={() => go('topics')} onWrong={() => go('wrong')} />;
  } else if (view.name === 'levels') {
    title = t.startQuiz;
    onBack = toHome;
    body = <LevelSelect t={t} onPick={(level) => startQuiz(QUESTIONS.filter((q) => q.level === level), 'level', level)} />;
  } else if (view.name === 'quiz' && quiz) {
    title = quiz.mode === 'wrong' ? t.wrongNote : t[LEVELS.find((l) => l.level === quiz.level).key];
    onBack = toHome;
    body = <Quiz t={t} lang={lang} quiz={quiz} onPick={pick} onSubmit={submit} onNext={next} />;
  } else if (view.name === 'result' && quiz) {
    title = t.result;
    onBack = toHome;
    body = (
      <Result
        t={t}
        lang={lang}
        quiz={quiz}
        onHome={toHome}
        onWrong={() => go('wrong')}
        onRetryLevel={() => startQuiz(QUESTIONS.filter((q) => q.level === quiz.level), 'level', quiz.level)}
      />
    );
  } else if (view.name === 'topics') {
    title = t.startVocab;
    onBack = toHome;
    body = <VocabTopics t={t} onPick={(tp) => go('cards', { topic: tp })} />;
  } else if (view.name === 'cards') {
    title = t.startVocab;
    onBack = () => go('topics');
    body = <VocabCards key={view.topic} t={t} lang={lang} topic={view.topic} />;
  } else if (view.name === 'wrong') {
    title = t.wrongNote;
    onBack = toHome;
    body = <WrongNotes t={t} lang={lang} wrong={wrong} onRetry={(list) => startQuiz(list, 'wrong', null)} onDelete={deleteWrong} onClear={clearWrong} />;
  } else {
    body = <Home t={t} stats={stats} wrongCount={wrongCount} onQuiz={() => go('levels')} onVocab={() => go('topics')} onWrong={() => go('wrong')} />;
  }

  return (
    <div className="app">
      <Header t={t} lang={lang} setLang={setLang} title={title} onBack={onBack} />
      {body}
      {showFooter ? <Footer t={t} /> : null}
    </div>
  );
}
