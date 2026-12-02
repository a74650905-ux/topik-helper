import { useEffect, useRef, useState } from 'react';
import { useApp, Bar, IconArrow, IconCheck, IconClock, IconPause, IconPlay, Marked, PlayingBars } from '../ui.jsx';
import { QUESTION_BY_ID, READ_INSTR, READ_TYPES, LISTEN_TYPES, TIER_IDS, TIERS, tierCounts, typePool } from '../data.js';
import { MODES, buildSession, displayAnswer, displayOptions, modeCount, modeMinutes, typeStats, areaStats } from '../logic.js';
import { estimateSeconds, speakLines, stopSpeech } from '../speech.js';
import { recordAnswer } from '../storage.js';
import { mmss, newSeed } from '../util.js';

const MARKS = ['①', '②', '③', '④'];

/* ---------------- passage / review pieces ---------------- */
export function Passage({ q }) {
  const instr = q.setId ? '' : READ_INSTR[q.type];
  let body = q.body || '';
  let given = null;
  if (q.type === 'insert') {
    const nl = body.indexOf('\n');
    if (nl > 0) {
      given = body.slice(0, nl);
      body = body.slice(nl + 1);
    }
  }
  return (
    <div className="passage">
      {instr ? <p className="instr">{instr}</p> : null}
      {given ? <p className="given">{given}</p> : null}
      <div className="body" tabIndex={0} role="region" aria-label={instr || q.prompt || 'text'}>
        <Marked text={body} />
      </div>
    </div>
  );
}

function Script({ q }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  if (!q.lines) return null;
  return (
    <div className="script">
      <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? t('hideScript') : t('showScript')}
      </button>
      {open ? (
        <ul className="script-lines">
          {q.lines.map((l, i) => (
            <li key={i}>
              <span className="who">{l.who}</span> {l.text}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

// Compact review of one answered question (used by results and the wrong-answer notebook).
export function Review({ q, picked }) {
  const { t, lang, db } = useApp();
  const showScript = q.area === 'listen' && db.settings.showScript === 'after';
  return (
    <div className="review">
      <p className="chips">
        <span className="chip">{t(`type_${q.type}`)}</span>
        <span className="chip">{t(q.area === 'listen' ? 'area_listen' : 'area_read')}</span>
      </p>
      {q.area === 'read' ? <Passage q={q} /> : <p className="lg">{q.stem}</p>}
      {q.prompt ? <p className="prompt">{q.prompt}</p> : null}
      <p className="sm">
        <span className="tag-bad">{t('tagMine')}</span> {typeof picked === 'number' && q.opts[picked] !== undefined ? q.opts[picked] : '-'}
      </p>
      <p className="sm">
        <span className="tag-good">{t('tagCorrect')}</span> {q.opts[q.ans]}
      </p>
      <p className="sm explain">{q.ex[lang] || q.ex.ko}</p>
      {showScript ? <Script q={q} /> : null}
    </div>
  );
}

/* ---------------- mode selection ---------------- */
// Remember the track while the tab is open, so backing out of a test returns to the same level.
let lastTier = 'b';

export function ExamSelect() {
  const { t, tp, db, go, speech, setSession } = useApp();
  const [tier, setTierState] = useState(lastTier);
  const setTier = (id) => {
    lastTier = id;
    setTierState(id);
  };
  const listenBlocked = !speech.supported || speech.hasKo === false;
  const counts = tierCounts(tier);
  // The bank total is summed from the same data the sessions are built from, so the
  // headline number can never drift from the items actually shipped.
  const bank = TIER_IDS.map((id) => ({ id, total: tierCounts(id).total }));
  const bankTotal = bank.reduce((sum, x) => sum + x.total, 0);
  const bankList = bank.map((x) => `${t(`tier_${x.id}`)} ${x.total}`).join(' · ');
  const tierMeta = TIERS.find((x) => x.id === tier) || TIERS[0];

  const start = (cfg) => {
    const s = buildSession({ ...cfg, wrong: db.wrong, seed: newSeed() });
    if (s.items.length === 0) return;
    setSession(s);
    go('q');
  };

  return (
    <main className="page narrow">
      <p className="lead">{t('examLead')}</p>

      <div className="tier-seg" role="group" aria-label={t('pickTier')}>
        {TIER_IDS.map((id) => (
          <button
            key={id}
            type="button"
            className="seg-btn tier-btn"
            aria-pressed={tier === id}
            onClick={() => setTier(id)}
          >
            <span className="tier-name">{t(`tier_${id}`)}</span>
            <span className="tier-sub">{t(`tierExam_${id}`)}</span>
          </button>
        ))}
      </div>

      <p className="sm muted tabular exam-range">{t('examTotal', { n: bankTotal, list: bankList })}</p>

      <p className="sm muted exam-range">
        {t('examRange', { l: counts.listen, r: counts.read, n: counts.total })}
        {tier === 'b' ? '' : ` · ${t('examNoWriting')}`}
      </p>

      <ul className="mode-list">
        {MODES.map((m) => {
          const n = modeCount(tier, m.id);
          const min = modeMinutes(tier, m.id);
          const blocked = listenBlocked && (m.id === 'listen' || m.id === 'all');
          return (
            <li key={m.id}>
              <button
                type="button"
                className="mode-row"
                disabled={blocked}
                onClick={() => start({ kind: 'exam', tier, mode: m.id, skipListen: listenBlocked })}
              >
                <span className="mode-level tabular" aria-hidden="true">{n}</span>
                <span className="mode-main">
                  <span className="mode-title">{t(`mode_${m.id}`)}</span>
                  <span className="mode-sub tabular">
                    {m.id === 'quick' ? t('modeQuickSub') : t('modeMeta', { n, min })}
                  </span>
                  {m.id === 'quick' ? null : m.id === 'all' ? (
                    <span className="mode-real">
                      {t('realAll', { n: counts.total, lm: tierMeta.listenMin, rm: tierMeta.readMin })}
                    </span>
                  ) : (
                    <span className="mode-real">{t('realExamLine', { n, min })}</span>
                  )}
                </span>
                <IconArrow size={18} />
              </button>
            </li>
          );
        })}
      </ul>
      {listenBlocked ? (
        <p className="notice" role="status">
          {t('listenBlocked')}
        </p>
      ) : null}

      <details className="types">
        <summary>{t('typePractice')}</summary>
        <ul className="rows">
          {[...READ_TYPES.map((x) => x.code), ...LISTEN_TYPES].map((code) => {
            const count = typePool(code, tier).length;
            const isListen = code.startsWith('l_');
            const blocked = isListen && listenBlocked;
            return (
              <li key={code}>
                <button
                  type="button"
                  className="row"
                  disabled={blocked || count === 0}
                  onClick={() => start({ kind: 'type', type: code, tier })}
                >
                  <span className="row-main">
                    <span className="row-title">{t(`type_${code}`)}</span>
                    <span className="row-sub">
                      {t(isListen ? 'area_listen' : 'area_read')} · {tp('questionCount', count)}
                    </span>
                  </span>
                  <IconArrow size={18} />
                </button>
              </li>
            );
          })}
        </ul>
      </details>
    </main>
  );
}

/* ---------------- listening player (Web Speech API, 2 plays) ---------------- */
function Player({ q, session }) {
  const { t, db, speech, setSession } = useApp();
  const max = 2;
  const used = session.plays[q.id] || 0;
  const left = Math.max(0, max - used);
  const free = session.done; // after grading you can replay without limit (study mode)
  const rate = db.settings.rate;
  const [state, setState] = useState('idle'); // idle | playing | done | error
  const [elapsed, setElapsed] = useState(0);
  const [total, setTotal] = useState(() => estimateSeconds(q.lines, rate));
  const t0 = useRef(0);
  const timer = useRef(null);
  const cancel = useRef(null);

  useEffect(
    () => () => {
      clearInterval(timer.current);
      if (cancel.current) cancel.current.cancel();
      stopSpeech();
    },
    []
  );

  const unavailable = !speech.supported || speech.hasKo === false;
  // While it is playing the button becomes a stop button, so it must stay enabled (0 plays left is fine then).
  const canPlay = state === 'playing' || ((free || left > 0) && !unavailable);

  const fail = () => {
    clearInterval(timer.current);
    setState('error');
    if (!free) setSession((s) => ({ ...s, plays: { ...s.plays, [q.id]: Math.max(0, (s.plays[q.id] || 1) - 1) } }));
  };

  const play = () => {
    if (state === 'playing') {
      if (cancel.current) cancel.current.cancel();
      clearInterval(timer.current);
      setState('done');
      return;
    }
    if (!canPlay) return;
    setElapsed(0);
    setState('playing');
    t0.current = Date.now();
    clearInterval(timer.current);
    timer.current = setInterval(() => setElapsed((Date.now() - t0.current) / 1000), 250);
    if (!free) setSession((s) => ({ ...s, plays: { ...s.plays, [q.id]: (s.plays[q.id] || 0) + 1 } }));
    cancel.current = speakLines(q.lines, rate, {
      onEnd: () => {
        clearInterval(timer.current);
        const real = (Date.now() - t0.current) / 1000;
        if (real < 1.2) {
          // Finished instantly: the device did not really speak. Treat it as a failure and give the play back.
          fail();
          return;
        }
        setTotal(real);
        setElapsed(real);
        setState('done');
      },
      onError: fail,
    });
  };

  const shownTotal = Math.max(total, elapsed);
  return (
    <div className="player">
      <button
        type="button"
        className={`play-btn${state === 'playing' ? ' is-on' : ''}`}
        disabled={!canPlay}
        onClick={play}
        aria-label={state === 'playing' ? t('playStop') : t('playAria', { n: free ? max : left })}
      >
        {state === 'playing' ? <PlayingBars /> : <IconPlay size={26} />}
      </button>
      <div className="player-info">
        <p className="player-label">{state === 'playing' ? t('playing') : state === 'done' ? t('playDone') : t('play')}</p>
        <p className="sm muted">{free ? t('playsFree') : t('playsLeft', { n: left, max })}</p>
        <Bar value={elapsed} max={shownTotal} label={t('playProgress')} />
        <p className="sm tabular muted">
          {mmss(elapsed)} / {mmss(shownTotal)}
        </p>
      </div>
      <div className="sr-only" aria-live="polite">
        {state === 'playing' ? t('srPlaying') : state === 'done' ? t('srDone') : ''}
      </div>
      {state === 'error' ? <p className="sm bad-text player-msg">{t('playFailed')}</p> : null}
      {unavailable ? <p className="sm muted player-msg">{t('listenBlocked')}</p> : null}
    </div>
  );
}

/* ---------------- question screen (reading + listening) ---------------- */
export function QuestionScreen() {
  const { t, lang, db, commit, session, setSession, go } = useApp();
  const feedbackRef = useRef(null);
  const item = session.items[session.idx];
  const q = item ? QUESTION_BY_ID[item.qid] : null;

  /* Countdown for the mock exam. The budget is the real section time of the track
     (e.g. 100 min for a full 초급 paper); quick practice has no clock. Pausing stores
     the moment it stopped, so the remaining time survives moving between questions. */
  const examMin = session.kind === 'exam' ? modeMinutes(session.tier, session.mode) : 0;
  const timed = examMin > 0;
  const totalMs = examMin * 60000;
  const pausedAt = session.pausedAt || null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!timed || session.timeUp) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [timed, session.timeUp, pausedAt]);
  const spentMs = Math.max(0, (pausedAt || now) - (session.startedAt || now) - (session.pauseMs || 0));
  const leftMs = timed ? Math.max(0, totalMs - spentMs) : 0;
  const lowTime = timed && leftMs <= 60000 && leftMs > 0;

  // Out of time: stop the clock once and show the result for what was answered.
  useEffect(() => {
    if (!timed || session.timeUp || leftMs > 0) return;
    setSession((s) => ({ ...s, timeUp: true, pausedAt: null }));
    go('result');
  }, [timed, session.timeUp, leftMs, setSession, go]);

  useEffect(() => {
    if (session.done && feedbackRef.current && feedbackRef.current.scrollIntoView) {
      feedbackRef.current.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
  }, [session.done, session.idx]);

  if (!q) {
    return (
      <main className="page narrow">
        <p className="title">{t('noQuestions')}</p>
        <button type="button" className="btn block" onClick={() => go('exam')}>
          {t('title_exam')}
        </button>
      </main>
    );
  }

  const togglePause = () => {
    if (!timed || session.timeUp) return;
    if (pausedAt) {
      setSession({ ...session, pausedAt: null, pauseMs: (session.pauseMs || 0) + (Date.now() - pausedAt) });
    } else {
      setSession({ ...session, pausedAt: Date.now() });
    }
  };

  const opts = displayOptions(q, item);
  const ansD = displayAnswer(q, item);
  const total = session.items.length;
  const submitted = session.done;
  const ok = submitted && session.picked === ansD;
  const isLast = session.idx + 1 >= total;

  const pick = (i) => {
    if (!submitted) setSession({ ...session, picked: i });
  };

  const submit = () => {
    if (submitted || session.picked === null) return;
    const good = session.picked === ansD;
    const orig = item.perm[session.picked];
    const wrong = { ...db.wrong };
    if (!good) {
      wrong[q.id] = { qid: q.id, tier: q.tier, level: q.tier === 'b' ? 1 : 2, area: q.area, type: q.type, picked: orig, at: Date.now(), reviewAt: null };
    } else if (wrong[q.id]) {
      delete wrong[q.id]; // answered correctly this time
    }
    commit({ stats: recordAnswer(db.stats, good), wrong });
    setSession({ ...session, done: true, answers: [...session.answers, { qid: q.id, picked: orig, ok: good }] });
  };

  const next = () => {
    if (!isLast) {
      setSession({ ...session, idx: session.idx + 1, picked: null, done: false });
    } else {
      go('result');
    }
  };

  return (
    <>
      <main className="page narrow with-bar">
        <div className="session-top">
          <span className="count tabular">{`${session.idx + 1}/${total}`}</span>
          <span className="chip">{t(`tier_${q.tier}`)}</span>
          <span className="chip tabular">{t('itemNo', { n: q.no })}</span>
          <span className="chip">{t(`area_${q.area}`)}</span>
          <span className="chip">{t(`type_${q.type}`)}</span>
          {timed ? (
            <span
              className={`timer${lowTime ? ' is-low' : ''}${pausedAt ? ' is-paused' : ''}`}
              role="timer"
              aria-label={t('timerAria', { time: mmss(Math.ceil(leftMs / 1000)) })}
            >
              {pausedAt ? <IconPause size={14} /> : <IconClock size={14} />}
              <span className="tabular">{mmss(Math.ceil(leftMs / 1000))}</span>
            </span>
          ) : null}
          {timed && !session.timeUp ? (
            <button type="button" className="timer-toggle" aria-pressed={Boolean(pausedAt)} onClick={togglePause}>
              {pausedAt ? t('timerResume') : t('timerPause')}
            </button>
          ) : null}
        </div>
        <Bar value={session.idx + (submitted ? 1 : 0)} max={total} label={t('progress')} />
        {pausedAt && !session.timeUp ? <p className="sm muted timer-note">{t('timerPausedNote')}</p> : null}

        {q.area === 'read' ? (
          <>
            <Passage q={q} />
            {q.prompt ? <p className="prompt">{q.prompt}</p> : null}
          </>
        ) : (
          <>
            <p className="instr-line">{q.stem}</p>
            <Player key={q.id} q={q} session={session} />
          </>
        )}

        <ul className="opts" role="radiogroup" aria-label={t(`type_${q.type}`)}>
          {opts.map((o, i) => {
            const chosen = session.picked === i;
            let cls = 'opt';
            if (!submitted && chosen) cls += ' selected';
            if (submitted && i === ansD) cls += ' is-answer';
            if (submitted && chosen && i !== ansD) cls += ' is-mine';
            return (
              <li key={i} role="presentation">
                <button type="button" role="radio" aria-checked={chosen} className={cls} disabled={submitted} onClick={() => pick(i)}>
                  {/* Insert-type options are the marks themselves (①~④), so do not print a second one. */}
                  <span className="mark" aria-hidden="true">
                    {/^[①②③④]/.test(String(o)) ? '' : MARKS[i]}
                  </span>
                  <span className="opt-text">{o}</span>
                  {submitted && i === ansD ? (
                    <span className="opt-tag good">
                      <IconCheck size={16} />
                      {t('tagCorrect')}
                    </span>
                  ) : null}
                  {submitted && chosen && i !== ansD ? <span className="opt-tag bad">{t('tagMine')}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>

        {submitted ? (
          <section className="feedback" aria-live="polite" ref={feedbackRef}>
            <p className={`verdict ${ok ? 'good' : 'bad'}`}>{ok ? t('correct') : t('wrongWithAnswer', { n: MARKS[ansD] })}</p>
            <p className="cap muted">{t('explanation')}</p>
            <p>{q.ex[lang] || q.ex.ko}</p>
            {q.area === 'listen' && db.settings.showScript === 'after' ? <Script q={q} /> : null}
          </section>
        ) : null}
      </main>
      <div className="bottom-bar">
        {!submitted && session.picked === null ? <p className="cap muted bar-hint">{t('pickOne')}</p> : null}
        <div className="bar-row">
          {submitted ? (
            <button type="button" className="btn primary" onClick={next}>
              {isLast ? t('seeResult') : t('next')}
            </button>
          ) : (
            <button type="button" className="btn primary" disabled={session.picked === null} onClick={submit}>
              {t('submit')}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/* ---------------- result ---------------- */
export function ResultScreen() {
  const { t, db, go, goHome, session, setSession } = useApp();
  const total = session.answers.length;
  const correct = session.answers.filter((a) => a.ok).length;
  const rate = total > 0 ? Math.round((correct / total) * 100) : 0;
  const byType = typeStats(session.answers);
  const byArea = areaStats(session.answers);
  const misses = session.answers.filter((a) => !a.ok);
  const showAreas = (session.area === 'all' || session.area === 'mix') && byArea.listen.total > 0 && byArea.read.total > 0;
  const name =
    session.kind === 'exam'
      ? `${t(`tier_${session.tier}`)} · ${t(`mode_${session.mode || 'all'}`)}`
      : session.kind === 'type'
        ? `${t(`tier_${session.tier}`)} · ${t(`type_${session.type}`)}`
        : t('wrongNote');

  const retry = () => {
    const s = buildSession({
      kind: session.kind,
      tier: session.tier,
      mode: session.mode,
      type: session.type,
      wrong: db.wrong,
      seed: newSeed(),
    });
    if (s.items.length === 0) return;
    setSession(s);
    go('q');
  };

  return (
    <main className="page narrow">
      <div className="result-head">
        <p className="sm muted">{t('resultFor', { name })}</p>
        <p className="hero tabular result-score">{t('scoreLine', { c: correct, n: total })}</p>
        <p className="lg">{t('rateLine', { r: rate })}</p>
        {session.timeUp ? <p className="notice">{t('timeUpNote')}</p> : null}
      </div>

      {showAreas ? (
        <section className="surface">
          <h2 className="title">{t('byArea')}</h2>
          <ul className="type-rows">
            {['listen', 'read'].map((a) => (
              <li key={a}>
                <div className="type-row-head">
                  <span>{t(`area_${a}`)}</span>
                  <span className="tabular">{`${byArea[a].ok}/${byArea[a].total}`}</span>
                </div>
                <Bar value={byArea[a].ok} max={byArea[a].total} label={t(`area_${a}`)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {Object.keys(byType).length > 0 ? (
        <section className="surface">
          <h2 className="title">{t('byType')}</h2>
          <ul className="type-rows">
            {Object.keys(byType).map((code) => (
              <li key={code}>
                <div className="type-row-head">
                  <span>{t(`type_${code}`)}</span>
                  <span className="tabular">{`${byType[code].ok}/${byType[code].total}`}</span>
                </div>
                <Bar value={byType[code].ok} max={byType[code].total} label={t(`type_${code}`)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <h2 className="title section-gap">{t('wrongItems')}</h2>
      {misses.length === 0 ? (
        <p className="muted">{t('noWrongItems')}</p>
      ) : (
        <div className="review-list">
          {misses.map((m) => {
            const q = QUESTION_BY_ID[m.qid];
            return q ? (
              <div className="surface" key={m.qid}>
                <Review q={q} picked={m.picked} />
              </div>
            ) : null;
          })}
        </div>
      )}

      <div className="stack">
        {misses.length > 0 ? (
          <button type="button" className="btn primary block" onClick={() => go('wrong')}>
            {t('toWrongNote')}
          </button>
        ) : null}
        {session.kind !== 'wrong' ? (
          <button type="button" className="btn block" onClick={retry}>
            {t('retryMode')}
          </button>
        ) : null}
        <button type="button" className="btn block" onClick={goHome}>
          {t('toHome')}
        </button>
      </div>
    </main>
  );
}
