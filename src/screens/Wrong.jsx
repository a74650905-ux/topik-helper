import { useState } from 'react';
import { useApp } from '../ui.jsx';
import { QUESTION_BY_ID } from '../data.js';
import { buildSession } from '../logic.js';
import { newSeed } from '../util.js';
import { Review } from './Exam.jsx';

export default function WrongNotes() {
  const { t, tp, db, commit, go, setSession } = useApp();
  const [lvl, setLvl] = useState('all');
  const [type, setType] = useState('all');
  const [sort, setSort] = useState('recent');
  const [confirming, setConfirming] = useState(false);

  const all = Object.values(db.wrong)
    .map((e) => ({ e, q: QUESTION_BY_ID[e.qid] }))
    .filter((x) => x.q);
  const types = Array.from(new Set(all.map((x) => x.q.type)));
  let items = all.filter((x) => (lvl === 'all' ? true : x.q.tier === lvl) && (type === 'all' ? true : x.q.type === type));
  items = items.sort((a, b) => (sort === 'recent' ? b.e.at - a.e.at : a.e.at - b.e.at));

  const startRetry = (list) => {
    if (list.length === 0) return;
    const s = buildSession({ kind: 'wrong', list, wrong: db.wrong, seed: newSeed() });
    setSession(s);
    go('q');
  };

  const remove = (qid) => {
    const w = { ...db.wrong };
    delete w[qid];
    commit({ wrong: w });
  };

  if (all.length === 0) {
    return (
      <main className="page narrow">
        <div className="empty">
          <p className="title">{t('wrongEmpty')}</p>
          <p className="muted">{t('wrongEmptySub')}</p>
          <button type="button" className="btn primary" onClick={() => go('exam')}>
            {t('startExam')}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="page narrow">
      <p className="lead">{tp('wrongCount', all.length)}</p>

      <div className="filters">
        <div className="seg" role="group" aria-label={t('filterLevel')}>
          {[
            ['all', t('filterAll')],
            ['b', t('tier_b')],
            ['i', t('tier_i')],
            ['a', t('tier_a')],
          ].map(([v, label]) => (
            <button key={v} type="button" className="seg-btn" aria-pressed={lvl === v} onClick={() => setLvl(v)}>
              {label}
            </button>
          ))}
        </div>
        <label className="select-wrap">
          <span className="sr-only">{t('filterType')}</span>
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label={t('filterType')}>
            <option value="all">{t('filterAllTypes')}</option>
            {types.map((c) => (
              <option key={c} value={c}>
                {t(`type_${c}`)}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn" onClick={() => setSort(sort === 'recent' ? 'old' : 'recent')}>
          {sort === 'recent' ? t('sortRecent') : t('sortOld')}
        </button>
      </div>

      <div className="btn-row">
        <button type="button" className="btn primary" disabled={items.length === 0} onClick={() => startRetry(items.map((x) => x.q))}>
          {t('retryAll')}
        </button>
        <button type="button" className="btn" onClick={() => setConfirming(true)}>
          {t('clearAll')}
        </button>
      </div>

      {confirming ? (
        <div className="confirm" role="alertdialog" aria-label={t('confirmClear')}>
          <p>{t('confirmClear')}</p>
          <div className="bar-row">
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                commit({ wrong: {} });
                setConfirming(false);
              }}
            >
              {t('confirmYes')}
            </button>
            <button type="button" className="btn" onClick={() => setConfirming(false)}>
              {t('cancel')}
            </button>
          </div>
        </div>
      ) : null}

      {items.length === 0 ? <p className="muted section-gap">{t('noMatch')}</p> : null}
      <div className="review-list">
        {items.map(({ e, q }) => (
          <section className="surface" key={e.qid}>
            <Review q={q} picked={e.picked} />
            <div className="btn-row">
              <button type="button" className="btn" onClick={() => startRetry([q])}>
                {t('retry')}
              </button>
              <button type="button" className="btn" onClick={() => remove(e.qid)}>
                {t('del')}
              </button>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
