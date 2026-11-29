import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppContext, Header } from './ui.jsx';
import { LANGS, detectLang } from './langs.js';
import { makeI18n } from './i18n.js';
import * as store from './storage.js';
import { QUESTION_BY_ID, WORD_BY_ID } from './data.js';
import { stopSpeech, useKoVoice } from './speech.js';
import Home from './screens/Home.jsx';
import { CourseList, CourseDetail, Learn, StepQuiz } from './screens/Learn.jsx';
import { ExamSelect, QuestionScreen, ResultScreen } from './screens/Exam.jsx';
import WrongNotes from './screens/Wrong.jsx';
import Settings from './screens/Settings.jsx';

export default function App() {
  const known = useMemo(
    () => ({
      qid: (id) => Boolean(QUESTION_BY_ID[id]),
      word: (id) => Boolean(WORD_BY_ID[id]),
      question: (id) => QUESTION_BY_ID[id],
    }),
    []
  );
  const [db, setDb] = useState(() => store.loadAll(known));
  const dbRef = useRef(db);
  const [fallbackLang] = useState(() => detectLang());
  const [ready, setReady] = useState(false);
  const [route, setRoute] = useState({ name: 'home' });
  const routeRef = useRef(route);
  const stack = useRef([]);
  const [session, setSession] = useState(null);
  const speech = useKoVoice();

  const lang = db.lang || fallbackLang;
  const i18n = useMemo(() => makeI18n(lang), [lang]);
  const { t } = i18n;

  const commit = useCallback((patch) => {
    const next = { ...dbRef.current, ...patch };
    dbRef.current = next;
    setDb(next);
    Object.keys(patch).forEach((k) => {
      if (store.KEYS[k]) store.save(k, patch[k]);
    });
  }, []);

  const setLang = useCallback(
    (code) => {
      commit({ lang: code });
    },
    [commit]
  );

  const go = useCallback((name, params) => {
    stack.current.push(routeRef.current);
    const r = { name, ...(params || {}) };
    routeRef.current = r;
    setRoute(r);
  }, []);
  const replace = useCallback((name, params) => {
    const r = { name, ...(params || {}) };
    routeRef.current = r;
    setRoute(r);
  }, []);
  const back = useCallback(() => {
    const prev = stack.current.pop() || { name: 'home' };
    routeRef.current = prev;
    setRoute(prev);
  }, []);
  const goHome = useCallback(() => {
    stack.current = [];
    const r = { name: 'home' };
    routeRef.current = r;
    setRoute(r);
  }, []);

  useEffect(() => {
    const meta = LANGS.find((l) => l.code === lang);
    document.documentElement.lang = meta ? meta.html : 'ko';
  }, [lang]);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    stopSpeech();
    window.scrollTo({ top: 0 });
    const m = document.querySelector('main');
    if (m) {
      m.setAttribute('tabindex', '-1');
      m.focus({ preventScroll: true });
    }
  }, [route.name, route.course, route.step]);

  const ctx = useMemo(
    () => ({ ...i18n, lang, db, commit, go, replace, back, goHome, speech, session, setSession, route }),
    [i18n, lang, db, commit, go, replace, back, goHome, speech, session, route]
  );

  if (!ready) {
    return (
      <div className="app">
        <main className="page" aria-busy="true">
          <div className="skeleton" />
          <div className="skeleton short" />
          <p className="muted sm">{t('loading')}</p>
        </main>
      </div>
    );
  }

  const status = store.storageStatus();
  let title = t('appName');
  let body = null;
  let onBack = null;
  switch (route.name) {
    case 'exam':
      title = t('title_exam');
      onBack = back;
      body = <ExamSelect />;
      break;
    case 'courses':
      title = t('title_courses');
      onBack = back;
      body = <CourseList />;
      break;
    case 'course':
      title = t(`course_${route.course}`);
      onBack = back;
      body = <CourseDetail course={route.course} />;
      break;
    case 'learn':
      title = `${t(`course_${route.course}`)} · ${t('stepLabel', { n: route.step })}`;
      onBack = back;
      body = <Learn key={`${route.course}:${route.step}:${route.only ? 'r' : 'a'}`} course={route.course} step={route.step} onlyIds={route.only} />;
      break;
    case 'stepquiz':
      title = `${t(`course_${route.course}`)} · ${t('stepLabel', { n: route.step })}`;
      onBack = back;
      body = <StepQuiz key={`${route.course}:${route.step}`} course={route.course} step={route.step} />;
      break;
    case 'q':
      title = t('title_q');
      onBack = back;
      body = session ? <QuestionScreen /> : <ExamSelect />;
      break;
    case 'result':
      title = t('title_result');
      onBack = goHome;
      body = session ? <ResultScreen /> : <Home />;
      break;
    case 'wrong':
      title = t('title_wrong');
      onBack = back;
      body = <WrongNotes />;
      break;
    case 'settings':
      title = t('title_settings');
      onBack = back;
      body = <Settings />;
      break;
    default:
      body = <Home />;
  }

  return (
    <AppContext.Provider value={ctx}>
      <div className={`app${route.name === 'home' ? ' wide' : ''}`}>
        <Header title={title} onBack={onBack} backLabel={t('back')} lang={lang} setLang={setLang} langLabel={t('language')} />
        {!status.storageOk ? (
          <p className="banner" role="status">
            {t('bannerNoStorage')}
          </p>
        ) : null}
        {body}
        <footer className="footer">{t('footer')}</footer>
      </div>
    </AppContext.Provider>
  );
}
