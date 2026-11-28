/** Sprite-backed icons (`index.html` symbols) plus a few inline glyphs. */

export function make(id, { className = 'icon', style } = {}) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">
      <use href={`#i-${id}`} />
    </svg>
  );
}

export const SparkleIcon = (p) => make('sparkle', p);
export const GearIcon = (p) => make('gear', p);
export const SunIcon = (p) => make('sun', p);
export const MoonIcon = (p) => make('moon', p);
export const SearchIcon = (p) => make('search', p);
export const ChevIcon = (p) => make('chev', p);
export const GridIcon = (p) => make('grid', p);
export const ChartIcon = (p) => make('chart', p);
export const PodIcon = (p) => make('pod', p);
export const XIcon = (p) => make('x', p);

export function NewChatIcon({ className = 'icon', style } = {}) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function CubeIcon({ className = 'icon', style } = {}) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m12 2 8 4.5v11L12 22l-8-4.5v-11z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 22V12M12 12 4 7.5M12 12l8-4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function CheckIcon({ className = 'icon', style } = {}) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m5 12 5 5L20 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PauseIcon({ className = 'icon', style } = {}) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M9 7v10M15 7v10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function PlayIcon({ className = 'icon', style } = {}) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M9 7.5v9l8-4.5z" fill="currentColor" stroke="none" />
    </svg>
  );
}
