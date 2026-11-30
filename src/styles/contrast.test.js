import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../theme/contrast.js';

describe('app.css text-on-pastel pairs', () => {
  it('critical box text on error-muted', () => {
    expect(contrastRatio('#9E2F68', '#FDE7EA')).toBeGreaterThanOrEqual(4.5);
  });
  it('warning box text on butter', () => {
    expect(contrastRatio('#7A4A00', '#FFF0BE')).toBeGreaterThanOrEqual(4.5);
  });
  it('ok box text on mint', () => {
    expect(contrastRatio('#17643A', '#D9F9DF')).toBeGreaterThanOrEqual(4.5);
  });
  it('helpers jz-err and jz-hot on white', () => {
    expect(contrastRatio('#B42318', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#9E2F68', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
  it('state pills', () => {
    expect(contrastRatio('#17643A', '#D9F9DF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#A21F17', '#FDE7EA')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#6B4400', '#FFF0BE')).toBeGreaterThanOrEqual(4.5);
  });
  it('selected incident subtitle on dark accent wash meets AA', () => {
    // #D0D2F0 on ~#2E2F5A (dark panel + rgba(159,161,255,.22) wash)
    expect(contrastRatio('#D0D2F0', '#2E2F5A')).toBeGreaterThanOrEqual(4.5);
  });
});
