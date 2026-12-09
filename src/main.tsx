import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/inter-tight';
import '@fontsource/jetbrains-mono/400.css';
import './styles/global.css';
import './styles/ui.css';
import './styles/layout.css';
import './styles/universe.css';
import './styles/pages.css';
import './styles/project-cards.css';
import './styles/project-art.css';
import './styles/activities.css';
import './styles/mission.css';
import App from './App';
import { initButtonLight } from './lib/buttonLight';

initButtonLight();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
