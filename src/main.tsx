import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { isChunkLoadError, sanitizeCorruptedStorage, triggerManualUpdateCheck } from './utils/techGuard';

// Clean up any corrupted JSON cache entries before React mounts
sanitizeCorruptedStorage();

// Automatically trigger live update check when a stale lazy-loaded chunk fails after a new deploy
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  triggerManualUpdateCheck();
});

window.addEventListener('unhandledrejection', (event) => {
  if (isChunkLoadError(event.reason)) {
    triggerManualUpdateCheck();
  }
});

createRoot(document.getElementById('root')!).render(<App />);
