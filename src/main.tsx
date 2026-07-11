import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './registerSW'; // Register PWA Service Worker
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
