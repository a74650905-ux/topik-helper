import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppContext,
  BottomNav,
  Header,
  IconDoc,
  IconGrid,
  IconHome,
  IconNote,
} from './ui.jsx';
import { LANGS, detectLang } from './langs.js';
import { makeI18n } from './i18n.js';
import * as store from './storage.js';
import { QUESTION_BY_ID, WORD_BY_ID } from './data.js';
import { stopSpeech, useKoVoice } from './speech.js';
import { routeFromHash, routeToHash } from './router.js';
import Home from './screens/Home.jsx';
import { CourseList, CourseDetail, Learn, StepQuiz } from './screens/Learn.jsx';
import { ExamSelect, QuestionScreen, ResultScreen } from './screens/Exam.jsx';
import WrongNotes from './screens/Wrong.jsx';
import Settings from './screens/Settings.jsx';

// Which bottom tab is lit for each route (settings has no tab).
const TAB_OF = {
  home: 'home',
  courses: 'courses',
  course: 'courses',
  learn: 'courses',
  stepquiz: 'courses',
  exam: 'exam',
  q: 'exam',
  result: 'exam',
  wrong: 'wrong',
  settings: null,
};

// Screens with their own sticky action bar hide the tab bar.
const NO_TABS = new Set(['learn', 'stepquiz', 'q']);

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
  const [route, setRoute] = useState(() => routeFromHash(typeof window !== 'undefined' ? window.location.hash : ''));
  const routeRef = useRef(route);
  // How many entries this app pushed on top of the entry it was opened at. At 0 the header
  // back button falls back to the home screen instead of leaving the app.
  const depth = useRef(0);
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

  // Route changes are mirrored into the URL hash so the phone's back gesture has an entry
  // to return to (and the screen survives a reload).
  const apply = useCallback((r, historyMode) => {
    routeRef.current = r;
    setRoute(r);
    if (typeof window === 'undefined' || !window.history) return;
    const hash = routeToHash(r);
    try {
      if (historyMode === 'push') {
        if (window.location.hash !== hash) {
          window.history.pushState({}, '', hash);
          depth.current += 1;
        }
      } else if (window.location.hash !== hash) {
        window.history.replaceState({}, '', hash);
      }
    } catch (e) {
      /* history is unavailable (file://); in-app navigation still works */
    }
  }, []);

  const go = useCallback((name, params) => apply({ name, ...(params || {}) }, 'push'), [apply]);
  const goHome = useCallback(() => {
    // Home is the root: drop the pushed entries so the next back press leaves the app.
    stopSpeech();
    depth.current = 0;
    apply({ name: 'home' }, 'replace');
  }, [apply]);
  const back = useCallback(() => {
    // Cancel any playing word/question first: the next screen must not keep talking.
    stopSpeech();
    if (depth.current > 0 && typeof window !== 'undefined' && window.history) {
      window.history.back();
      return;
    }
    depth.current = 0;
    apply({ name: 'home' }, 'replace');
  }, [apply]);

  const onTab = useCallback(
    (key) => {
      if (key === 'home') {
        goHome();
        return;
      }
      // Push, not replace: the phone's back button should return to the screen the tab
      // was opened from instead of leaving the app.
      go(key);
    },
    [goHome, go]
  );

  useEffect(() => {
    const meta = LANGS.find((l) => l.code === lang);
    document.documentElement.lang = meta ? meta.html : 'ko';
  }, [lang]);

  useEffect(() => {
    setReady(true);
  }, []);

  // The browser/phone back button (popstate) and manual hash edits both land here.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (!window.location.hash) {
      try {
        window.history.replaceState({}, '', routeToHash(routeRef.current));
      } catch (e) {
        /* ignore */
      }
    }
    const sync = () => {
      const next = routeFromHash(window.location.hash);
      if (routeToHash(next) === routeToHash(routeRef.current) && next.name === routeRef.current.name) return;
      stopSpeech();
      depth.current = Math.max(0, depth.current - 1);
      routeRef.current = next;
      setRoute(next);
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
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
  const tabItems = [
    { key: 'home', label: t('tabHome'), icon: <IconHome /> },
    { key: 'courses', label: t('tabCourses'), icon: <IconGrid /> },
    { key: 'exam', label: t('tabExam'), icon: <IconDoc /> },
    { key: 'wrong', label: t('tabWrong'), icon: <IconNote /> },
  ];
  const activeTab = TAB_OF[route.name] || null;
  const showTabs = !NO_TABS.has(route.name);
  const hasBar = NO_TABS.has(route.name);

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
      <div className={`app${route.name === 'home' ? ' wide' : ''}${showTabs ? ' has-tabs' : ''}${hasBar ? ' has-bar' : ''}`}>
        <Header
          title={title}
          onBack={onBack}
          backLabel={t('back')}
          lang={lang}
          setLang={setLang}
          langLabel={t('language')}
          nav={tabItems}
          activeTab={activeTab}
          onNav={onTab}
          navLabel={t('navLabel')}
        />
        {!status.storageOk ? (
          <p className="banner" role="status">
            {t('bannerNoStorage')}
          </p>
        ) : null}
        {body}
        <footer className="footer">{t('footer')}</footer>
        {showTabs ? <BottomNav items={tabItems} active={activeTab} onNav={onTab} label={t('navLabel')} /> : null}
      </div>
    </AppContext.Provider>
  );
}
