import { Component, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { T, detectLang } from './i18n.js';
import { loadLang, resetAll } from './storage.js';
import './styles.css';

// Last-resort error screen: if anything throws, offer a clean restart instead of a blank page.
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    if (typeof console !== 'undefined') console.error(error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const t = T[loadLang() || detectLang()];
    return (
      <div className="app">
        <main className="page center-block" role="alert">
          <h1 className="h1">{t.errorTitle}</h1>
          <p className="muted">{t.errorBody}</p>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              resetAll();
              window.location.reload();
            }}
          >
            {t.errorBtn}
          </button>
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
