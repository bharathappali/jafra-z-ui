import '@fontsource/varela-round/400.css';
import '@fontsource/quicksand/500.css';
import '@fontsource/quicksand/600.css';
import '@fontsource/quicksand/700.css';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './theme/generated/jafra.css';
import './styles/app.css';
import './styles/flame.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './shell/App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
