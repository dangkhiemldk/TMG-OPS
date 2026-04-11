import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AuthProvider } from './contexts/AuthContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';

try {
  const root = document.getElementById('root');
  if (root) {
    createRoot(root).render(
      <StrictMode>
        <ErrorBoundary>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ErrorBoundary>
      </StrictMode>,
    );
  } else {
    console.error('Root element not found');
  }
} catch (err) {
  console.error('Fatal: App failed to mount:', err);
  const root = document.getElementById('root');
  if (root) {
    root.innerHTML = `
      <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:sans-serif;background:#1a1a2e;color:white;padding:2rem">
        <div style="text-align:center;max-width:400px">
          <h1 style="font-size:1.5rem;margin-bottom:1rem">⚠️ Application Error</h1>
          <p style="opacity:0.7;margin-bottom:1rem">${String(err)}</p>
          <button onclick="location.reload()" style="padding:0.75rem 2rem;background:#6366f1;color:white;border:none;border-radius:0.5rem;cursor:pointer;font-weight:bold">
            Reload
          </button>
        </div>
      </div>
    `;
  }
}
