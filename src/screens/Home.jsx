import { useApp, Ring, IconArrow } from '../ui.jsx';
import { COURSES, STEPS_PER_COURSE } from '../data.js';
import { stepState, nextStep, courseDoneCount, totalDone } from '../logic.js';
import { visibleStreak } from '../storage.js';

// Small square for one Step in the 60-cell map: only completed cells are filled.
export function MiniCell({ done, n }) {
  return <span className={`mini${done ? ' is-done' : ''}`} style={done ? { background: `var(--step-${n})` } : undefined} />;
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
  const firstVisit = Object.keys(db.vocab).length === 0 && Object.keys(db.steps).length === 0 && stats.solved === 0 && stats.last === '';

  let nextInfo = null;
  if (next) {
    const st = stepState(db, next.course, next.step);
    nextInfo = { ...next, remain: Math.max(0, 10 - st.seen), kind: st.kind };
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
          <section className="surface today" aria-label={t('todayTitle')}>
            <div className="ring-wrap">
              <Ring value={stats.solved} max={goal} size={96} stroke={8} label={t('todayCount', { n: stats.solved, goal })} />
              <span className="ring-num">{stats.solved}</span>
            </div>
            <div className="today-text">
              <p className="hero today-hero">{t('todayCount', { n: stats.solved, goal })}</p>
              <p className="sm muted">{acc === null ? t('accNone') : t('accToday', { n: acc })}</p>
              <p className="chips">
                <span className="chip">{streak > 0 ? t('streak', { n: streak }) : t('streakNone')}</span>
              </p>
            </div>
          </section>

          <section className="surface cont" aria-label={t('continueTitle')}>
            {nextInfo ? (
              <>
                <p className="title">
                  {firstVisit ? t('firstVisit') : `${t(`course_${nextInfo.course}`)} ${t('stepLabel', { n: nextInfo.step })}`}
                </p>
                <p className="sm muted">
                  {firstVisit ? `${t(`course_${nextInfo.course}`)} ${t('stepLabel', { n: nextInfo.step })}` : tp('remainWords', nextInfo.remain)}
                </p>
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

          <div className="actions">
            <button type="button" className="btn block" onClick={() => go('exam')}>
              {t('startExam')}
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
        </div>

        <section className="surface map" aria-label={t('mapTitle')}>
          <div className="map-head">
            <h2 className="title">{t('mapTitle')}</h2>
            <span className="sm muted">{t('mapCount', { done, total })}</span>
          </div>
          <ul className="map-list">
            {COURSES.map((c) => (
              <li key={c.id}>
                <button type="button" className="map-row" onClick={() => go('course', { course: c.id })}>
                  <span className="map-name">
                    <span>{t(`course_${c.id}`)}</span>
                    <span className="sm muted">{t('courseCount', { n: courseDoneCount(db, c.id) })}</span>
                  </span>
                  <span className="map-strip" aria-hidden="true">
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
    </main>
  );
}
