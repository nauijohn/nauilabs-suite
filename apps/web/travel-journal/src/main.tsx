import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist';
import '@fontsource/instrument-serif/400.css';
import './styles.css';
import App from './app/app';

const container = document.getElementById('root');
if (!container) throw new Error('Missing app container.');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
