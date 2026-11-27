import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Tooltip } from '@astryxdesign/core/Tooltip';
import { SERVICES, STATE_LABEL, getStatus } from '../services/config.js';
import { setSettingsOpen, useStore } from '../app/store.js';

export function ServiceChips() {
  useStore();
  return (
    <div className="jz-chips" role="group" aria-label="Service health">
      {SERVICES.map((svc) => {
        const st = getStatus(svc.id);
        const word = STATE_LABEL[st.state] || st.state;
        const name = `${svc.label}: ${word}`;
        return (
          <Tooltip key={svc.id} content={`${svc.label} is ${word}`} focusTrigger="always">
            <button
              type="button"
              className="jz-chip"
              aria-label={name}
              onClick={() => setSettingsOpen(true, svc.id)}
            >
              <StatusDot
                variant={st.state === 'healthy' ? 'success' : st.state === 'unhealthy' ? 'error' : st.state === 'checking' ? 'warning' : 'neutral'}
                label={word}
              />
              <span className="jz-chip-label">{svc.label}</span>
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}
