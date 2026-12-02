import { useApp, Ring, Bar, IconArrow } from '../ui.jsx';
import { COURSES, STEPS_PER_COURSE, QUESTIONS } from '../data.js';
import { stepState, nextStep, learnPos, courseDoneCount, totalDone } from '../logic.js';
import { visibleStreak } from '../storage.js';

// One small numbered square in the 60-cell map. The whole course row is the button,
// so these stay decorative for screen readers (the row carries "3/10 done").
export function MiniCell({ done, n }) {
  return (
    <span
      className={`mini${done ? ' is-done' : ''}`}
      style={done ? { background: `var(--step-${n})` } : undefined}
      aria-hidden="true"
    >
      {n}
    </span>
  );
}

export default function Home() {
  const { t, tp, db, go } = useApp();
  const stats = db.stats;
  const goal = db.settings.goal;
  const streak = visibleStreak(stats);
  const acc = stats.solved > 0 ? Math.round((stats.correct / stats.solved) * 100) : null;
  const next = nextStep(db);
  const wrongCount = Object.keys(db.wrong).length;
  const done = totalDone(db);
  const total = COURSES.length * STEPS_PER_COURSE;
  const pct = Math.round((done / total) * 100);
  const goalDone = stats.solved >= goal;
  const firstVisit =
    Object.keys(db.vocab).length === 0 &&
    Object.keys(db.steps).length === 0 &&
    stats.solved === 0 &&
    stats.last === '';

  let nextInfo = null;
  if (next) {
    const st = stepState(db, next.course, next.step);
    // Show the same point the card session will resume on, not just the count of words ever seen.
    const pos = Math.max(st.seen, learnPos(db, next.course, next.step));
    nextInfo = { ...next, pos, remain: Math.max(0, 10 - pos), kind: st.kind, seen: st.seen };
  }

  return (
    <main className="page home">
      {db.meta.v1Failed ? (
        <p className="notice" role="status">
          {t('v1Failed')}
        </p>
      ) : null}
      <div className="home-grid">
        <div className="home-left">
          <section className="today-panel" aria-label={t('todayTitle')}>
            <div className="today-main">
              <div className="today-copy">
                <p className="today-label">{t('todayTitle')}</p>
                <p className="today-figure tabular">
                  {stats.solved}
                  <span className="today-goal">/{goal}</span>
                </p>
                <p className="today-sub">{acc === null ? t('accNone') : t('accToday', { n: acc })}</p>
              </div>
              <Ring
                value={stats.solved}
                max={goal}
                size={78}
                stroke={8}
                tone="dark"
                label={t('todayCount', { n: stats.solved, goal })}
              />
            </div>
            <div className="today-pills">
              <span className={`pill${streak > 0 ? ' is-streak' : ''}`}>
                {streak > 0 ? t('streak', { n: streak }) : t('streakNone')}
              </span>
              {goalDone ? <span className="pill">{t('goalDone')}</span> : null}
            </div>
          </section>

          <section className="surface cont" aria-label={t('continueTitle')}>
            {nextInfo ? (
              <>
                <p className="cap muted">{t('continueTitle')}</p>
                <p className="title">
                  {firstVisit
                    ? t('firstVisit')
                    : `${t(`course_${nextInfo.course}`)} · ${t('stepLabel', { n: nextInfo.step })}`}
                </p>
                <p className="sm muted">
                  {firstVisit
                    ? `${t(`course_${nextInfo.course}`)} · ${t('stepLabel', { n: nextInfo.step })}`
                    : tp('remainWords', nextInfo.remain)}
                </p>
                <Bar value={nextInfo.pos} max={10} label={t('progress')} />
                <button
                  type="button"
                  className="btn primary block"
                  onClick={() =>
                    go(nextInfo.kind === 'ready' ? 'stepquiz' : 'learn', { course: nextInfo.course, step: nextInfo.step })
                  }
                >
                  {nextInfo.kind === 'ready' ? t('startStepQuiz') : t('continueLearn')}
                  <IconArrow size={18} />
                </button>
              </>
            ) : (
              <p className="title">{t('allDone')}</p>
            )}
          </section>

          <button type="button" className="exam-cta" onClick={() => go('exam')}>
            <span className="exam-cta-body">
              <span className="row-title">{t('startExam')}</span>
              <span className="row-sub">{t('examCtaSub', { n: QUESTIONS.length })}</span>
            </span>
            <IconArrow size={18} />
          </button>

          <ul className="rows">
            <li>
              <button type="button" className="row" onClick={() => go('wrong')}>
                <span className="row-main">
                  <span className="row-title">{t('wrongNote')}</span>
                  <span className="row-sub">{tp('wrongCount', wrongCount)}</span>
                </span>
                <IconArrow size={18} />
              </button>
            </li>
            <li>
              <button type="button" className="row" onClick={() => go('settings')}>
                <span className="row-main">
                  <span className="row-title">{t('title_settings')}</span>
                </span>
                <IconArrow size={18} />
              </button>
            </li>
          </ul>
        </div>

        <section className="surface map" aria-label={t('mapTitle')}>
          <div className="map-head">
            <h2 className="title">{t('mapTitle')}</h2>
            <span className="sm muted tabular">
              {t('mapCount', { done, total })} · {pct}%
            </span>
          </div>
          <ul className="map-list">
            {COURSES.map((c) => (
              <li key={c.id}>
                <button type="button" className="map-row" onClick={() => go('course', { course: c.id })}>
                  <span className="map-name">
                    <span>{t(`course_${c.id}`)}</span>
                    <span className="sm muted tabular">{t('courseCount', { n: courseDoneCount(db, c.id) })}</span>
                  </span>
                  <span className="map-strip">
                    {Array.from({ length: STEPS_PER_COURSE }, (_, i) => (
                      <MiniCell key={i} n={i + 1} done={stepState(db, c.id, i + 1).kind === 'done'} />
                    ))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn block" onClick={() => go('courses')}>
            {t('allCourses')}
          </button>
        </section>
      </div>

      {/* Companion paperback (Amazon) — the one paid item on the page, kept below the free practice tools. */}
      <a
        className="book-card"
        href="https://www.amazon.com/dp/B0HTCM6XDZ"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span className="book-card-kicker">{t('bookKicker')}</span>
        <span className="book-card-title">K-Drama Korean: 100 Essential Everyday Expressions &amp; Hangul Writing Workbook</span>
        <span className="book-card-sub">Paperback Workbook · Free Audio QR Inside (Amazon)</span>
        <span className="book-card-cta">
          {t('bookCta')}
          <IconArrow size={16} />
          <span className="sr-only">({t('bookNewWindow')})</span>
        </span>
      </a>
    </main>
  );
}
