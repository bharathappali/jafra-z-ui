import {
  DropdownMenu,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@astryxdesign/core/DropdownMenu';
import { ChartIcon, ChevIcon, GridIcon } from '../ui/icons.jsx';
import { setPage, useStore } from '../app/store.js';

export function ViewSwitcher() {
  const { page } = useStore();
  const label = page === 'charts' ? 'Charts' : 'Incidents';
  return (
    <div className="tb-card glass nav-card">
      <DropdownMenu
        presentation="popover"
        placement="below"
        alignment="start"
        menuWidth={252}
        renderTrigger={(props) => (
          <button
            type="button"
            className="jz-view-btn"
            aria-label={`Switch view (now ${label})`}
            {...props}
          >
            {page === 'charts'
              ? <ChartIcon style={{ width: 22, height: 22 }} />
              : <GridIcon style={{ width: 22, height: 22 }} />}
            <span className="jz-view-chev"><ChevIcon style={{ width: 12, height: 12 }} /></span>
          </button>
        )}
      >
        <DropdownMenuRadioGroup
          label="View"
          value={page}
          onChange={(v) => {
            setPage(v);
            queueMicrotask(() => document.querySelector('#jz-content h1')?.focus());
          }}
        >
          <DropdownMenuRadioItem value="incidents" icon={<GridIcon />}>
            Incidents
            <span className="jz-muted jz-small">What went wrong and why</span>
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="charts" icon={<ChartIcon />}>
            Charts
            <span className="jz-muted jz-small">Every JFR view, one at a time</span>
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenu>
    </div>
  );
}
