import { expect, it, vi } from 'vitest';
import type { ProjectAccess } from '@/adapters/local-projects';
import { createTranslator } from '@/i18n/translator';
import { renderProjects } from '@/ui/renderers/projects';
import { parseMetricValue, renderReviewChart } from '@/ui/renderers/review-chart';
import { FakeElement, findAll, findByText } from '../support/fake-dom';

it('keeps shortcuts separate from polling, and stops on dispose', async () => {
  vi.useFakeTimers();
  const rects = Object.assign(FakeElement.prototype, { getClientRects: () => [{}] });
  const inspect = vi.fn<ProjectAccess['inspect']>(async () => 'notRepo');
  const open = vi.fn(async () => undefined);
  const store = vi.fn();
  const root = new FakeElement();
  const dispose = renderProjects(root as unknown as HTMLElement, {
    list: () => [{ path: '/work/clip', git: false }, { path: '/work/repo', git: true }],
    store, inspect, open, resolve: async path => path,
  }, createTranslator('en'));
  try {
    await vi.advanceTimersByTimeAsync(0);
    expect(inspect).toHaveBeenCalledTimes(1);
    expect(inspect).toHaveBeenCalledWith('/work/repo');
    findByText(root, 'clip')!.click();
    expect(open).toHaveBeenCalledWith('/work/clip');
    await vi.advanceTimersByTimeAsync(60000);
    expect(inspect).toHaveBeenCalledTimes(2);
    findByText(root, 'Refresh')!.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(inspect).toHaveBeenCalledTimes(3);
    findByText(root, 'Unpin')!.click();
    expect(store).toHaveBeenCalledWith([{ path: '/work/repo', git: true }]);
    dispose();
    const calls = inspect.mock.calls.length;
    await vi.advanceTimersByTimeAsync(120000);
    expect(inspect).toHaveBeenCalledTimes(calls);
  } finally {
    dispose();
    Reflect.deleteProperty(rects, 'getClientRects');
    vi.useRealTimers();
  }
});

it('parses scaled counts and thousands separators without guessing malformed values', () => {
  expect(['3,200', '8，501', '1.2万', '1.3亿', '55k', '0', '4W'].map(parseMetricValue))
    .toEqual([3200, 8501, 12000, 130000000, 55000, 0, 40000]);
  for (const value of ['12%', '3,2', '5.2.1', '-', null, '3千+', '1e6']) {
    expect(parseMetricValue(value)).toBeNull();
  }
});

it('keeps zero observations and scales against the highest record across pages', () => {
  const root = new FakeElement();
  renderReviewChart(root as unknown as HTMLElement, Array.from({ length: 10 }, (_, i) => ({
    platform: 'A', collectedAt: String(i), views: String(i), likes: '0',
    favorites: null, comments: null, shares: null,
  })), createTranslator('zh'));
  const widths = () => findAll(root, el => el.classList.has('curiosity-chart-track'))
    .map(track => track.children[0]!.style.getPropertyValue('width'));
  expect(widths()[0]).toBe('100%');
  findByText(root, '下一页')!.click();
  expect(widths()).toEqual([`${1 / 9 * 100}%`, '0%']);
  findByText(root, '点赞')!.parent!.click();
  expect(widths()).toEqual(Array(8).fill('0%'));
});
