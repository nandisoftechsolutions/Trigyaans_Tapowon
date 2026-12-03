import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

/* -------------------------------------------------------------------------- */
/*  GLOBAL STYLES                                                              */
/*  – Bootstrap first (base grid / utilities)                                  */
/*  – Icons second                                                             */
/*  – Custom theme last (so it can override Bootstrap)                         */
/* -------------------------------------------------------------------------- */
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles.css';

import App from './App.jsx';

/* -------------------------------------------------------------------------- */
/*  SIMPLE ERROR BOUNDARY (friendly fallback if a page crashes)                */
/* -------------------------------------------------------------------------- */
class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Replace with real logging (Sentry, LogRocket, etc.) before launch
    // eslint-disable-next-line no-console
    console.error('App error:', error, info);
  }

  handleReload = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <main
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            fontFamily:
              "'Inter', 'Segoe UI', system-ui, sans-serif",
            background: '#faf7f2',
            color: '#1a120b',
            textAlign: 'center',
          }}
        >
          <div style={{ maxWidth: 480 }}>
            <h1
              style={{
                fontFamily:
                  "'Cormorant Garamond', 'Playfair Display', Georgia, serif",
                fontSize: '2rem',
                marginBottom: '0.75rem',
              }}
            >
              Something went wrong.
            </h1>
            <p style={{ color: '#5c4d3c', lineHeight: 1.7 }}>
              An unexpected error occurred. Please refresh, or return to the home
              page.
            </p>
            <button
              onClick={this.handleReload}
              style={{
                marginTop: '1.25rem',
                padding: '0.8rem 1.6rem',
                borderRadius: 50,
                border: '1px solid #d4af37',
                background:
                  'linear-gradient(135deg, #e6c87a 0%, #d4af37 100%)',
                color: '#1a120b',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Return home
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

/* -------------------------------------------------------------------------- */
/*  MOUNT                                                                      */
/* -------------------------------------------------------------------------- */
const rootElement = document.getElementById('root');

if (!rootElement) {
  // Fail loudly in dev if index.html is missing #root
  throw new Error(
    'Root element #root not found. Please ensure index.html contains <div id="root"></div>.'
  );
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </RootErrorBoundary>
  </React.StrictMode>
);