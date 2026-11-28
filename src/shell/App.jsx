import { useEffect } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { IconButton } from '@astryxdesign/core/IconButton';
import { ErrorBoundary } from '../ui/ErrorBoundary.jsx';
import { jafraTheme } from '../theme/generated/jafra.js';
import {
  boot,
  setChatOpen,
  setSettingsOpen,
  setTheme,
  useStore,
} from '../app/store.js';
import { MoonIcon, GearIcon, SparkleIcon, SunIcon } from '../ui/icons.jsx';
import { ViewSwitcher } from './ViewSwitcher.jsx';
import { WorkloadPicker } from './WorkloadPicker.jsx';
import { ServiceChips } from './ServiceChips.jsx';
import { SettingsDialog } from './SettingsDialog.jsx';
import { IncidentsPage } from '../pages/IncidentsPage.jsx';
import { ChartsPage } from '../pages/ChartsPage.jsx';
import { KusmaPane } from '../kusma/KusmaPane.jsx';
import { useNarrow } from '../ui/useNarrow.js';

export function App() {
  const s = useStore();
  const phone = useNarrow(700);

  useEffect(() => { boot(); }, []);

  const dark = s.theme === 'dark';

  return (
    <Theme theme={jafraTheme} mode={dark ? 'dark' : 'light'}>
      <div className={`jz-app${s.chatOpen ? ' jz-app--chat' : ''}`}>
        <div className="jz-backdrop" aria-hidden="true" />
        <a className="jz-skip" href="#jz-content">Skip to content</a>
        <header className="jz-topbar" role="banner" aria-label="Jafra">
          <div className="tb-card glass brand-card">
            <a className="jz-logo" href="#" aria-label="Jafra Z home">
              <img src="/logo-128.png" alt="" width={30} height={30} />
              <span className="jz-brand">Jafra <b>Z</b></span>
            </a>
          </div>
          <ViewSwitcher />
          {!phone ? <WorkloadPicker /> : null}
          <div className="tb-card glass actions-card">
            <button
              type="button"
              className={`jz-kusma-pill${s.chatOpen ? ' is-open' : ''}`}
              aria-label="Ask KUSMA"
              aria-pressed={s.chatOpen}
              aria-controls={s.chatOpen ? 'jz-kusma' : undefined}
              onClick={() => setChatOpen(!s.chatOpen)}
            >
              <SparkleIcon style={{ width: 16, height: 16 }} />
              <span className="jz-kusma-label" aria-hidden="true">Ask KUSMA</span>
            </button>
            {!phone ? (
              <>
                <span className="jz-divider" aria-hidden="true" />
                <ServiceChips />
                <span className="jz-divider" aria-hidden="true" />
                <IconButton
                  label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
                  icon={dark ? <SunIcon /> : <MoonIcon />}
                  onClick={() => setTheme(dark ? 'light' : 'dark')}
                />
              </>
            ) : null}
            <IconButton
              label="Settings"
              icon={<GearIcon />}
              onClick={() => setSettingsOpen(true)}
            />
          </div>
        </header>
        <main id="jz-content" className="jz-main" tabIndex={-1}>
          {phone ? <WorkloadPicker mobile /> : null}
          {s.page === 'charts' ? (
            <ErrorBoundary><ChartsPage /></ErrorBoundary>
          ) : (
            <ErrorBoundary><IncidentsPage /></ErrorBoundary>
          )}
        </main>
        {s.chatOpen ? <KusmaPane /> : null}
        <SettingsDialog />
      </div>
    </Theme>
  );
}

export default App;
