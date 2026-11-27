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
          <DropdownMenuRadioItem
            value="incidents"
            label="Incidents"
            description="What went wrong and why"
            icon={<GridIcon style={{ width: 20, height: 20 }} />}
          />
          <DropdownMenuRadioItem
            value="charts"
            label="Charts"
            description="Every JFR view, one at a time"
            icon={<ChartIcon style={{ width: 20, height: 20 }} />}
          />
        </DropdownMenuRadioGroup>
      </DropdownMenu>
    </div>
  );
}