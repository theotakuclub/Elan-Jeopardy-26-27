import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Theme: tokens first, then structure, then skin. Replacing this folder
// re-skins the whole app without touching engine/ or components/.
import './theme/tokens.css';
import './theme/base.css';
import './theme/skin.css';

import { App } from './components/App';

const container = document.getElementById('root');
if (!container) throw new Error('#root element is missing from index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
