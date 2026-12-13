import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { useStudio } from './store/useStudio';

// handy for debugging / scripted screenshots
if (import.meta.env.DEV) {
  const w = window as unknown as Record<string, unknown>;
  w.__studio = useStudio;
  void import('./scene/registry').then((m) => (w.__registry = m.registry));
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
