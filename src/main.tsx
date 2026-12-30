import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Theme: tokens first (which pull in the bundled fonts), then structure,
// then the old skin, then the new parts on top of it. Replacing this folder
// re-skins the whole app without touching engine/ or components/.
//
// skin.css is the first build's look, kept while the screens move onto the
// Gala design one milestone at a time; parts/ comes after it so a part that
// has been redrawn wins over the rule it replaces. It goes when the last
// screen is off it. screens/ comes last: a screen's own file is the final
// word on the screen it draws.
import './theme/tokens.css';
import './theme/base.css';
import './theme/skin.css';
import './theme/parts/buttons.css';
import './theme/parts/dialogs.css';
import './theme/parts/riffle.css';
import './theme/screens/board.css';
import './theme/screens/question.css';
import './theme/screens/auction.css';
import './theme/screens/dessert.css';
import './theme/screens/opening.css';
import './theme/screens/practice.css';

import { App } from './components/App';

const container = document.getElementById('root');
if (!container) throw new Error('#root element is missing from index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
