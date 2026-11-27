import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

export const jafraTheme = defineTheme({
  name: 'jafra',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#5A5CD6', '#9FA1FF'],
    '--color-on-accent': ['#FFFFFF', '#15163A'],
    '--color-text-primary': ['#24255A', '#F2F2FF'],
    '--color-text-secondary': ['#5C5E8F', '#A9AAD6'],
    '--color-background-body': ['#F3F3FB', '#13142B'],
    '--color-background-surface': ['rgba(255, 255, 255, 0.74)', 'rgba(30, 31, 62, 0.80)'],
    '--color-success': ['#23874A', '#3DBF6A'],
    '--color-text-success': ['#17703A', '#7DDB9E'],
    '--color-success-muted': ['#D9F9DF', '#1A3D28'],
    '--color-warning': ['#C98A00', '#E0B03A'],
    '--color-text-warning': ['#8A5300', '#FFD78A'],
    '--color-warning-muted': ['#FFF0BE', '#3D3010'],
    '--color-error': ['#C9353B', '#F07178'],
    '--color-text-error': ['#B42318', '#FFB4B0'],
    '--color-error-muted': ['#FDE7EA', '#3D1518'],
    '--color-border': ['rgba(36, 37, 90, 0.10)', 'rgba(242, 242, 255, 0.12)'],
    '--color-border-emphasized': ['rgba(36, 37, 90, 0.18)', 'rgba(242, 242, 255, 0.22)'],
    '--color-shadow': ['rgba(110, 112, 232, 0.18)', 'rgba(0, 0, 0, 0.45)'],
  },
  typography: {
    scale: { base: 14, ratio: 1.16 },
    body: { family: 'Varela Round', fallbacks: 'system-ui, sans-serif' },
    heading: { family: 'Quicksand', fallbacks: 'system-ui, sans-serif', weight: '700' },
  },
  radius: { base: 6, multiplier: 1.25 },
});

export default jafraTheme;
