import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp, Ring, Bar, IconArrow, IconCheck, IconSpeaker, PlayingBars } from '../ui.jsx';
import { COURSES, STEPS_PER_COURSE, stepWords } from '../data.js';
import { LANG_NAMES } from '../langs.js';
import { PASS_SCORE, buildStepQuiz, courseDoneCount, makeQueue, meaningOf, nextStep, queueJudge, resumeIndex, stepKey, stepState } from '../logic.js';
import { speakOnce } from '../speech.js';
import { recordAnswer } from '../storage.js';
import { newSeed } from '../util.js';

const MARKS = ['①', '②', '③', '④'];

/* ---------------- course list ---------------- */
export function CourseList() {
  const { t, db, go } = useApp();
  return (
    <main className="page narrow">
      <p className="lead">{t('coursesLead')}</p>
      <ul className="rows">
        {COURSES.map((c) => {
          const n = courseDoneCount(db, c.id);
          return (
            <li key={c.id}>
              <button type="button" className="row tall" onClick={() => go('course', { course: c.id })}>
                <Ring value={n} max={STEPS_PER_COURSE} size={44} stroke={6} label={t('courseCount', { n })} />
                <span className="row-main">
                  <span className="row-title">{t(`course_${c.id}`)}</span>
                  <span className="row-sub">
                    {t('courseCount', { n })} · {t(c.level === 1 ? 'levelI' : 'levelII')}
                  </span>
                </span>
                <IconArrow size={18} />
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

/* ---------------- course detail: 10-cell stamp grid ---------------- */
function StepCell({ course, step }) {
  const { t, db, go } = useApp();
  const st = stepState(db, course, step);
  let sub = null;
  let aria = `${t('stepLabel', { n: step })}, ${t('cellNew')}`;
  if (st.kind === 'done') {
    sub = (
      <>
        <IconCheck size={14} />
        <span>{t('cellDone')}</span>
      </>
    );
    aria = `${t('stepLabel', { n: step })}, ${t('cellDone')}, ${t('quizScoreAria', { n: st.best })}`;
  } else if (st.kind === 'ready') {
    sub = <span>{t('cellReady')}</span>;
    aria = `${t('stepLabel', { n: step })}, ${t('cellReadyAria')}`;
  } else if (st.kind === 'learning') {
    sub = <span className="tabular">{`${st.seen}/10`}</span>;
    aria = `${t('stepLabel', { n: step })}, ${t('cellLearningAria', { n: st.seen })}`;
  }
  return (
    <button
      type="button"
      className={`cell is-${st.kind}`}
      style={st.kind === 'done' ? { background: `var(--step-${step})` } : undefined}
      aria-label={aria}
      onClick={() => go(st.kind === 'ready' ? 'stepquiz' : 'learn', { course, step })}
    >
      <span className="cell-n">{step}</span>
      <span className="cell-sub">{sub}</span>
      {st.kind === 'learning' ? <span className="cell-bar" style={{ width: `${(st.seen / 10) * 100}%` }} /> : null}
    </button>
  );
}

export function CourseDetail({ course }) {
  const { t, db, go } = useApp();
  const c = COURSES.find((x) => x.id === course) || { level: 1 };
  const n = courseDoneCount(db, course);
  const next = nextStep(db);
  const nextHere = next && next.course === course ? next.step : null;
  let firstOpen = null;
  for (let s = 1; s <= STEPS_PER_COURSE; s += 1) {
    if (stepState(db, course, s).kind !== 'done') {
      firstOpen = s;
      break;
    }
  }
  const target = nextHere || firstOpen;
  return (
    <main className="page narrow">
      <section className="course-head">
        <div className="course-head-copy">
          <p className="course-figure tabular">
            {n}
            <span className="course-figure-max">/10</span>
          </p>
          <p className="sm muted">
            {t(c.level === 1 ? 'levelI' : 'levelII')}
            {target ? ` · ${t('nextStepIs', { n: target })}` : ` · ${t('courseAllDone')}`}
          </p>
        </div>
        <Ring value={n} max={STEPS_PER_COURSE} size={64} stroke={8} label={t('courseCount', { n })} />
      </section>
      <div className="cells" role="list">
        {Array.from({ length: STEPS_PER_COURSE }, (_, i) => (
          <div role="listitem" key={i} className="cell-item">
            <StepCell course={course} step={i + 1} />
          </div>
        ))}
      </div>
      <p className="sm muted note">{t('stepRule')}</p>
      {target ? (
        <div className="stack">
          <button
            type="button"
            className="btn primary block"
            onClick={() => go(stepState(db, course, target).kind === 'ready' ? 'stepquiz' : 'learn', { course, step: target })}
          >
            {stepState(db, course, target).kind === 'ready' ? t('startStepQuiz') : t('continueStep', { n: target })}
            <IconArrow size={18} />
          </button>
        </div>
      ) : (
        <p className="title">{t('courseAllDone')}</p>
      )}
    </main>
  );
}

/* ---------------- vocabulary cards ---------------- */
export function Learn({ course, step, onlyIds }) {
  const { t, tp, lang, db, commit, go, speech } = useApp();
  const words = useMemo(() => {
    const all = stepWords(course, step);
    return onlyIds ? all.filter((w) => onlyIds.includes(w.id)) : all;
  }, [course, step, onlyIds]);
  // A step left half-done reopens on the card after the last one judged (e.g. 5 judged -> 6/10).
  const startAt = useMemo(() => (onlyIds ? 0 : resumeIndex(db, course, step)), [onlyIds, db, course, step]);
  // Queue of cards for this pass. A card judged "다시" is pushed to the back of the queue once
  // more (up to MAX_CYCLE appearances) so it comes back before the session ends.
  const initialQueue = useMemo(() => makeQueue(words), [words]);
  const [queue, setQueue] = useState(initialQueue);
  const [pos, setPos] = useState(() => Math.min(startAt, Math.max(0, words.length - 1)));
  const [flipped, setFlipped] = useState(false);
  // Cards judged before this session still count towards the finish summary.
  const [marks, setMarks] = useState(() => {
    const m = {};
    words.slice(0, startAt).forEach((x) => {
      const v = db.vocab[x.id];
      if (v) m[x.id] = v.known;
    });
    return m;
  }); // wordId -> true (known) / false (again)
  const [finished, setFinished] = useState(false);
  const [showOthers, setShowOthers] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const speakRef = useRef(null);
  const current = queue[pos] || null;
  const w = current ? current.word : null;
  const inReview = Boolean(current && current.cycle > 1);
  const reviewLeft = current ? queue.slice(pos).filter((x) => x.cycle > 1).length : 0;
  const rate = db.settings.rate;

  useEffect(() => () => {
    if (speakRef.current) speakRef.current.cancel();
  }, []);

  // The back of a card opens with the language you chose; the other four stay folded.
  const wordId = w ? w.id : null;
  useEffect(() => {
    setShowOthers(false);
  }, [wordId]);

  const speak = (e) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (!w) return;
    if (speaking) {
      if (speakRef.current) speakRef.current.cancel();
      setSpeaking(false);
      return;
    }
    speakRef.current = speakOnce(w.ko, rate, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const judge = (known) => {
    if (!w || !current) return;
    if (speakRef.current) speakRef.current.cancel();
    setSpeaking(false);
    const prev = db.vocab[w.id] || { seen: 0, known: false, last: 0 };
    const vocab = { ...db.vocab, [w.id]: { seen: prev.seen + 1, known, last: Date.now() } };
    const seenNow = stepWords(course, step).filter((x) => vocab[x.id] && vocab[x.id].seen > 0).length;
    const key = stepKey(course, step);
    const prevStep = db.steps[key] || { seen: 0, quizBest: 0, done: false, at: 0 };
    const steps = { ...db.steps, [key]: { ...prevStep, seen: Math.min(10, seenNow), at: Date.now() } };
    const patch = { vocab, steps };
    // Remember where the first pass stopped so the step reopens here. Review cards are not
    // part of that position: the pass already reached 10, so leaving mid-review reopens at 1.
    if (!onlyIds && current.cycle === 1) {
      patch.learn = { ...(db.learn || {}), [key]: Math.min(words.length, pos + 1) };
    }
    commit(patch);
    setMarks((m) => ({ ...m, [w.id]: known }));
    setFlipped(false);

    const next = queueJudge(queue, pos, known);
    if (next.queue !== queue) setQueue(next.queue);
    if (next.done) setFinished(true);
    else setPos(next.pos);
  };

  if (words.length === 0) {
    return (
      <main className="page narrow">
        <p className="muted">{t('noWords')}</p>
      </main>
    );
  }

  if (finished) {
    const knownN = Object.values(marks).filter(Boolean).length;
    const againIds = Object.keys(marks).filter((id) => !marks[id]);
    const st = stepState(db, course, step);
    return (
      <main className="page narrow">
        <div className="finish-card">
          <p className="hero tabular">{`${knownN}/${words.length}`}</p>
          <p className="title">{t('learnDone', { known: knownN, total: words.length })}</p>
          <p className="muted">
            {againIds.length > 0 ? tp('againCount', againIds.length) : t('learnAllKnown')}
          </p>
          {queue.some((x) => x.cycle > 1) ? <p className="sm muted">{t('reviewDone')}</p> : null}
        </div>
        <div className="stack">
          {st.kind !== 'new' && st.kind !== 'learning' ? (
            <button type="button" className="btn primary block" onClick={() => go('stepquiz', { course, step })}>
              {t('startStepQuiz')}
              <IconArrow size={18} />
            </button>
          ) : null}
          {againIds.length > 0 ? (
            <button type="button" className="btn block" onClick={() => go('learn', { course, step, only: againIds })}>
              {t('reviewAgain')}
            </button>
          ) : null}
          <button type="button" className="btn block" onClick={() => go('course', { course })}>
            {t('backToCourse')}
          </button>
        </div>
      </main>
    );
  }

  const flip = () => setFlipped((f) => !f);
  const others = ['ko', 'en', 'ja', 'zh', 'vi'].filter((c) => c !== lang);
  const voiceOff = !speech.supported;
  return (
    <>
      <main className="page narrow with-bar">
        <div className="session-top">
          <span className="count tabular">{`${pos + 1}/${queue.length}`}</span>
          <span className="chip">{t(`course_${course}`)}</span>
          <span className="chip">{t('stepLabel', { n: step })}</span>
          {inReview ? <span className="chip chip-review">{t('reviewBadge', { n: reviewLeft })}</span> : null}
        </div>
        <Bar value={pos} max={queue.length} label={t('progress')} />
        <div
          className={`flip${flipped ? ' is-flipped' : ''}`}
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={`${w.ko} - ${t('flipHint')}`}
          onClick={flip}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              flip();
            }
          }}
        >
          <div className="flip-inner">
            <div className="flip-face front" aria-hidden={flipped}>
              <button
                type="button"
                className={`card-speak${speaking ? ' is-on' : ''}`}
                style={flipped ? { visibility: 'hidden' } : undefined}
                onClick={speak}
                aria-label={speaking ? t('speakStop') : t('speakWord', { word: w.ko })}
                tabIndex={flipped ? -1 : 0}
              >
                {speaking ? <PlayingBars /> : <IconSpeaker size={18} />}
              </button>
              <span className="word">{w.ko}</span>
              <span className="sm muted">
                {t(`pos_${w.pos}`)} · {w.rom}
              </span>
              <span className="cap muted hint">{t('flipHint')}</span>
            </div>
            <div className="flip-face back" aria-hidden={!flipped}>
              <span className="word small">{w.ko}</span>
              <span className="sm muted">
                {t(`pos_${w.pos}`)} · {t('roman')}: {w.rom}
              </span>
              <dl className="means">
                <div className="mean main">
                  <dt>{LANG_NAMES[lang]}</dt>
                  <dd>{w.mean[lang]}</dd>
                </div>
              </dl>
              <button
                type="button"
                className="lang-toggle"
                aria-expanded={showOthers}
                tabIndex={flipped ? 0 : -1}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowOthers((v) => !v);
                }}
              >
                {showOthers ? t('hideOtherLangs') : t('showOtherLangs')}
              </button>
              {showOthers ? (
                <dl className="means">
                  {others.map((c) => (
                    <div className="mean" key={c}>
                      <dt>{LANG_NAMES[c]}</dt>
                      <dd>{w.mean[c]}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              <div className="example">
                <span className="cap muted">{t('example')}</span>
                <span className="lg">{w.ex}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="tools">
          <button type="button" className={`btn${speaking ? ' is-on' : ''}`} disabled={voiceOff} onClick={speak}>
            {speaking ? <PlayingBars /> : <IconSpeaker />}
            {speaking ? t('speakPlaying') : t('speak')}
          </button>
          {!speech.supported ? <p className="sm muted">{t('speakOff')}</p> : null}
          {speech.supported && speech.hasKo === false ? <p className="sm muted">{t('speakNoVoice')}</p> : null}
        </div>
      </main>
      <div className="bottom-bar">
        <div className="bar-row">
          <button type="button" className="btn" onClick={() => judge(false)}>
            {t('again')}
          </button>
          <button type="button" className="btn primary" onClick={() => judge(true)}>
            {t('gotIt')}
          </button>
        </div>
      </div>
    </>
  );
}

/* ---------------- Step check quiz (choose the meaning) ---------------- */
export function StepQuiz({ course, step }) {
  const { t, lang, db, commit, go, speech } = useApp();
  const [seed, setSeed] = useState(() => newSeed());
  const quiz = useMemo(() => buildStepQuiz(course, step, lang, seed), [course, step, lang, seed]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const speakRef = useRef(null);
  const wasDone = useRef(stepState(db, course, step).kind === 'done');
  const words = stepWords(course, step);

  // The option list is built from the selected language, so a language switch starts this check over.
  useEffect(() => {
    setSeed(newSeed());
    setIdx(0);
    setPicked(null);
    setSubmitted(false);
    setScore(0);
    setFinished(false);
  }, [lang]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [idx, finished]);

  useEffect(() => () => {
    if (speakRef.current) speakRef.current.cancel();
  }, []);

  if (words.length === 0 || quiz.length === 0) {
    return (
      <main className="page narrow">
        <p className="muted">{t('noWords')}</p>
      </main>
    );
  }

  const q = quiz[idx];
  const word = words.find((x) => x.id === q.wordId);
  const ok = submitted && picked === q.ans;

  const speak = () => {
    if (!word) return;
    if (speaking) {
      if (speakRef.current) speakRef.current.cancel();
      setSpeaking(false);
      return;
    }
    speakRef.current = speakOnce(word.ko, db.settings.rate, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const submit = () => {
    if (picked === null || submitted) return;
    const good = picked === q.ans;
    setSubmitted(true);
    if (good) setScore((s) => s + 1);
    commit({ stats: recordAnswer(db.stats, good) });
  };
  const next = () => {
    if (idx + 1 < quiz.length) {
      setIdx(idx + 1);
      setPicked(null);
      setSubmitted(false);
    } else {
      const key = stepKey(course, step);
      const prev = db.steps[key] || { seen: 0, quizBest: 0, done: false, at: 0 };
      const best = Math.max(prev.quizBest, score);
      const done = prev.done || best >= PASS_SCORE;
      commit({ steps: { ...db.steps, [key]: { seen: Math.max(prev.seen, 10), quizBest: best, done, at: Date.now() } } });
      setFinished(true);
    }
  };

  if (finished) {
    const passed = score >= PASS_SCORE;
    return (
      <main className="page narrow">
        <div className={`stamp-card${passed ? ' is-pass' : ''}`} style={passed ? { background: `var(--step-${step})` } : undefined}>
          <span className="stamp-check" aria-hidden="true">
            {passed ? <IconCheck size={34} /> : null}
          </span>
          <p className="hero tabular">{`${score}/${quiz.length}`}</p>
          <p className="title">
            {passed ? t('stepCompleted', { n: step }) : t('stepNotYet', { need: PASS_SCORE })}
          </p>
        </div>
        <div className="stack">
          {passed ? (
            <button type="button" className="btn primary block" onClick={() => go('course', { course })}>
              {t('backToCourse')}
            </button>
          ) : (
            <>
              <button type="button" className="btn primary block" onClick={() => go('learn', { course, step })}>
                {t('reviewWords')}
              </button>
              <button type="button" className="btn block" onClick={() => go('course', { course })}>
                {t('backToCourse')}
              </button>
            </>
          )}
        </div>
        {wasDone.current && !passed ? <p className="sm muted note">{t('keepsDone')}</p> : null}
      </main>
    );
  }

  return (
    <>
      <main className="page narrow with-bar">
        <div className="session-top">
          <span className="count tabular">{`${idx + 1}/${quiz.length}`}</span>
          <span className="chip">{t('stepQuizTag')}</span>
        </div>
        <Bar value={idx + (submitted ? 1 : 0)} max={quiz.length} label={t('progress')} />
        <p className="sm muted ask">{t('pickMeaning')}</p>
        <div className="quiz-word-row">
          <p className="word quiz-word">{word.ko}</p>
          <button
            type="button"
            className={`card-speak${speaking ? ' is-on' : ''}`}
            onClick={speak}
            disabled={!speech.supported}
            aria-label={speaking ? t('speakStop') : t('speakWord', { word: word.ko })}
          >
            {speaking ? <PlayingBars /> : <IconSpeaker size={18} />}
          </button>
        </div>
        <ul className="opts" role="radiogroup" aria-label={t('pickMeaning')}>
          {q.opts.map((o, i) => {
            const chosen = picked === i;
            let cls = 'opt';
            if (!submitted && chosen) cls += ' selected';
            if (submitted && i === q.ans) cls += ' is-answer';
            if (submitted && chosen && i !== q.ans) cls += ' is-mine';
            return (
              <li key={i} role="presentation">
                <button type="button" role="radio" aria-checked={chosen} className={cls} disabled={submitted} onClick={() => setPicked(i)}>
                  <span className="mark">{MARKS[i]}</span>
                  <span className="opt-text">{o}</span>
                  {submitted && i === q.ans ? (
                    <span className="opt-tag good">
                      <IconCheck size={16} />
                      {t('tagCorrect')}
                    </span>
                  ) : null}
                  {submitted && chosen && i !== q.ans ? <span className="opt-tag bad">{t('tagMine')}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
        {submitted ? (
          <section className="feedback" aria-live="polite">
            <p className={`verdict ${ok ? 'good' : 'bad'}`}>{ok ? t('correct') : t('wrongWithAnswer', { n: MARKS[q.ans] })}</p>
            <p className="lg">{`${word.ko} = ${meaningOf(word, lang)}`}</p>
          </section>
        ) : null}
      </main>
      <div className="bottom-bar">
        {!submitted && picked === null ? <p className="cap muted bar-hint">{t('pickOne')}</p> : null}
        <div className="bar-row">
          {submitted ? (
            <button type="button" className="btn primary" onClick={next}>
              {idx + 1 >= quiz.length ? t('seeResult') : t('next')}
            </button>
          ) : (
            <button type="button" className="btn primary" disabled={picked === null} onClick={submit}>
              {t('submit')}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
