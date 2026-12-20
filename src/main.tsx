import { StrictMode } from 'react';
import { MotionConfig } from 'motion/react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { FootnotesProvider } from './services/FootnotesProvider';
import { createHttpAdapter } from './services/httpAdapter';
import './styles/index.css';

if (new URLSearchParams(location.search).has('static')) document.documentElement.classList.add('static');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// Production entry: the real backend adapter. No mock data is imported here.
const adapter = createHttpAdapter();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <FootnotesProvider adapter={adapter}>
        <App />
      </FootnotesProvider>
    </MotionConfig>
  </StrictMode>,
);
