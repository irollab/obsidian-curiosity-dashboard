import { expect, it, vi } from 'vitest';

import { DEFAULT_APPEARANCE, PALETTES, parseAppearance } from '@/domain/appearance';
import { createTranslator } from '@/i18n/translator';
import { renderAppearance } from '@/ui/renderers/appearance';
import { FakeElement, findAll, findByText } from '../support/fake-dom';

it('validates palette names and bounds persisted opacity', () => {
  expect(parseAppearance(null)).toEqual(DEFAULT_APPEARANCE);
  expect(parseAppearance({ palette: 'constructor', opacity: Infinity })).toEqual(DEFAULT_APPEARANCE);
  expect(parseAppearance({ palette: 'silver', opacity: 130 })).toEqual({ ...DEFAULT_APPEARANCE, palette: 'silver', opacity: 100 });
  expect(parseAppearance({ opacity: -10 }).opacity).toBe(0);
});

it('previews locally, cancels changes and saves only on explicit request', async () => {
  const shell = new FakeElement();
  const menu = shell.createDiv();
  const save = vi.fn(async () => undefined);
  renderAppearance(shell as unknown as HTMLElement, menu as unknown as HTMLElement,
    { current: DEFAULT_APPEARANCE, save }, createTranslator('en'));
  const click = (label: string) => findByText(menu, label)!.click();
  click('Appearance');
  click('Jade');
  const slider = findAll(menu, el => el.type === 'range')[0]!;
  slider.input('69');
  expect(shell.getAttr('data-glass-opacity')).toBe('69');
  expect(shell.style.getPropertyValue('--curiosity-cyan')).toBe(PALETTES.jade.accent);
  expect(shell.style.getPropertyValue('--curiosity-glass-opacity')).toBe('0.69');
  click('Cancel');
  expect(slider.value).toBe('8');
  expect(save).not.toHaveBeenCalled();
  click('Appearance');
  click('Iris');
  slider.input('0');
  click('Save theme');
  await vi.waitFor(() => expect(save).toHaveBeenCalledWith({ ...DEFAULT_APPEARANCE, palette: 'violet', opacity: 0 }));
  click('Appearance');
  click('Reset');
  expect(slider.value).toBe('8');
  click('Cancel');
  expect(slider.value).toBe('0');
});

it('leaves legacy themes static and validates flow settings', () => {
  expect(parseAppearance({ palette: 'silver', opacity: 30 })).toMatchObject({
    speed: 0, strength: 55, followPointer: false,
  });
  expect(parseAppearance({ speed: -2, strength: 101, followPointer: 'true' })).toMatchObject({
    speed: 0, strength: 100, followPointer: false,
  });
  const shell = new FakeElement();
  const menu = shell.createDiv();
  renderAppearance(shell as unknown as HTMLElement, menu as unknown as HTMLElement,
    { current: { ...DEFAULT_APPEARANCE, followPointer: true } }, createTranslator('zh'));
  expect(shell.getAttr('data-flow')).toBe('off');
  findByText(menu, '外观')!.click();
  const ranges = findAll(menu, el => el.type === 'range');
  ranges[1]!.input('60');
  expect(shell.getAttr('data-flow')).toBe('pointer');
  ranges[2]!.input('25');
  expect(shell.style.getPropertyValue('--flow-alpha')).toBe('0.25');
  findByText(menu, '取消')!.click();
  expect(shell.getAttr('data-flow')).toBe('off');
});
