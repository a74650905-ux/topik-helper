import { Component, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { detectLang } from './langs.js';
import { makeI18n } from './i18n.js';
import { KEYS, LANG_CODES, resetV2 } from './storage.js';
import './styles.css';

function savedLang() {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEYS.lang));
    if (LANG_CODES.includes(v)) return v;
  } catch (e) {
    /* ignore */
  }
  return detectLang();
}

// Last-resort recovery screen. "Restart" keeps all learning records; wiping them needs a second confirmation.
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false, asking: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    if (typeof console !== 'undefined') console.error(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const { t } = makeI18n(savedLang());
    return (
      <div className="app">
        <main className="page narrow" role="alert">
          <p className="display">{t('errTitle')}</p>
          <p className="muted">{t('errBody')}</p>
          <div className="stack">
            <button type="button" className="btn primary block" onClick={() => window.location.reload()}>
              {t('errRestart')}
            </button>
            {!this.state.asking ? (
              <button type="button" className="btn block" onClick={() => this.setState({ asking: true })}>
                {t('errReset')}
              </button>
            ) : (
              <div className="confirm">
                <p>{t('resetConfirm')}</p>
                <div className="bar-row">
                  <button
                    type="button"
                    className="btn danger"
                    onClick={() => {
                      resetV2();
                      window.location.reload();
                    }}
                  >
                    {t('resetYes')}
                  </button>
                  <button type="button" className="btn" onClick={() => this.setState({ asking: false })}>
                    {t('cancel')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
